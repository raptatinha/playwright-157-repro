/**
 * Global Teardown File
 * 
 * ⚠️ SAME PROBLEMATIC PATTERN AS global.setup.ts ⚠️
 * 
 * Uses `teardown.describe()` at module load time.
 * Crashes in Playwright 1.57 when imported during config evaluation.
 */
import { customTest as teardown } from "../fixtures/index.js";

// ❌ This executes at module load time!
teardown.describe("Global Teardown", () => {
    teardown("cleanup test state", async ({ page }) => {
        console.log("🧹 Teardown: cleaning up test state");
        // Example: clean up test data, logout, etc.
    });
});
