/**
 * Custom fixtures that extend Playwright's base test.
 * This pattern is common in shared test frameworks.
 */
import { test as base, type Page, type BrowserContext } from "@playwright/test";

// Define custom fixture types
export interface CustomFixtures {
    /** A pre-authenticated page */
    authenticatedPage: Page;
    /** Custom context with specific settings */
    customContext: BrowserContext;
}

/**
 * Extended test object with custom fixtures.
 * This is similar to how honeydew-core defines `coreTest`.
 */
export const customTest = base.extend<CustomFixtures>({
    // Custom fixture: provides a page that could be pre-authenticated
    authenticatedPage: async ({ page }, use) => {
        // In a real framework, this might do login or setup
        await use(page);
    },

    // Custom fixture: provides a context with specific settings
    customContext: async ({ browser }, use) => {
        const context = await browser.newContext({
            viewport: { width: 1280, height: 720 },
        });
        await use(context);
        await context.close();
    },
});

export { expect } from "@playwright/test";
