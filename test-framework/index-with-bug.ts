/**
 * TEST FRAMEWORK - Barrel Export WITH THE BUG
 * 
 * ⚠️ USE THIS FILE TO REPRODUCE THE PLAYWRIGHT 1.57 ERROR ⚠️
 * 
 * This file includes the problematic export that causes the
 * "test.describe() called unexpectedly" error in Playwright 1.57.
 * 
 * To reproduce:
 * 1. In playwright.config.ts, change import to use this file
 * 2. Run: npm run use:pw157 && npm test
 * 3. See the error!
 */

// Fixtures - used by test files
export { customTest, expect, type CustomFixtures } from "./src/fixtures/index.js";

// Config helpers - used by playwright.config.ts
export { chromiumDesktop, chromiumMobile, setup, teardown } from "./config/index.js";

// ⚠️ THIS EXPORT TRIGGERS THE BUG!
// It causes global.setup.ts and global.teardown.ts to be loaded
// during config evaluation, which executes test.describe() too early.
export * from "./src/global/index.js";

// Re-export the constants from global setup to ensure they're used
export { SETUP_TIMEOUT } from "./src/global/global.setup.js";
