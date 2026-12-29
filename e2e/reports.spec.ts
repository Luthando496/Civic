import { expect, test } from "@playwright/test";

// Reading reports needs no account, so these tests never log in.

test("anyone can browse, search and open a public report", async ({ page }) => {
  await page.goto("/reports");
  await expect(page.getByRole("heading", { name: "Community reports" })).toBeVisible();
  const first = page.locator("article").first();
  await expect(first).toBeVisible();
  const title = (await first.getByRole("heading").innerText()).trim();

  // Searching for a known title finds it.
  await page.getByPlaceholder("Search title or suburb").fill(title.slice(0, 12));
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/q=/);
  await expect(page.locator("article").filter({ hasText: title }).first()).toBeVisible();

  // Opening it shows the report, its status meaning and the timeline.
  await page.locator("article").filter({ hasText: title }).first().getByRole("link").click();
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Report timeline" })).toBeVisible();
  await expect(page.getByText("Report submitted").first()).toBeVisible();
  // Visitors see no private details: no reporter name or email, and a prompt to log in to confirm.
  await expect(page.getByText("Reported by a resident")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in to say you see this too" })).toBeVisible();
});

test("asking for a page that does not exist shows the last page, not an error", async ({ page }) => {
  await page.goto("/reports?page=9999");
  await expect(page.getByRole("heading", { name: "Community reports" })).toBeVisible();
  await expect(page.locator("article").first()).toBeVisible();
  const pager = page.getByText(/Page \d+ of \d+/);
  if (await pager.count()) {
    const [, current, total] = (await pager.first().innerText()).match(/Page (\d+) of (\d+)/)!;
    expect(current).toBe(total);
  }
});

test("odd search text and bad ids never break the page", async ({ page }) => {
  for (const q of ["%", "_", '"quoted"', "a,b)(c", "*", "\\"]) {
    await page.goto(`/reports?q=${encodeURIComponent(q)}`);
    await expect(page.getByRole("heading", { name: "Community reports" })).toBeVisible();
  }
  for (const id of ["not-a-uuid", "00000000-0000-0000-0000-000000000000", "1;drop table reports"]) {
    await page.goto(`/reports/${encodeURIComponent(id)}`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  }
});
