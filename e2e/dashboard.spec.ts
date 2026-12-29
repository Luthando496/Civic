import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");

const stamp = Date.now();
const password = `e2e-${crypto.randomUUID()}`;
const emails = {
  one: `e2e-dash1-${stamp}@civicpulse.test`,
  two: `e2e-dash2-${stamp}@civicpulse.test`,
  staff: `e2e-dashstaff-${stamp}@civicpulse.test`,
};
const titles = {
  a: `E2E dashboard A ${stamp}`,
  b: `E2E dashboard B ${stamp}`,
  other: `E2E dashboard other ${stamp}`,
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function actingAs(email: string) {
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { client, id: data.user.id };
}

async function logIn(page: Page, email: string) {
  await page.context().clearCookies();
  await page.goto("/login?next=/dashboard");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.beforeAll(async () => {
  const ids: Record<string, string> = {};
  for (const [key, email] of Object.entries(emails)) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: `Tester ${key}` },
    });
    if (error) throw error;
    ids[key] = data.user.id;
  }
  await admin.from("user_roles").insert({ user_id: ids.staff, role: "moderator" });

  const { data: category } = await admin.from("categories").select("slug").eq("is_active", true).limit(1).single();
  const create = async (email: string, title: string) => {
    const person = await actingAs(email);
    const { data, error } = await person.client.rpc("create_report", {
      p_title: title,
      p_description: "A report created by the dashboard browser test.",
      p_category_slug: category!.slug,
      p_lat: -26.2,
      p_lng: 28.04,
    });
    if (error) throw error;
    return data as string;
  };
  const a = await create(emails.one, titles.a);
  const b = await create(emails.one, titles.b);
  await create(emails.two, titles.other);

  // A photo still waiting for review on report A.
  await admin.from("report_images").insert({ report_id: a, storage_path: `e2e/${stamp}.webp`, review_state: "pending" });
  // Report B was rejected, with a reason.
  await admin.from("reports").update({ status: "rejected" }).eq("id", b);
  await admin.from("report_updates").insert({
    report_id: b, actor_kind: "moderator", previous_status: "submitted", new_status: "rejected",
    note: "Duplicate of another report.",
  });
  // The second resident confirms report A.
  const two = await actingAs(emails.two);
  const { error } = await two.client.from("report_confirmations").insert({ report_id: a, user_id: two.id });
  if (error) throw error;
});

test.afterAll(async () => {
  for (const title of Object.values(titles)) await admin.from("reports").delete().eq("title", title);
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const user of data?.users ?? []) {
    if (Object.values(emails).includes(user.email ?? "")) await admin.auth.admin.deleteUser(user.id);
  }
});

test("a resident sees only their own reports, with private details", async ({ page }) => {
  await logIn(page, emails.one);
  await expect(page.getByRole("heading", { name: "My reports" })).toBeVisible();
  await expect(page.getByText("Hello, Tester one")).toBeVisible();

  await expect(page.getByRole("link", { name: titles.a })).toBeVisible();
  await expect(page.getByRole("link", { name: titles.b })).toBeVisible();
  await expect(page.getByText(titles.other)).toHaveCount(0);

  // Counts: two reports, one confirmation received from a neighbour.
  await expect(page.getByText("Reports sent").locator("xpath=preceding-sibling::dd")).toHaveText("2");
  await expect(page.getByText("Confirmations from neighbours").locator("xpath=preceding-sibling::dd")).toHaveText("1");

  // Private details only the owner sees.
  await expect(page.getByText("1 photo awaiting review")).toBeVisible();
  await expect(page.getByText("Moderator's note: Duplicate of another report.")).toBeVisible();

  // The filter narrows the list and lives in the URL.
  await page.getByLabel("Show").selectOption("rejected");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/status=rejected/);
  await expect(page.getByRole("link", { name: titles.b })).toBeVisible();
  await expect(page.getByRole("link", { name: titles.a })).toHaveCount(0);
});

test("the reports a resident confirmed are listed", async ({ page }) => {
  await logIn(page, emails.two);
  await expect(page.getByRole("heading", { name: "Reports you confirmed" })).toBeVisible();
  await expect(page.getByRole("link", { name: titles.a })).toBeVisible();
  // Their own report is in the other list.
  await expect(page.getByRole("link", { name: titles.other })).toBeVisible();
});

test("a moderator's dashboard shows only their own reports, not everyone's", async ({ page }) => {
  await logIn(page, emails.staff);
  await expect(page.getByText("You have not reported anything yet")).toBeVisible();
  await expect(page.getByText(titles.a)).toHaveCount(0);
});
