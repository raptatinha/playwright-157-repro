# Playwright "test.describe() called unexpectedly" - Reproduction

This repository reproduces the **"test.describe() called unexpectedly"** error that can occur in Playwright when barrel exports cause test definition code to run during config loading.

## Quick Reproduction

```bash
# Install dependencies
npm install

# Reproduce the error
npm run repro
```

**Expected Output:**
```
📦 global.setup.ts is being loaded!
Error: Playwright Test did not expect test.describe() to be called here.
Most common reasons include:
- You are calling test.describe() in a configuration file.
- You are calling test.describe() in a file that is imported by the configuration file.
```

---

## The Problem

When a **barrel file** (index.ts that re-exports multiple modules) includes exports from files that call `test.describe()` at module load time, importing from that barrel file during config evaluation causes the error.

### The Import Chain

```
playwright.config.ts
    ↓ imports { SETUP_TIMEOUT }
test-framework/index-with-bug.ts (barrel file)
    ↓ exports from
test-framework/src/global/global.setup.ts
    ↓ executes at module load
setup.describe("Global Setup", () => { ... })
    ↓
❌ ERROR: "test.describe() called unexpectedly"
```

### Why It Happens

1. Your config imports something from a barrel file:
   ```typescript
   import { SETUP_TIMEOUT } from "./test-framework/index-with-bug.js";
   ```

2. The barrel file re-exports from global.setup.ts:
   ```typescript
   export { SETUP_TIMEOUT } from "./src/global/global.setup.js";
   ```

3. global.setup.ts has `test.describe()` at the top level:
   ```typescript
   setup.describe("Global Setup", () => {
       // This executes when the module loads!
   });
   ```

4. Playwright throws an error because `test.describe()` is called during config loading, before Playwright is ready to accept test definitions.

---

## Project Structure

```
playwright-157-repro/
├── playwright.config.ts              # ✅ Safe config (uses safe barrel)
├── playwright-buggy.config.ts        # ❌ Buggy config (triggers error)
│
├── test-framework/
│   ├── index.ts                      # ✅ Safe barrel (no global exports)
│   ├── index-with-bug.ts             # ❌ Buggy barrel (exports from global)
│   │
│   └── src/global/
│       └── global.setup.ts           # ⚠️ Has test.describe() at module load
│
└── tests/                            # Tests for saucedemo.com
```

---

## Key Files

### ❌ Buggy Barrel (`test-framework/index-with-bug.ts`)

```typescript
// This export forces global.setup.ts to be evaluated
export { SETUP_TIMEOUT } from "./src/global/global.setup.js";
```

### ❌ Buggy Config (`playwright-buggy.config.ts`)

```typescript
// This import triggers the bug!
import { SETUP_TIMEOUT } from "./test-framework/index-with-bug.js";

export default defineConfig({
    timeout: SETUP_TIMEOUT,  // Using the imported value
    // ...
});
```

### ⚠️ Problematic Setup File (`test-framework/src/global/global.setup.ts`)

```typescript
import { customTest as setup } from "../fixtures/index.js";

export const SETUP_TIMEOUT = 30000;

// ❌ This executes at module load time!
setup.describe("Global Setup", () => {
    setup.beforeAll(async ({ page }) => {
        // setup code
    });
});
```

---

## The Fix

### Option 1: Don't Export from Files with Top-Level test.describe()

```typescript
// ✅ Safe barrel - doesn't export from global.setup.ts
export { customTest, expect } from "./src/fixtures/index.js";
export { chromiumDesktop } from "./config/index.js";

// ❌ DON'T do this
// export { SETUP_TIMEOUT } from "./src/global/global.setup.js";
```

### Option 2: Use Path Resolution Instead of Imports

```typescript
import { dirname, join } from "path";

// Get path without importing the module
const frameworkPath = dirname(require.resolve("./test-framework/package.json"));
const setupPath = join(frameworkPath, "src/global");
```

### Option 3: Wrap test.describe() in a Function

```typescript
// Instead of top-level test.describe()...
export function registerGlobalSetup() {
    setup.describe("Global Setup", () => {
        // Only runs when explicitly called
    });
}
```

---

## Bazel + aspect_rules_js

In Bazel environments with `aspect_rules_js`, there's an additional issue: **filesystem patches** can conflict with Playwright's ESM loader, causing "Running 0 tests" even when tests exist.

**Workaround:**
```typescript
// Disable fs patches when spawning Playwright
const spawnEnv = { ...process.env, JS_BINARY__PATCH_NODE_FS: "0" };
```

---

## Scripts

| Script | Description |
|--------|-------------|
| `npm run repro` | Reproduce the error (uses buggy config) |
| `npm test` | Run tests with safe config |
| `npm run test:buggy` | Run tests with buggy config (will fail) |
| `npm run use:pw150` | Switch to Playwright 1.50.0 |
| `npm run use:pw157` | Switch to Playwright 1.57.0 |

---

## Test Application

Tests use [SauceDemo](https://www.saucedemo.com/):
- **Credentials**: `standard_user` / `secret_sauce`
- **Tests**: Login, inventory, cart, checkout

---

## License

MIT
