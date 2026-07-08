import { test, expect } from "@playwright/test";

test.describe("ComplianceGuard Smoke Tests", () => {
    test("successful admin login and dashboard load", async ({ page }) => {
        await page.goto("/");

        // Login
        await page.fill('input[placeholder="Enter your username"]', "admin");
        await page.fill('input[placeholder="Enter your password"]', "admin123");
        await page.click('button:has-text("Sign In")');

        // Verify Dashboard
        await expect(page.locator("text=Total Records")).toBeVisible({ timeout: 15000 });
        await expect(page.locator("text=Administrator").first()).toBeVisible({ timeout: 15000 });
    });

    test("viewer (bookends) has restricted access but can see records", async ({ page }) => {
        await page.goto("/");

        // Login
        await page.fill('input[placeholder="Enter your username"]', "bookends");
        await page.fill('input[placeholder="Enter your password"]', "bookends123");
        await page.click('button:has-text("Sign In")');

        // Verify Dashboard
        await expect(page.locator("text=Total Records")).toBeVisible();

        // Navigate to Records
        await page.click('button:has-text("Records")');
        await expect(page.locator('button:has-text("unpaid")').first()).toBeVisible();

        // Verify Settings is not in the sidebar (Admin only)
        await expect(page.locator('button:has-text("Settings")')).not.toBeVisible();
    });
});
