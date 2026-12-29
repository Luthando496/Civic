import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { ReportFilters } from "@/features/reports/filters";
import type { MapPin } from "./pins";

/** The most pins drawn at once. Past this the map says so and points to the list. */
export const MAX_PINS = 1000;

/**
 * Public reports that have a position, newest first. Comes from the
 * `public_reports` view, so rejected and hidden reports and the reporter's
 * identity are never included.
 */
export async function getMapPins(filters: Pick<ReportFilters, "category" | "status">) {
  await connection();
  let query = createPublicClient()
    .from("public_reports")
    .select("id, code, title, category_name, status, suburb, latitude, longitude", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(MAX_PINS);
  if (filters.category) query = query.eq("category_slug", filters.category);
  if (filters.status) query = query.eq("status", filters.status);

  const { data, error, count } = await query;
  if (error) throw new Error(`Could not load the map: ${error.message}`);

  const pins: MapPin[] = (data ?? []).flatMap((row) =>
    row.id && row.code && row.title && row.status && row.latitude !== null && row.longitude !== null
      ? [
          {
            id: row.id,
            code: row.code,
            title: row.title,
            categoryName: row.category_name ?? "",
            status: row.status,
            suburb: row.suburb,
            lat: row.latitude,
            lng: row.longitude,
          },
        ]
      : [],
  );
  return { pins, total: count ?? pins.length };
}
