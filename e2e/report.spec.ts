import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");

const email = `e2e-report-${Date.now()}@civicpulse.test`;
const password = `e2e-${crypto.randomUUID()}`;
const title = `E2E pothole ${Date.now()}`;

function adminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Remove the test report and account, even if a step failed. Deleting an account
// keeps its reports (the reporter becomes empty), so the report goes first.
test.afterAll(async () => {
  const admin = adminClient();
  await admin.from("reports").delete().eq("title", title);
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const created = data.users.find((user) => user.email === email);
  if (created) await admin.auth.admin.deleteUser(created.id);
});

test("a resident drops a pin and submits a report", async ({ page }) => {
  const mapErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /worker/i.test(message.text())) mapErrors.push(message.text());
  });

  await page.goto("/register?next=/report/new");
  await page.getByLabel("Display name").fill("Report Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/report/new");

  // Submitting without a pin is refused with a clear message.
  await page.getByLabel("Short title").fill(title);
  await page.getByLabel("Category").selectOption({ index: 1 });
  await page.getByLabel("What is the problem?").fill("A deep pothole has opened up in the road near the taxi rank.");
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByText("Choose the location on the map.")).toBeVisible();
  // What was typed is still there.
  await expect(page.getByLabel("Short title")).toHaveValue(title);

  // Drop a pin by clicking the map canvas.
  const map = page.getByRole("application");
  await expect(map.locator("canvas")).toBeVisible();
  await map.click({ position: { x: 200, y: 150 } });
  await expect(page.getByText(/Pin placed/)).toBeVisible();
  // The map's background worker must have started (it draws the roads and labels).
  expect(mapErrors).toEqual([]);

  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}\?submitted=1/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Your report is now public")).toBeVisible();
});
