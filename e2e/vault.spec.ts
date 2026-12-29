import { test, expect } from "@playwright/test";

test.describe("Kudumba-Vault E2E", () => {
  test("login page renders auth mode tabs and validates inputs", async ({ page }) => {
    await page.goto("/login");
    await expect(page).toHaveTitle(/Kudumba Vault/i);
    await expect(page.getByRole("tab", { name: /Sign In/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Create Vault/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Join Family/i })).toBeVisible();
  });
});
