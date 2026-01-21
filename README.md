# Playwright 1.57 Upgrade Issues - Minimal Reproduction

This repository demonstrates architectural patterns that can cause issues when upgrading from Playwright **1.50** to **1.57**, particularly in complex build environments like Bazel with aspect_rules_js.

## The Problems

After upgrading Playwright to 1.57.0, two major issues can emerge:

### 1. "test.describe() called unexpectedly" Error

This error occurs when test definition code (like `test.describe()`) executes during config evaluation, before Playwright is ready to accept test definitions.

**Error Message:**
```
Error: Playwright Test did not expect test.describe() to be called here.
```

### 2. "Running 0 tests" with Bazel FS Patches

When running via Bazel with `aspect_rules_js`, Playwright 1.57's ESM loader conflicts with filesystem patches, causing test discovery to silently fail.

---

## Architecture That Causes the Problem

This repo demonstrates the **barrel export pattern** that causes issues:

```
playwright.config.ts
    ↓ imports
test-framework/index.ts (barrel file)
    ↓ re-exports
test-framework/src/global/global.setup.ts ← Calls test.describe() at module load!
    ↓
❌ In certain conditions: "test.describe() called unexpectedly"
```

### The Import Chain

1. Your `playwright.config.ts` imports from a shared test framework:
   ```typescript
   import { chromiumDesktop } from "./test-framework/index.js";
   ```

2. The barrel file (`index.ts`) re-exports everything, including global setup files:
   ```typescript
   export * from "./src/global/global.setup.js";
   ```

3. The global setup file uses `test.describe()` at the top level:
   ```typescript
   setup.describe("Global Setup", () => {
       // This executes when the module loads!
   });
   ```

4. **Problem**: JavaScript must evaluate the entire barrel file to resolve imports, so `global.setup.ts` loads during config evaluation.

---

## When the Error Occurs

The "test.describe() called unexpectedly" error happens under specific conditions:

1. **Bazel with aspect_rules_js** - The filesystem patches affect module loading
2. **Custom test runners** - Runners that spawn Playwright subprocess with specific environment variables
3. **Metadata collection phases** - When collecting test metadata before actual test execution
4. **ESM module loading conflicts** - When the ESM loader registers while fs patches are active

In a simple npm environment (like this repo), the error may not reproduce because Playwright's ESM loader handles the timing differently.

---

## Project Structure

```
playwright-157-repro/
├── playwright.config.ts              # Main config (safe import)
├── playwright-buggy.config.ts        # Config that imports from buggy barrel
├── playwright-tres.config.ts         # Config with "tres" metadata project
├── package.json
├── tsconfig.json
│
├── test-framework/                   # Shared test framework (like honeydew-core)
│   ├── index.ts                      # ✅ SAFE barrel export
│   ├── index-with-bug.ts             # ❌ BUGGY barrel export
│   │
│   ├── config/
│   │   ├── browser-config.ts         # Browser configuration helpers
│   │   └── index.ts
│   │
│   └── src/
│       ├── fixtures/
│       │   ├── fixtures.ts           # Custom Playwright fixtures
│       │   └── index.ts
│       │
│       └── global/
│           ├── global.setup.ts       # ⚠️ Uses test.describe() at module load
│           ├── global.teardown.ts    # ⚠️ Uses test.describe() at module load
│           └── index.ts
│
└── tests/                            # Actual test files for saucedemo.com
    ├── login.spec.ts
    ├── inventory.spec.ts
    └── cart.spec.ts
```

---

## Quick Start

### Install Dependencies

```bash
npm install
```

### Run Tests

```bash
npm test
```

### Switch Playwright Versions

```bash
# Use Playwright 1.50 (works with buggy pattern)
npm run use:pw150

# Use Playwright 1.57 (stricter phase enforcement)
npm run use:pw157
```

---

## The Fix

### Option 1: Remove from Barrel Export (Recommended)

Don't include global setup/teardown in the main barrel export:

