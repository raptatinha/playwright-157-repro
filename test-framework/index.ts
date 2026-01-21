/**
 * TEST FRAMEWORK - Main Barrel Export
 * 
 * ⚠️ THIS IS THE ROOT CAUSE OF THE ISSUE ⚠️
 * 
 * This barrel file re-exports everything from the framework.
 * The problem is that it includes exports from global.setup.ts and
 * global.teardown.ts, which execute test.describe() at module load time.
 * 
 * When playwright.config.ts imports ANYTHING from this file:
 *   import { chromiumDesktop } from "./test-framework/index.js";
 * 
 * JavaScript must evaluate the ENTIRE barrel file to resolve the export,
 * which means global.setup.ts and global.teardown.ts also get loaded,
 * executing their test.describe() calls during config evaluation.
 * 
 * In Playwright 1.57, this causes:
 *   "Error: Playwright Test did not expect test.describe() to be called here."
 */

// Fixtures - used by test files
export { customTest, expect, type CustomFixtures } from "./src/fixtures/index.js";

// Config helpers - used by playwright.config.ts
export { chromiumDesktop, chromiumMobile, setup, teardown } from "./config/index.js";

// ⚠️ THE PROBLEM: These exports trigger test.describe() at import time!
// Uncomment the line below to trigger the bug in Playwright 1.57:
// export * from "./src/global/index.js";

// When the above line is commented out, the issue doesn't occur because
// global.setup.ts and global.teardown.ts are never imported during config loading.
