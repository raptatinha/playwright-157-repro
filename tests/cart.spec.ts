/**
 * Shopping Cart Tests for SauceDemo
 * 
 * These tests verify the cart and checkout functionality.
 */
import { test, expect } from "@playwright/test";

const STANDARD_USER = "standard_user";
const PASSWORD = "secret_sauce";

test.describe("Shopping Cart", () => {
    // Login and add item to cart before each test
    test.beforeEach(async ({ page }) => {
        await page.goto("/");
        await page.locator("#user-name").fill(STANDARD_USER);
        await page.locator("#password").fill(PASSWORD);
        await page.locator("#login-button").click();
        await expect(page).toHaveURL(/inventory/);
    });

    test("should navigate to cart page", async ({ page }) => {
        // Add an item first
        await page.locator('[data-test^="add-to-cart"]').first().click();
        
        // Click on cart
        await page.locator(".shopping_cart_link").click();

        // Should be on cart page
        await expect(page).toHaveURL(/cart/);
        await expect(page.locator(".title")).toHaveText("Your Cart");
    });

    test("should display cart items", async ({ page }) => {
        // Add two items
        await page.locator('[data-test^="add-to-cart"]').first().click();
        await page.locator('[data-test^="add-to-cart"]').nth(1).click();

        // Go to cart
        await page.locator(".shopping_cart_link").click();

        // Should show 2 items
        const cartItems = page.locator(".cart_item");
        await expect(cartItems).toHaveCount(2);
    });

    test("should remove item from cart page", async ({ page }) => {
        // Add an item
        await page.locator('[data-test^="add-to-cart"]').first().click();

        // Go to cart
        await page.locator(".shopping_cart_link").click();

        // Remove the item
        await page.locator('[data-test^="remove"]').click();

        // Cart should be empty
        const cartItems = page.locator(".cart_item");
        await expect(cartItems).toHaveCount(0);
    });

    test("should continue shopping from cart", async ({ page }) => {
        // Go to cart
        await page.locator(".shopping_cart_link").click();

        // Click continue shopping
        await page.locator('[data-test="continue-shopping"]').click();

        // Should be back on inventory
        await expect(page).toHaveURL(/inventory/);
    });

    test("should proceed to checkout", async ({ page }) => {
        // Add an item
        await page.locator('[data-test^="add-to-cart"]').first().click();

        // Go to cart
        await page.locator(".shopping_cart_link").click();

        // Click checkout
        await page.locator('[data-test="checkout"]').click();

        // Should be on checkout step one
        await expect(page).toHaveURL(/checkout-step-one/);
        await expect(page.locator(".title")).toHaveText("Checkout: Your Information");
    });
});

test.describe("Checkout Flow", () => {
    test.beforeEach(async ({ page }) => {
        // Login, add item, go to cart, start checkout
        await page.goto("/");
        await page.locator("#user-name").fill(STANDARD_USER);
        await page.locator("#password").fill(PASSWORD);
        await page.locator("#login-button").click();
        await page.locator('[data-test^="add-to-cart"]').first().click();
        await page.locator(".shopping_cart_link").click();
        await page.locator('[data-test="checkout"]').click();
    });

    test("should complete checkout with valid info", async ({ page }) => {
        // Fill checkout info
        await page.locator('[data-test="firstName"]').fill("John");
        await page.locator('[data-test="lastName"]').fill("Doe");
        await page.locator('[data-test="postalCode"]').fill("12345");
        await page.locator('[data-test="continue"]').click();

        // Should be on step two (overview)
        await expect(page).toHaveURL(/checkout-step-two/);
        await expect(page.locator(".title")).toHaveText("Checkout: Overview");

        // Complete purchase
        await page.locator('[data-test="finish"]').click();

        // Should see confirmation
        await expect(page).toHaveURL(/checkout-complete/);
        await expect(page.locator(".complete-header")).toHaveText("Thank you for your order!");
    });

    test("should show error for missing checkout info", async ({ page }) => {
        // Click continue without filling info
        await page.locator('[data-test="continue"]').click();

        // Should show error
        const errorMessage = page.locator('[data-test="error"]');
        await expect(errorMessage).toBeVisible();
        await expect(errorMessage).toContainText("First Name is required");
    });

    test("should cancel checkout", async ({ page }) => {
        // Click cancel
        await page.locator('[data-test="cancel"]').click();

        // Should be back on cart
        await expect(page).toHaveURL(/cart/);
    });
});
