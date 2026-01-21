/**
 * Playwright Configuration - BUGGY VERSION
 * 
 * This config demonstrates the barrel export issue by:
 * 1. Importing from a barrel file that includes global setup exports
 * 2. Using an exported constant from global.setup.ts (forces module evaluation)
 * 
 * Run with: npx playwright test --config playwright-buggy.config.ts
 * 
 * Expected error in Playwright 1.57:
 *   Error: Playwright Test did not expect test.describe() to be called here.
 */
import { defineConfig, devices } from "@playwright/test";

// ❌ This import triggers the bug!
// The barrel file re-exports from global.setup.ts, causing test.describe() 
// to execute during config loading.
// We import SETUP_TIMEOUT to force the module to be fully evaluated.
import { chromiumDesktop, SETUP_TIMEOUT } from "./test-framework/index-with-bug.js";

console.log(`Using SETUP_TIMEOUT: ${SETUP_TIMEOUT}`);

export default defineConfig({
    testDir: "./tests",
    
    // Use the imported timeout to ensure the import is not tree-shaken
    timeout: SETUP_TIMEOUT,
    
    expect: {
        timeout: 5_000,
    },
    
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: "html",
    
    use: {
        baseURL: "https://www.saucedemo.com",
        trace: "on-first-retry",
        screenshot: "only-on-failure",
    },
    
    projects: [
        // Setup project - this pattern is common in test frameworks
        {
            name: "setup",
            testDir: "./test-framework/src/global",
            testMatch: /global\.setup\.ts/,
        },
        
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
            dependencies: ["setup"],
        },
    ],
});
