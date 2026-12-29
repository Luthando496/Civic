// Checks that the database refuses what it should refuse. Run after seeding:
//   npm run db:verify -- --confirm-dev
// Each line tries something forbidden and expects it to FAIL. This is a smoke
// test, not a replacement for the automated tests added later in Phase 3.
import {
  anonClient,
  fail,
  requireDevConfirmation,
  requireEnv,
  signedInClient,
} from "./dev-shared.mts";

requireDevConfirmation();
requireEnv("DEV_SEED_PASSWORD");

let problems = 0;
function check(name: string, passed: boolean, detail = "") {
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!passed) problems++;
}

const visitor = anonClient();
const resident = await signedInClient("res1");
const other = await signedInClient("res2");
const moderator = await signedInClient("mod");

// What a visitor may see -----------------------------------------------------
const publicList = await visitor.from("public_reports").select("*");
check("visitor can read the public report list", !publicList.error && (publicList.data?.length ?? 0) > 0,
  `${publicList.data?.length ?? 0} reports`);
const leakedColumns = Object.keys(publicList.data?.[0] ?? {}).filter((c) => /reporter|email|user/i.test(c));
check("public list exposes no reporter columns", leakedColumns.length === 0, leakedColumns.join(", "));

const rawReports = await visitor.from("reports").select("id");
check("visitor cannot read the private reports table", !!rawReports.error || (rawReports.data?.length ?? 0) === 0);
const rawProfiles = await visitor.from("profiles").select("id");
check("visitor cannot read profiles", !!rawProfiles.error || (rawProfiles.data?.length ?? 0) === 0);
const visitorCreate = await visitor.rpc("create_report", { p_title: "Nope nope", p_description: "x".repeat(30), p_category_slug: "other", p_lat: -26.2, p_lng: 28, p_suburb: null });
check("visitor cannot create a report", !!visitorCreate.error);

// What a resident may NOT do ---------------------------------------------------
const insertReport = await resident.from("reports").insert({ title: "Direct insert", description: "x".repeat(30), category_id: 1, location: "POINT(28 -26)" });
check("resident cannot insert into reports directly", !!insertReport.error);

const own = await resident.from("reports").select("id, status").limit(1).single();
const ownId = own.data?.id as string;
const directUpdate = await resident.from("reports").update({ status: "resolved" }).eq("id", ownId).select();
check("resident cannot update a report's status directly", !!directUpdate.error || (directUpdate.data?.length ?? 0) === 0);

const selfPromote = await resident.rpc("set_user_role", { p_user_id: (await resident.auth.getUser()).data.user?.id, p_role: "admin" });
check("resident cannot make themselves admin (function)", !!selfPromote.error, selfPromote.error?.message);
const selfPromoteDirect = await resident.from("user_roles").insert({ user_id: (await resident.auth.getUser()).data.user?.id, role: "admin" });
check("resident cannot make themselves admin (direct insert)", !!selfPromoteDirect.error);

const selfSuspend = await resident.from("profiles").update({ is_suspended: false }).eq("id", (await resident.auth.getUser()).data.user?.id);
check("resident cannot edit protected profile columns", !!selfSuspend.error, selfSuspend.error?.message);

const othersReport = await other.from("reports").select("id").limit(1).single();
const hijack = await resident.rpc("change_report_status", { p_report_id: othersReport.data?.id, p_new_status: "resolved", p_note: null });
check("resident cannot change status of someone else's report", !!hijack.error, hijack.error?.message);

const ownStatus = await resident.rpc("change_report_status", { p_report_id: ownId, p_new_status: "acknowledged", p_note: "I say so" });
check("resident cannot acknowledge their own report", !!ownStatus.error, ownStatus.error?.message);

const selfConfirm = await resident.from("report_confirmations").insert({ report_id: ownId, user_id: (await resident.auth.getUser()).data.user?.id });
check("resident cannot confirm their own report", !!selfConfirm.error, selfConfirm.error?.message);

const forged = await resident.from("report_confirmations").insert({ report_id: othersReport.data?.id, user_id: (await other.auth.getUser()).data.user?.id });
check("resident cannot confirm as someone else", !!forged.error);

const duplicate = await other.from("report_confirmations").insert({ report_id: ownId, user_id: (await other.auth.getUser()).data.user?.id });
const duplicateAgain = await other.from("report_confirmations").insert({ report_id: ownId, user_id: (await other.auth.getUser()).data.user?.id });
check("a second confirmation by the same person is rejected", !!duplicateAgain.error || !!duplicate.error, duplicateAgain.error?.message);

const staffPeek = await resident.from("report_flags").select("id");
check("resident cannot read moderation flags", !!staffPeek.error || (staffPeek.data?.length ?? 0) === 0);
const settingsPeek = await resident.from("app_settings").select("*");
check("resident cannot read admin settings", !!settingsPeek.error || (settingsPeek.data?.length ?? 0) === 0);

// What staff MAY do ------------------------------------------------------------
const allForMod = await moderator.from("reports").select("id");
check("moderator can read all reports", !allForMod.error && (allForMod.data?.length ?? 0) >= (publicList.data?.length ?? 0));
const modPromote = await moderator.rpc("set_user_role", { p_user_id: (await resident.auth.getUser()).data.user?.id, p_role: "moderator" });
check("moderator cannot assign roles", !!modPromote.error, modPromote.error?.message);

// Staff functions (Phase 8 and 9): refused to everyone but the right role ------
const residentId = (await resident.auth.getUser()).data.user?.id;
for (const [label, client] of [["visitor", visitor], ["resident", resident]] as const) {
  const overview = await client.rpc("staff_overview");
  check(`${label} cannot read the staff overview`, !!overview.error, overview.error?.message);
  const analytics = await client.rpc("staff_analytics");
  check(`${label} cannot read the staff analytics`, !!analytics.error, analytics.error?.message);
}
const photoReview = await resident.rpc("review_photo", { p_image_id: crypto.randomUUID(), p_state: "approved" });
check("resident cannot approve photos", !!photoReview.error, photoReview.error?.message);
const hide = await resident.rpc("set_report_hidden", { p_report_id: ownId, p_hidden: true, p_reason: "not allowed" });
check("resident cannot hide reports", !!hide.error, hide.error?.message);
const suspendByMod = await moderator.rpc("set_user_suspended", { p_user_id: residentId, p_suspended: true });
check("moderator cannot suspend accounts", !!suspendByMod.error, suspendByMod.error?.message);
const auditPeek = await moderator.from("audit_log").select("id");
check("moderator cannot read the audit log", !!auditPeek.error || (auditPeek.data?.length ?? 0) === 0);
const modAnalytics = await moderator.rpc("staff_analytics");
check("moderator can read the staff analytics", !modAnalytics.error && typeof modAnalytics.data?.total === "number", modAnalytics.error?.message);
const visitorCategories = await visitor.from("categories").select("id, is_active");
check("visitor sees only active categories", !visitorCategories.error && (visitorCategories.data ?? []).every((c) => c.is_active));

console.log(problems === 0 ? "\nAll checks passed." : `\n${problems} check(s) FAILED.`);
if (problems > 0) fail("Security checks failed. Do not continue until this is understood.");
