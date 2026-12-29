import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

process.loadEnvFile(".env.local");
test.describe.configure({ mode: "serial" });

const stamp = Date.now();
const password = `e2e-${crypto.randomUUID()}`;
const roles = ["resident", "flagger", "mod", "admin"] as const;
type Who = (typeof roles)[number];
const emails = Object.fromEntries(roles.map((r) => [r, `e2e-staff-${r}-${stamp}@civicpulse.test`])) as Record<Who, string>;
const names = Object.fromEntries(roles.map((r) => [r, `Stafftest ${r} ${stamp}`])) as Record<Who, string>;
const title = `E2E staff report ${stamp}`;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const ids = {} as Record<Who, string>;
let reportId = "";
let photoPath = "";

async function actingAs(who: Who) {
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({ email: emails[who], password });
  if (error) throw error;
  return client;
}

async function logIn(page: Page, who: Who, next: string) {
  await page.context().clearCookies();
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(emails[who]);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(next);
}

test.beforeAll(async () => {
  for (const who of roles) {
    const { data, error } = await admin.auth.admin.createUser({
      email: emails[who],
      password,
      email_confirm: true,
      user_metadata: { display_name: names[who] },
    });
    if (error) throw error;
    ids[who] = data.user.id;
  }
  await admin.from("user_roles").insert([
    { user_id: ids.mod, role: "moderator" },
    { user_id: ids.admin, role: "admin" },
  ]);

  const { data: category } = await admin.from("categories").select("slug").eq("is_active", true).limit(1).single();
  const resident = await actingAs("resident");
  const { data, error } = await resident.rpc("create_report", {
    p_title: title,
    p_description: "A report created by the staff browser test.",
    p_category_slug: category!.slug,
    p_lat: -26.2,
    p_lng: 28.04,
    p_suburb: "Teststaff",
  });
  if (error) throw error;
  reportId = data;

  // A real (tiny) pending photo, so the private link can be made.
  const image = await sharp({ create: { width: 40, height: 30, channels: 3, background: { r: 90, g: 120, b: 160 } } })
    .webp()
    .toBuffer();
  photoPath = `${reportId}/e2e-${stamp}.webp`;
  const upload = await admin.storage.from("report-photos").upload(photoPath, image, { contentType: "image/webp" });
  if (upload.error) throw upload.error;
  await admin.from("report_images").insert({ report_id: reportId, storage_path: photoPath, width: 40, height: 30 });
});

test.afterAll(async () => {
  if (photoPath) await admin.storage.from("report-photos").remove([photoPath]);
  await admin.from("reports").delete().eq("title", title);
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const mine = new Set(Object.values(emails));
  for (const user of data?.users ?? []) {
    if (mine.has(user.email ?? "")) {
      await admin.from("audit_log").delete().eq("actor_id", user.id);
      await admin.auth.admin.deleteUser(user.id);
    }
  }
  await admin.from("audit_log").delete().eq("target_id", reportId);
});

