import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");

const stamp = Date.now();
const password = `e2e-${crypto.randomUUID()}`;
const title = `E2E confirmations ${stamp}`;
const emails = {
  owner: `e2e-owner-${stamp}@civicpulse.test`,
  a: `e2e-a-${stamp}@civicpulse.test`,
  b: `e2e-b-${stamp}@civicpulse.test`,
  c: `e2e-c-${stamp}@civicpulse.test`,
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** A client that acts as one signed-in person, the same way the app's server code does. */
async function actingAs(email: string) {
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { client, id: data.user.id };
}

async function logIn(page: Page, email: string, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(next);
}

let reportId = "";

test.beforeAll(async () => {
  for (const email of Object.values(emails)) {
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: "E2E Tester" },
    });
    if (error) throw error;
  }
  const { data: category } = await admin.from("categories").select("slug").eq("is_active", true).limit(1).single();
  const owner = await actingAs(emails.owner);
  const { data, error } = await owner.client.rpc("create_report", {
    p_title: title,
    p_description: "A report created by the confirmations browser test.",
    p_category_slug: category!.slug,
    p_lat: -26.2,
    p_lng: 28.04,
  });
  if (error) throw error;
  reportId = data;
});

test.afterAll(async () => {
  await admin.from("reports").delete().eq("title", title);
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const user of data?.users ?? []) {
    if (Object.values(emails).includes(user.email ?? "")) await admin.auth.admin.deleteUser(user.id);
  }
});

test("residents confirm a report, and three confirmations make it community confirmed", async ({ page }) => {
  const path = () => `/reports/${reportId}`;

  // A visitor is asked to log in.
  await page.goto(path());
  await expect(page.getByRole("link", { name: "Log in to say you see this too" })).toBeVisible();

  // The reporter cannot confirm their own report: no button, and the database refuses too.
  await logIn(page, emails.owner, path());
  await expect(page.getByText("You reported this problem")).toBeVisible();
  await expect(page.getByRole("button", { name: "I see this too" })).toHaveCount(0);
  const owner = await actingAs(emails.owner);
  const own = await owner.client.from("report_confirmations").insert({ report_id: reportId, user_id: owner.id });
  expect(own.error?.message).toContain("cannot confirm your own report");

  // Someone else confirms, then withdraws, then confirms again.
  await page.context().clearCookies();
  await logIn(page, emails.a, path());
  await page.getByRole("button", { name: "I see this too" }).click();
  await expect(page.getByText("You confirmed this")).toBeVisible();
  await expect(page.getByText("1 resident confirmed this")).toBeVisible();
  await page.getByRole("button", { name: "Withdraw my confirmation" }).click();
  await expect(page.getByRole("button", { name: "I see this too" })).toBeVisible();
  await expect(page.getByText("0 residents confirmed this")).toBeVisible();
  await page.getByRole("button", { name: "I see this too" }).click();
  await expect(page.getByText("You confirmed this")).toBeVisible();

  // The same person cannot confirm twice, even by sending the request by hand.
  const again = await actingAs(emails.a);
  const duplicate = await again.client.from("report_confirmations").insert({ report_id: reportId, user_id: again.id });
  expect(duplicate.error?.code).toBe("23505");
  const { count } = await admin.from("report_confirmations").select("*", { count: "exact", head: true }).eq("report_id", reportId);
  expect(count).toBe(1);

  // Two more confirmations reach the threshold of three. The database promotes the report.
  for (const email of [emails.b, emails.c]) {
    const person = await actingAs(email);
    const { error } = await person.client.from("report_confirmations").insert({ report_id: reportId, user_id: person.id });
    expect(error).toBeNull();
  }
  await page.reload();
  await expect(page.getByText("3 residents confirmed this")).toBeVisible();
  await expect(page.getByText("Community confirmed:")).toBeVisible();
  await expect(page.getByText("by Automatic")).toBeVisible();
  await expect(page.getByText("3 confirmations reached")).toBeVisible();
});

test("only the reporter can reopen a resolved report", async ({ page }) => {
  // A moderator would resolve it; the test does it directly.
  await admin.from("reports").update({ status: "resolved", resolved_at: new Date().toISOString() }).eq("id", reportId);

  await logIn(page, emails.a, `/reports/${reportId}`);
  await expect(page.getByRole("button", { name: "Reopen this report" })).toHaveCount(0);
  // And the database refuses even if someone sends the request by hand.
  const stranger = await actingAs(emails.a);
  const refused = await stranger.client.rpc("change_report_status", { p_report_id: reportId, p_new_status: "reopened" });
  expect(refused.error?.message).toContain("not allowed");
  await page.context().clearCookies();

  await logIn(page, emails.owner, `/reports/${reportId}`);
  await page.getByLabel("What is still wrong?").fill("The hole has opened up again.");
  await page.getByRole("button", { name: "Reopen this report" }).click();
  await expect(page.getByText("Reopened:")).toBeVisible();
  await expect(page.getByText("The hole has opened up again.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reopen this report" })).toHaveCount(0);
});
