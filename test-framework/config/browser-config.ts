/**
 * Browser configuration helpers.
 * These are typically used in playwright.config.ts
 */
import type { PlaywrightTestProject } from "@playwright/test";

/**
 * Creates a project configuration for desktop Chrome
 */
export function chromiumDesktop(
    options: Partial<PlaywrightTestProject> = {}
): PlaywrightTestProject {
    return {
        name: "chromium-desktop",
        use: {
            browserName: "chromium",
            viewport: { width: 1280, height: 720 },
            ...options.use,
        },
        ...options,
    };
}

/**
 * Creates a project configuration for mobile Chrome
 */
export function chromiumMobile(
    options: Partial<PlaywrightTestProject> = {}
): PlaywrightTestProject {
    return {
        name: "chromium-mobile",
        use: {
            browserName: "chromium",
            viewport: { width: 375, height: 667 },
            ...options.use,
        },
        ...options,
    };
}

/**
 * Setup project configuration helper.
 * 
 * Note: In the problematic pattern, this would import the actual
 * global.setup.ts file, which triggers the module load issue.
 */
export function setup(options: Partial<PlaywrightTestProject> = {}): PlaywrightTestProject {
    return {
        name: "setup",
        testMatch: /global\.setup\.ts/,
        ...options,
    };
}

/**
 * Teardown project configuration helper.
 */
export function teardown(options: Partial<PlaywrightTestProject> = {}): PlaywrightTestProject {
    return {
        name: "teardown", 
        testMatch: /global\.teardown\.ts/,
        ...options,
    };
}
