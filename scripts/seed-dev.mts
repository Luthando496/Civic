// Fills a DEVELOPMENT Supabase project with demo accounts and demo reports.
//
//   npm run db:seed -- --confirm-dev           create demo data
//   npm run db:seed -- --confirm-dev --reset   delete demo data again
//
// Everything goes through the same database functions the app will use
// (create_report, change_report_status, confirmations), so seeding also tests
// the rules in the migrations. All text here is invented. The map coordinates
// are real places in Johannesburg, so treat them as test data only.
import {
  DEMO_EMAIL_DOMAIN,
  DEMO_USERS,
  adminClient,
  emailFor,
  fail,
  requireDevConfirmation,
  requireEnv,
  signedInClient,
  type DemoKey,
} from "./dev-shared.mts";

requireDevConfirmation();
const password = requireEnv("DEV_SEED_PASSWORD");
if (password.length < 12) fail("DEV_SEED_PASSWORD must be at least 12 characters.");

const admin = adminClient();

async function listDemoUsers() {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (error) fail(`Could not list users: ${error.message}`);
  return data.users.filter((user) => user.email?.endsWith(`@${DEMO_EMAIL_DOMAIN}`));
}

// ---------------------------------------------------------------------------
if (process.argv.includes("--reset")) {
  const users = await listDemoUsers();
  const ids = users.map((user) => user.id);
  if (ids.length) {
    // Reports are kept when an account is deleted (reporter becomes null), so
    // remove the demo accounts' reports first.
    const { error } = await admin.from("reports").delete().in("reporter_id", ids);
    if (error) fail(`Could not delete demo reports: ${error.message}`);
  }
  for (const user of users) {
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) fail(`Could not delete ${user.email}: ${error.message}`);
  }
  console.log(`Deleted ${users.length} demo accounts and their reports.`);
  process.exit(0);
}

// ---------------------------------------------------------------------------
const { count, error: countError } = await admin
  .from("reports")
  .select("id", { count: "exact", head: true });
if (countError) fail(`Cannot read reports (did you run the migrations?): ${countError.message}`);
if (count) fail(`The reports table already has ${count} rows. Run with --reset first, or skip seeding.`);

// 1. Accounts ---------------------------------------------------------------
const ids = {} as Record<DemoKey, string>;
const existing = await listDemoUsers();
for (const demo of DEMO_USERS) {
  const email = emailFor(demo.key);
  const found = existing.find((user) => user.email === email);
  if (found) {
    ids[demo.key] = found.id;
    continue;
  }
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: demo.name },
  });
  if (error) fail(`Could not create ${email}: ${error.message}`);
  ids[demo.key] = data.user.id;
}
console.log(`Accounts ready: ${DEMO_USERS.length}`);

// 2. Roles. The first staff accounts cannot use set_user_role() (it needs an
//    existing admin), so the secret key writes them directly.
for (const demo of DEMO_USERS) {
  if (!demo.role) continue;
  const { error } = await admin
    .from("user_roles")
    .upsert({ user_id: ids[demo.key], role: demo.role });
  if (error) fail(`Could not set role for ${demo.key}: ${error.message}`);
}

// 3. Reports, created by residents through create_report() ------------------
type SeedReport = {
  by: DemoKey;
  category: string;
  title: string;
  description: string;
  suburb: string | null;
  lat: number;
  lng: number;
};

