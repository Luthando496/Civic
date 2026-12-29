import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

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
  // Photo files are not removed automatically when a report row is deleted.
  const { data: reports } = await admin.from("reports").select("id").eq("title", title);
  for (const report of reports ?? []) {
    const { data: files } = await admin.storage.from("report-photos").list(report.id);
    if (files?.length) await admin.storage.from("report-photos").remove(files.map((file) => `${report.id}/${file.name}`));
  }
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

  // A big photo that carries a GPS position and a copyright tag.
  const photo = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: { r: 120, g: 90, b: 60 } } })
    .jpeg()
    .withExif({ IFD0: { Copyright: "private owner" }, IFD3: { GPSLatitudeRef: "S", GPSLongitudeRef: "E" } })
    .toBuffer();
  await page.getByTestId("photo-picker").setInputFiles({ name: "pothole.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByAltText("Chosen photo 1")).toBeVisible();

  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}\?submitted=1/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Your report is now public")).toBeVisible();
  await expect(page.getByText("Your photo is waiting for a moderator")).toBeVisible();

  // The photo is stored as a small WebP with the hidden data removed, and it is
  // pending: the public page does not show it yet.
  const reportId = page.url().match(/reports\/([0-9a-f-]{36})/)![1];
  const admin = adminClient();
  const { data: rows } = await admin.from("report_images").select("*").eq("report_id", reportId);
  expect(rows).toHaveLength(1);
  expect(rows![0].review_state).toBe("pending");
  const { data: file } = await admin.storage.from("report-photos").download(rows![0].storage_path);
  const stored = await sharp(Buffer.from(await file!.arrayBuffer())).metadata();
  expect(stored.format).toBe("webp");
  expect(stored.exif).toBeUndefined();
  expect(Math.max(stored.width!, stored.height!)).toBeLessThanOrEqual(1600);
  await expect(page.getByRole("img", { name: /Photo 1 of 1/ })).toHaveCount(0);

  // Photo files cannot be fetched with the public key.
  const publicUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/report-photos/${rows![0].storage_path}`;
  expect((await page.request.get(publicUrl)).ok()).toBe(false);

  // Once a moderator approves it (done here directly), it appears.
  await admin.from("report_images").update({ review_state: "approved" }).eq("id", rows![0].id);
  await page.goto(`/reports/${reportId}`);
  await expect(page.getByRole("img", { name: /Photo 1 of 1/ })).toBeVisible();
});
