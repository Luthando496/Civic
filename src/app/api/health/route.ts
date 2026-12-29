import { databaseIsReachable } from "@/features/health/queries";

/**
 * For an uptime monitor: 200 when the site can reach its database, 503 when it
 * cannot. It returns no details, so it tells an attacker nothing.
 */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  if (await databaseIsReachable()) return Response.json({ status: "ok" }, { headers });
  return Response.json({ status: "unavailable" }, { status: 503, headers });
}