test("residents and visitors cannot see the staff area", async ({ page }) => {
  await page.goto("/staff");
  await expect(page).toHaveURL(/\/login\?next=%2Fstaff/);

  await logIn(page, "resident", "/account");
  await expect(page.getByRole("link", { name: "Moderation" })).toHaveCount(0);
  for (const path of ["/staff", "/staff/reports", "/staff/photos", "/staff/users", "/staff/audit", "/staff/analytics"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  }

  // Even a hand-made request from a resident is refused by the database itself.
  const resident = await actingAs("resident");
  const { data: images } = await admin.from("report_images").select("id").eq("report_id", reportId);
  const review = await resident.rpc("review_photo", { p_image_id: images![0].id, p_state: "approved" });
  expect(review.error?.message).toContain("Moderators only");
  const hide = await resident.rpc("set_report_hidden", { p_report_id: reportId, p_hidden: true, p_reason: "nope nope" });
  expect(hide.error?.message).toContain("Moderators only");
  const promote = await resident.rpc("set_user_role", { p_user_id: ids.resident, p_role: "admin" });
  expect(promote.error).not.toBeNull();
  const overview = await resident.rpc("staff_overview");
  expect(overview.error?.message).toContain("Moderators only");
  const analytics = await resident.rpc("staff_analytics");
  expect(analytics.error?.message).toContain("Moderators only");
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  expect((await anon.rpc("staff_analytics")).error).not.toBeNull();
});

test("a moderator sees analytics built from the real reports", async ({ page }) => {
  await logIn(page, "mod", "/staff/analytics");
  await expect(page.getByRole("heading", { name: "Analytics", exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: /Column chart of reports submitted per week/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reports by category" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recurring problems" })).toBeVisible();

  // The headline number matches the database.
  const { count } = await admin.from("reports").select("*", { count: "exact", head: true }).eq("is_hidden", false);
  const total = page.locator("dt", { hasText: "Reports (not hidden)" }).locator("xpath=preceding-sibling::dd");
  await expect(total).toHaveText(String(count));
});

test("a moderator sees real counts but cannot open administrator pages", async ({ page }) => {
  await logIn(page, "mod", "/staff");
  await expect(page.getByRole("heading", { name: "Moderation overview" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Moderation" })).toBeVisible();
  await expect(page.getByText("Photos waiting for review")).toBeVisible();
  await expect(page.getByText("Total reports")).toBeVisible();
  await expect(page.getByRole("link", { name: "Users" })).toHaveCount(0);
  await page.goto("/staff/users");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

  const mod = await actingAs("mod");
  const suspend = await mod.rpc("set_user_suspended", { p_user_id: ids.resident, p_suspended: true });
  expect(suspend.error?.message).toContain("Only administrators");
});

test("a resident flags a report and a moderator resolves the flag", async ({ page }) => {
  await logIn(page, "flagger", `/reports/${reportId}`);
  await page.getByText("Report a problem with this report").click();
  await page.getByLabel("What is wrong with it?").fill("This looks like spam to me.");
  await page.getByRole("button", { name: "Send to moderators" }).click();
  await expect(page.getByText("Thank you. A moderator will look at this report.")).toBeVisible();

  await logIn(page, "mod", "/staff/flags");
  await expect(page.getByText("This looks like spam to me.")).toBeVisible();
  await page.getByRole("button", { name: "Mark resolved" }).first().click();
  // On success the page refreshes and the resolved flag leaves the list.
  await expect(page.getByText("This looks like spam to me.")).toHaveCount(0);
  const { data: flags } = await admin.from("report_flags").select("resolved_at, resolved_by").eq("report_id", reportId);
  expect(flags).toHaveLength(1);
  expect(flags![0].resolved_at).not.toBeNull();
  expect(flags![0].resolved_by).toBe(ids.mod);
});

test("a moderator approves a photo and it becomes public", async ({ page }) => {
  await page.goto(`/reports/${reportId}`);
  await expect(page.getByRole("img", { name: /Photo 1 of 1/ })).toHaveCount(0);

  await logIn(page, "mod", "/staff/photos");
  const card = page.getByRole("listitem").filter({ hasText: title });
  await expect(card.getByRole("img")).toBeVisible();
  await card.getByRole("button", { name: "Approve" }).click();
  // On success the approved photo leaves the review queue.
  await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);
  const { data: images } = await admin.from("report_images").select("review_state").eq("report_id", reportId);
  expect(images![0].review_state).toBe("approved");

  await page.context().clearCookies();
  await page.goto(`/reports/${reportId}`);
  await expect(page.getByRole("img", { name: /Photo 1 of 1/ })).toBeVisible();
});

test("status changes need a source note, and hiding needs a reason", async ({ page }) => {
  await logIn(page, "mod", `/staff/reports/${reportId}`);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.getByLabel("Change status to").selectOption({ label: "Under review" });
  await page.getByRole("button", { name: "Update status" }).click();
  await expect(page.getByText("Status updated.")).toBeVisible();

  // "Acknowledged" without a note is refused before it reaches the database.
  await page.getByLabel("Change status to").selectOption({ label: "Acknowledged (note required)" });
  await page.getByRole("button", { name: "Update status" }).click();
  await expect(page.getByText("Say where this information came from.")).toBeVisible();
  await page.getByLabel("Note shown on the public timeline").fill("Confirmed by phone with the ward office on 12 Jan.");
  await page.getByRole("button", { name: "Update status" }).click();
  await expect(page.getByText("Status updated.")).toBeVisible();

  // The database refuses a change the rules do not allow, even if the page were tricked.
  const mod = await actingAs("mod");
  const bad = await mod.rpc("change_report_status", { p_report_id: reportId, p_new_status: "submitted" });
  expect(bad.error?.message).toContain("not allowed");

  // The public timeline shows the note and who wrote it.
  await page.context().clearCookies();
  await page.goto(`/reports/${reportId}`);
  await expect(page.getByText("Confirmed by phone with the ward office on 12 Jan.")).toBeVisible();
  // Two moderator changes so far: Under review, then Acknowledged.
  await expect(page.getByText("by Moderator")).toHaveCount(2);

  // Hiding: a reason is needed, then the public page disappears.
  await logIn(page, "mod", `/staff/reports/${reportId}`);
  await page.getByRole("button", { name: "Hide this report from the public" }).click();
  await expect(page.getByText("Give a reason of at least 5 characters.")).toBeVisible();
  await page.getByLabel("Reason (the reporter will see this)").fill("Contains a private phone number.");
  await page.getByRole("button", { name: "Hide this report from the public" }).click();
  await expect(page.getByText("Report hidden from the public.")).toBeVisible();

  await page.context().clearCookies();
  await page.goto(`/reports/${reportId}`);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

  // The reporter sees why on their dashboard.
  await logIn(page, "resident", "/dashboard");
  await expect(page.getByText("Reason: Contains a private phone number.")).toBeVisible();

  // Show it again.
  await logIn(page, "mod", `/staff/reports/${reportId}`);
  await page.getByRole("button", { name: "Show this report publicly again" }).click();
  await expect(page.getByText("Report is public again.")).toBeVisible();
});

test("an administrator manages roles and suspends accounts, with an audit trail", async ({ page }) => {
  await logIn(page, "admin", "/staff/users");
  await page.getByLabel("Search by display name").fill(names.flagger);
  await page.getByRole("button", { name: "Search" }).click();
  const row = page.getByRole("listitem").filter({ hasText: names.flagger });

  await row.getByLabel(`Role for ${names.flagger}`).selectOption("moderator");
  await row.getByRole("button", { name: "Set role" }).click();
  await expect(row.getByText("Role updated.")).toBeVisible();
  const { data: role } = await admin.from("user_roles").select("role").eq("user_id", ids.flagger).single();
  expect(role?.role).toBe("moderator");

  await row.getByLabel(`Role for ${names.flagger}`).selectOption("none");
  await row.getByRole("button", { name: "Set role" }).click();
  await expect(row.getByText("Role updated.")).toBeVisible();

  await row.getByRole("button", { name: "Suspend account" }).click();
  await expect(row.getByText("Account suspended.")).toBeVisible();
  const flagger = await actingAs("flagger");
  const { data: category } = await admin.from("categories").select("slug").limit(1).single();
  const refused = await flagger.rpc("create_report", {
    p_title: "Should be refused", p_description: "This should not be created at all.",
    p_category_slug: category!.slug, p_lat: -26.2, p_lng: 28.04,
  });
  expect(refused.error?.message).toContain("suspended");
  await row.getByRole("button", { name: "Restore account" }).click();
  await expect(row.getByText("Account restored.")).toBeVisible();

  // An administrator cannot change their own role from the page.
  await page.getByLabel("Search by display name").fill(names.admin);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Your own account cannot be changed here.")).toBeVisible();

  await page.goto("/staff/audit");
  await expect(page.getByText(/set user role/).first()).toBeVisible();
  await expect(page.getByText(/suspend user/).first()).toBeVisible();
  await expect(page.getByText(/review photo/).first()).toBeVisible();
});
