/**
 * Playwright Configuration
 * 
 * This config demonstrates the barrel export issue.
 * 
 * =====================================================
 * TO REPRODUCE THE PLAYWRIGHT 1.57 BUG:
 * =====================================================
 * 
 * 1. Change the import below from:
 *      "./test-framework/index.js"
 *    to:
 *      "./test-framework/index-with-bug.js"
 * 
 * 2. Run: npm run use:pw157 && npm test
 * 
 * 3. You'll see:
 *    "Error: Playwright Test did not expect test.describe() to be called here."
 * 
 * =====================================================
 * WHY IT WORKS WITH THE SAFE IMPORT:
 * =====================================================
 * 
 * The safe barrel file (index.js) doesn't re-export from
 * global.setup.ts or global.teardown.ts, so those files
 * are never loaded during config evaluation.
 */
import { defineConfig, devices } from "@playwright/test";

// ✅ SAFE: This barrel file doesn't include global setup/teardown exports
import { chromiumDesktop } from "./test-framework/index.js";

// ❌ BROKEN: Uncomment this to trigger the bug in Playwright 1.57
// import { chromiumDesktop } from "./test-framework/index-with-bug.js";

export default defineConfig({
    testDir: "./tests",
    
    // Timeout for each test
    timeout: 30_000,
    
    // Expect timeout
    expect: {
        timeout: 5_000,
    },
    
    // Run tests in parallel
    fullyParallel: true,
    
    // Fail the build on CI if test.only is left in code
    forbidOnly: !!process.env.CI,
    
    // Retry failed tests
    retries: process.env.CI ? 2 : 0,
    
    // Limit parallel workers on CI
    workers: process.env.CI ? 1 : undefined,
    
    // Reporter
    reporter: "html",
    
    // Shared settings for all projects
    use: {
        // Base URL for navigation
        baseURL: "https://www.saucedemo.com",
        
        // Capture trace on failure
        trace: "on-first-retry",
        
        // Capture screenshot on failure
        screenshot: "only-on-failure",
    },
    
    // Configure projects
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
        },
        
        // Example of using the framework's helper function
        // chromiumDesktop({ testDir: "./tests" }),
    ],
});
