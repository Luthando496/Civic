import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");

const email = `e2e-${Date.now()}@civicpulse.test`;
const password = `e2e-${crypto.randomUUID()}`;

// Remove the account this file created, even if a step failed.
test.afterAll(async () => {
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const created = data.users.find((user) => user.email === email);
  if (created) await admin.auth.admin.deleteUser(created.id);
});

test("protected pages send visitors to log in", async ({ page }) => {
  for (const path of ["/dashboard", "/report/new", "/account", "/reset-password"]) {
    await page.goto(path);
    await expect(page).toHaveURL(`/login?next=${encodeURIComponent(path)}`);
  }
});

test("register, log out, log in and edit the profile", async ({ page }) => {
  await page.goto("/register?next=/report/new");
  await page.getByLabel("Display name").fill("Test Resident");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/report/new");

  await page.goto("/account");
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
  await expect(page.getByLabel("Display name")).toHaveValue("Test Resident");

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);

  // A wrong password gets a message that does not reveal whether the account exists.
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();

  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/account");

  await page.getByLabel("Suburb (optional)").fill("Testville");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Suburb (optional)")).toHaveValue("Testville");
});

test("a link cannot send someone to another website after logging in", async ({ page }) => {
  await page.goto("/register?next=https://example.com");
  await expect(page.getByRole("link", { name: "Log in" }).last()).toHaveAttribute("href", "/login?next=%2Fdashboard");
});
