/**
 * Global Setup File
 * 
 * ⚠️ THIS IS THE PROBLEMATIC PATTERN ⚠️
 * 
 * This file uses `setup.describe()` at module load time (top-level).
 * When imported during config evaluation (via barrel exports),
 * Playwright 1.57 throws: "test.describe() called unexpectedly"
 * 
 * The issue is that `setup` is just `customTest` (which extends Playwright's `test`),
 * and calling `.describe()` on it registers test suites. In Playwright 1.57,
 * this is not allowed during the config loading phase.
 */
import { customTest as setup } from "../fixtures/index.js";

// ❌ This executes at module load time!
// When this file is imported during config loading, it crashes in PW 1.57
setup.describe("Global Setup", () => {
    setup.beforeAll(async ({ page }) => {
        console.log("🚀 Global setup: beforeAll running");
        // Example: could set up test data, authenticate, etc.
    });

    setup("placeholder test for setup", async ({ page }) => {
        // This test exists to satisfy Playwright's requirement
        // that describe blocks contain tests
        console.log("Global setup placeholder test");
    });
});
