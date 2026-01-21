/**
 * Playwright Configuration - TRES Metadata Collection Pattern
 * 
 * This config mimics the "tres" project pattern from the original issue.
 * The "tres" project is used for metadata collection and has a testDir
 * that points to test files, causing them to be loaded during config evaluation.
 * 
 * Run with: npx playwright test --config playwright-tres.config.ts --project tres --list
 */
import { defineConfig, devices } from "@playwright/test";

// ❌ This import triggers the bug!
import { chromiumDesktop } from "./test-framework/index-with-bug.js";

const testDir = "./tests";

export default defineConfig({
    testDir,
    
    timeout: 30_000,
    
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
        // "tres" project - used for metadata collection
        // This pattern can trigger the issue when combined with barrel exports
        // that include global setup files
        {
            name: "tres",
            testDir,
            // The original issue was that this project had a testDir that
            // would cause Playwright to discover test files during config evaluation
        },
        
        // Global setup project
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
