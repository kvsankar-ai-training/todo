import { expect, test } from "@playwright/test";

// Each test uses a unique title so the tests don't interfere with one another
// (they share a single backend database for the run).
const unique = (name: string) => `${name} ${Date.now()}`;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("adds a todo", async ({ page }) => {
  const title = unique("Write e2e tests");

  await page.getByPlaceholder("What needs to be done?").fill(title);
  await page.getByRole("button", { name: "Add" }).click();

  await expect(page.getByText(title)).toBeVisible();
});

test("toggles a todo done and back", async ({ page }) => {
  const title = unique("Toggle me");

  await page.getByPlaceholder("What needs to be done?").fill(title);
  await page.getByRole("button", { name: "Add" }).click();

  const item = page.getByText(title);
  await expect(item).toBeVisible();

  await item.click();
  await expect(item).toHaveClass("done");

  await item.click();
  await expect(item).not.toHaveClass("done");
});

test("deletes a todo", async ({ page }) => {
  const title = unique("Delete me");

  await page.getByPlaceholder("What needs to be done?").fill(title);
  await page.getByRole("button", { name: "Add" }).click();

  await expect(page.getByText(title)).toBeVisible();

  // Find the row holding this title and click its Delete button (role-based,
  // so it doesn't depend on the exact DOM sibling structure).
  await page
    .locator("li", { hasText: title })
    .getByRole("button", { name: "Delete" })
    .click();

  await expect(page.getByText(title)).toHaveCount(0);
});
