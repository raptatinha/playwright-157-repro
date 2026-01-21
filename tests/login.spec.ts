/**
 * Login Tests for SauceDemo
 * 
 * These tests verify the login functionality at https://www.saucedemo.com
 * They work correctly with both Playwright 1.50 and 1.57.
 */
import { test, expect } from "@playwright/test";

// Test credentials from SauceDemo
const STANDARD_USER = "standard_user";
const LOCKED_USER = "locked_out_user";
const PASSWORD = "secret_sauce";

test.describe("Login Page", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/");
    });

    test("should display login form", async ({ page }) => {
        // Check that the login form elements are visible
        await expect(page.locator("#user-name")).toBeVisible();
        await expect(page.locator("#password")).toBeVisible();
        await expect(page.locator("#login-button")).toBeVisible();
    });

    test("should login with valid credentials", async ({ page }) => {
        // Fill in login form
        await page.locator("#user-name").fill(STANDARD_USER);
        await page.locator("#password").fill(PASSWORD);
        await page.locator("#login-button").click();

        // Should be redirected to inventory page
        await expect(page).toHaveURL(/inventory/);
        await expect(page.locator(".title")).toHaveText("Products");
    });

    test("should show error for locked out user", async ({ page }) => {
        // Try to login with locked out user
        await page.locator("#user-name").fill(LOCKED_USER);
        await page.locator("#password").fill(PASSWORD);
        await page.locator("#login-button").click();

        // Should show error message
        const errorMessage = page.locator('[data-test="error"]');
        await expect(errorMessage).toBeVisible();
        await expect(errorMessage).toContainText("locked out");
    });

    test("should show error for invalid credentials", async ({ page }) => {
        // Try to login with invalid credentials
        await page.locator("#user-name").fill("invalid_user");
        await page.locator("#password").fill("invalid_password");
        await page.locator("#login-button").click();

        // Should show error message
        const errorMessage = page.locator('[data-test="error"]');
        await expect(errorMessage).toBeVisible();
        await expect(errorMessage).toContainText("Username and password do not match");
    });

    test("should show error for empty credentials", async ({ page }) => {
        // Click login without entering credentials
        await page.locator("#login-button").click();

        // Should show error message
        const errorMessage = page.locator('[data-test="error"]');
        await expect(errorMessage).toBeVisible();
        await expect(errorMessage).toContainText("Username is required");
    });
});
