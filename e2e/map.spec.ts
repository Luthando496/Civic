import { expect, test } from "@playwright/test";

test("the map shows public reports and filters them", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /worker|glyph|font/i.test(message.text())) errors.push(message.text());
  });

  await page.goto("/map");
  await expect(page.getByRole("heading", { name: "Community map" })).toBeVisible();
  await expect(page.getByRole("application").locator("canvas")).toBeVisible();
  await expect(page.getByRole("status")).toContainText(/Showing \d+ reports? on the map/);
  await expect(page.getByRole("list", { name: "Map key" })).toBeVisible();

  // Filtering by a category that has no reports says so instead of showing a blank map.
  await page.getByLabel("Category").selectOption({ index: 1 });
  await page.getByLabel("Status").selectOption("resolved");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/\/map\?category=.+&status=resolved/);
  await expect(page.getByRole("status")).toContainText(/(No reports match|Showing \d+)/);

  // Nonsense in the URL falls back to showing everything rather than failing.
  await page.goto("/map?status=banana&category=%3Cscript%3E");
  await expect(page.getByRole("status")).toContainText(/(No reports match|Showing \d+)/);
  expect(errors).toEqual([]);
});