const SEED: SeedReport[] = [
  { by: "res1", category: "water-sanitation", title: "Water leaking from a pipe at the corner", suburb: "Example Park", lat: -26.2041, lng: 28.0473, description: "Water has been running into the road since the morning. A few homes nearby report low pressure and the tar is starting to break up." },
  { by: "res2", category: "roads-potholes", title: "Deep pothole in the left lane", suburb: "Sample Heights", lat: -26.1952, lng: 28.0341, description: "A deep pothole near the entrance has already damaged a few tyres. Drivers swerve into the next lane to avoid it." },
  { by: "res3", category: "streetlights", title: "Three streetlights out along one block", suburb: "Example Park", lat: -26.2103, lng: 28.0562, description: "The whole block has been dark for about a week, which makes the walk home unsafe." },
  { by: "res4", category: "waste-management", title: "Illegal dumping next to the open field", suburb: "Demo Gardens", lat: -26.2234, lng: 28.0118, description: "Building rubble and household waste keep being dumped beside the field. It is growing every weekend." },
  { by: "res5", category: "electricity", title: "Power outage affecting several homes", suburb: "Sample Heights", lat: -26.1887, lng: 28.0689, description: "No electricity since Monday evening on this street. Neighbours say the box on the pole was sparking before it went off." },
  { by: "res1", category: "public-infrastructure", title: "Broken playground swing", suburb: null, lat: -26.2176, lng: 28.0395, description: "One swing has a snapped chain and hangs at an angle. Children still try to use it." },
  { by: "res2", category: "water-sanitation", title: "Sewage overflow near the walkway", suburb: "Demo Gardens", lat: -26.2012, lng: 28.0227, description: "Sewage is bubbling out of a manhole onto the walkway. It smells strongly and children cross here to get to school." },
  { by: "res3", category: "other", title: "Fallen tree branch blocking the pavement", suburb: "Example Park", lat: -26.2149, lng: 28.0504, description: "A large branch came down in the wind and blocks the pavement, so people walk on the road." },
];

const clients = {} as Record<DemoKey, Awaited<ReturnType<typeof signedInClient>>>;
for (const demo of DEMO_USERS) clients[demo.key] = await signedInClient(demo.key);

const reportIds: string[] = [];
for (const report of SEED) {
  const { data, error } = await clients[report.by].rpc("create_report", {
    p_title: report.title,
    p_description: report.description,
    p_category_slug: report.category,
    p_lat: report.lat,
    p_lng: report.lng,
    p_suburb: report.suburb,
  });
  if (error) fail(`create_report failed for "${report.title}": ${error.message}`);
  reportIds.push(data as string);
}
console.log(`Reports created: ${reportIds.length}`);

// 4. Confirmations, by other residents. The default threshold is 3, so reports
//    with 3 or more confirmations are promoted to "community confirmed" by the
//    database itself.
const CONFIRMATIONS: Record<number, DemoKey[]> = {
  0: ["res2", "res3", "res4"],
  1: ["res1", "res3"],
  3: ["res1", "res2", "res3", "res5"],
  4: ["res1", "res2", "res3", "res4"],
  5: ["res2", "res3"],
  6: ["res1", "res3", "res4", "res5"],
  7: ["res1"],
};
for (const [index, who] of Object.entries(CONFIRMATIONS)) {
  for (const key of who) {
    const { error } = await clients[key]
      .from("report_confirmations")
      .insert({ report_id: reportIds[Number(index)], user_id: ids[key] });
    if (error) fail(`Confirmation failed (report ${index}, ${key}): ${error.message}`);
  }
}
console.log("Confirmations added");

// 5. Status changes by the moderator, following the allowed lifecycle ---------
const NOTE = "Recorded from community information. This is not an official statement.";
async function moderate(index: number, status: string, note?: string) {
  const { error } = await clients.mod.rpc("change_report_status", {
    p_report_id: reportIds[index],
    p_new_status: status,
    p_note: note ?? null,
  });
  if (error) fail(`Status change failed (report ${index} -> ${status}): ${error.message}`);
}
await moderate(1, "under_review");
await moderate(3, "acknowledged", NOTE);
await moderate(4, "acknowledged", NOTE);
await moderate(4, "in_progress", NOTE);
await moderate(5, "under_review");
await moderate(5, "acknowledged", NOTE);
await moderate(5, "resolved", "Closed after community reports that the problem was fixed.");
await moderate(6, "acknowledged", NOTE);
await moderate(6, "resolved", "Closed after community reports that the problem was fixed.");

// The author of report 6 reopens it, as a resident is allowed to.
const { error: reopenError } = await clients.res2.rpc("change_report_status", {
  p_report_id: reportIds[6],
  p_new_status: "reopened",
  p_note: "The problem has come back.",
});
if (reopenError) fail(`Reopen failed: ${reopenError.message}`);
console.log("Status changes applied");

console.log(`
Done. Demo accounts (all use DEV_SEED_PASSWORD):
  ${DEMO_USERS.map((user) => emailFor(user.key)).join("\n  ")}
`);
