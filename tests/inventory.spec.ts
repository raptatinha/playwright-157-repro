/**
 * Inventory Page Tests for SauceDemo
 * 
 * These tests verify the product inventory functionality.
 */
import { test, expect } from "@playwright/test";

const STANDARD_USER = "standard_user";
const PASSWORD = "secret_sauce";

test.describe("Inventory Page", () => {
    // Login before each test
    test.beforeEach(async ({ page }) => {
        await page.goto("/");
        await page.locator("#user-name").fill(STANDARD_USER);
        await page.locator("#password").fill(PASSWORD);
        await page.locator("#login-button").click();
        await expect(page).toHaveURL(/inventory/);
    });

    test("should display product list", async ({ page }) => {
        // Check that products are displayed
        const products = page.locator(".inventory_item");
        await expect(products).toHaveCount(6);
    });

    test("should add product to cart", async ({ page }) => {
        // Add first product to cart
        const addToCartButton = page.locator('[data-test^="add-to-cart"]').first();
        await addToCartButton.click();

        // Check that cart badge shows 1
        const cartBadge = page.locator(".shopping_cart_badge");
        await expect(cartBadge).toHaveText("1");
    });

    test("should remove product from cart", async ({ page }) => {
        // Add product first
        const addButton = page.locator('[data-test^="add-to-cart"]').first();
        await addButton.click();

        // Remove it
        const removeButton = page.locator('[data-test^="remove"]').first();
        await removeButton.click();

        // Cart badge should not be visible
        const cartBadge = page.locator(".shopping_cart_badge");
        await expect(cartBadge).not.toBeVisible();
    });

    test("should sort products by price low to high", async ({ page }) => {
        // Change sort order
        await page.locator('[data-test="product-sort-container"]').selectOption("lohi");

        // Get all prices
        const prices = await page.locator(".inventory_item_price").allTextContents();
        const numericPrices = prices.map(p => parseFloat(p.replace("$", "")));

        // Verify sorted ascending
        for (let i = 1; i < numericPrices.length; i++) {
            expect(numericPrices[i]).toBeGreaterThanOrEqual(numericPrices[i - 1]);
        }
    });

    test("should navigate to product detail", async ({ page }) => {
        // Click on first product name
        const firstProductName = page.locator(".inventory_item_name").first();
        const productName = await firstProductName.textContent();
        await firstProductName.click();

        // Should be on product detail page
        await expect(page).toHaveURL(/inventory-item/);
        await expect(page.locator(".inventory_details_name")).toHaveText(productName!);
    });

    test("should logout successfully", async ({ page }) => {
        // Open menu
        await page.locator("#react-burger-menu-btn").click();

        // Click logout
        await page.locator("#logout_sidebar_link").click();

        // Should be back on login page
        await expect(page).toHaveURL("/");
        await expect(page.locator("#login-button")).toBeVisible();
    });
});