```typescript
// test-framework/index.ts

// ✅ These are fine
export { customTest, expect } from "./src/fixtures/index.js";
export { chromiumDesktop, setup, teardown } from "./config/index.js";

// ❌ DON'T do this - it can cause the bug
// export * from "./src/global/index.js";
```

### Option 2: Use Path Resolution Instead of Imports

If you need to reference global setup paths, use `require.resolve()`:

```typescript
// playwright.config.ts
import { dirname, join } from "path";

// Get path without importing the module
const frameworkPath = dirname(require.resolve("./test-framework/package.json"));
const setupPath = join(frameworkPath, "src/global");

export default defineConfig({
    projects: [
        {
            name: "setup",
            testDir: setupPath,
            testMatch: /global\.setup\.ts/,
        },
    ],
});
```

### Option 3: Disable FS Patches for Playwright (Bazel-specific)

When spawning Playwright from a Bazel environment:

```typescript
// Disable aspect_rules_js fs patches for Playwright execution
const spawnEnv = { ...process.env, JS_BINARY__PATCH_NODE_FS: "0" };
spawn("npx", ["playwright", "test"], { env: spawnEnv });
```

### Option 4: Use Unpatched realpath (Bazel-specific)

```typescript
// Use unpatched realpath if available (set by aspect_rules_js patches)
const fsAny = fs as any;
const realpathFn = fsAny._unpatched?.realpathSync || fs.realpathSync;
const realCfgPath = realpathFn(cfgPath);
```

---

## Bazel + aspect_rules_js Specifics

### The FS Patch Problem

Playwright 1.57 introduced changes to ESM loader registration (commit `b536b38a7`):

**Before (1.50):**
- ESM loader registered in a NEW child process via `restartWithExperimentalTsEsm()`
- Clean environment, no fs patches

**After (1.57):**
- ESM loader registered in CURRENT process via `require('node:module').register()`
- Patches are already active, causing conflicts

### Execution Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│ Bazel js_binary Wrapper Starts                                       │
│ ├── aspect_rules_js patches fs module (JS_BINARY__PATCH_NODE_FS=1)  │
│ └── Starts actual Node.js application                               │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Playwright loadConfig() - v1.57                                      │
│ ├── registerESMLoader() ← Registers hooks with patched fs           │
│ ├── configureESMLoader()                                            │
│ └── loadUserConfig() → Uses patched fs.readFileSync()               │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Result: "Running 0 tests" or config loading errors                   │
└─────────────────────────────────────────────────────────────────────┘
```

### BUILD.bazel Fix

```python
playwright_test(
    config = "playwright.config.js",
    env = {
        # Disable fs patches for Playwright 1.57+
        "JS_BINARY__PATCH_NODE_FS": "0",
    },
    preserve_symlinks_main = True,
)
```

---

## Test Application

This repo uses [SauceDemo](https://www.saucedemo.com/) for test demonstrations:

- **URL**: https://www.saucedemo.com/
- **Test Credentials**:
  - `standard_user` / `secret_sauce`
  - `locked_out_user` / `secret_sauce`

---

## Scripts

| Script | Description |
|--------|-------------|
| `npm test` | Run all tests |
| `npm run test:headed` | Run tests in headed mode |
| `npm run test:debug` | Run tests in debug mode |
| `npm run use:pw150` | Switch to Playwright 1.50.0 |
| `npm run use:pw157` | Switch to Playwright 1.57.0 |

---

## Key Insights

1. **Barrel exports are convenient but dangerous** - They can cause unexpected module loading during config evaluation

2. **Playwright 1.57 has stricter phase separation** - Config loading, test collection, and test execution are now more clearly separated

3. **Bazel environments need special handling** - The fs patches conflict with Playwright's ESM loader

4. **The fix is architectural** - Separate what's imported during config loading from what's loaded during test execution

---

## Related Resources

- [Playwright 1.57 Changelog](https://playwright.dev/docs/release-notes)
- [aspect_rules_js Documentation](https://docs.aspect.build/rules/aspect_rules_js)
- [ESM Loader Hooks API](https://nodejs.org/api/module.html#customization-hooks)

## License

MIT
