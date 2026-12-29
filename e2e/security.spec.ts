import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");

const stamp = Date.now();
const email = `e2e-sec-${stamp}@civicpulse.test`;
const password = `e2e-${crypto.randomUUID()}`;
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

test.beforeAll(async () => {
  const { error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { display_name: "Security Tester" },
  });
  if (error) throw error;
});

test.afterAll(async () => {
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const mine = data?.users.find((user) => user.email === email);
  if (mine) await admin.auth.admin.deleteUser(mine.id);
});

test("every page sends the protective headers", async ({ request }) => {
  for (const path of ["/", "/reports", "/map", "/login"]) {
    const response = await request.get(path);
    const headers = response.headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], path).toMatch(/script-src [^;]*'nonce-[A-Za-z0-9+/=]+'/);
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
  // A new nonce for every request.
  const nonceOf = async () => (await (await request.get("/")).headers()["content-security-policy"]).match(/'nonce-([^']+)'/)![1];
  expect(await nonceOf()).not.toBe(await nonceOf());
});

test("pages, the map and the report form load without any CSP violation", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/content security policy|refused to (load|connect|execute|create|apply)/i.test(message.text())) {
      violations.push(message.text());
    }
  });
  page.on("pageerror", (error) => violations.push(String(error)));

  for (const path of ["/", "/reports", "/guidelines", "/privacy", "/login"]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
  }

  // A report page, then the map (it draws tiles and starts a worker).
  await page.goto("/reports");
  await page.locator("article a").first().click();
  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}/);
  await page.goto("/map");
  await expect(page.getByRole("application").locator("canvas")).toBeVisible();
  await page.waitForTimeout(2500); // let tiles and fonts load

  // The report form has the location picker and the photo picker.
  await page.goto("/login?next=/report/new");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/report/new");
  await expect(page.getByRole("application").locator("canvas")).toBeVisible();
  await page.waitForTimeout(2500);

  expect(violations).toEqual([]);
});

test("the login cookie cannot be read by scripts in the page", async ({ page, context }) => {
  await page.goto("/login?next=/account");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/account");

  const cookies = (await context.cookies()).filter((cookie) => cookie.name.startsWith("sb-"));
  expect(cookies.length).toBeGreaterThan(0);
  for (const cookie of cookies) expect(cookie.httpOnly, cookie.name).toBe(true);
  expect(await page.evaluate(() => document.cookie)).not.toContain("sb-");
});

test("a crafted link cannot make a report page say 'thank you' to a visitor", async ({ page }) => {
  await page.goto("/reports");
  await page.locator("article a").first().click();
  const url = new URL(page.url());
  await page.goto(`${url.pathname}?submitted=1&pending=2`);
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByText("Thank you. Your report is now public")).toHaveCount(0);
  await expect(page.getByText("waiting for a moderator")).toHaveCount(0);
});
