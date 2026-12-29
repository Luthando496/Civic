import "server-only";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { PHOTO_BUCKET } from "./upload";

export type ReportPhoto = {
  id: string;
  url: string;
  thumbnailUrl: string;
  width: number | null;
  height: number | null;
};

/** Links last an hour, then stop working. They are made fresh on every page view. */
const LINK_LIFETIME_SECONDS = 60 * 60;

/**
 * The approved photos of a public report. The list comes from the
 * `public_report_images` view, which only contains approved photos of reports
 * that are public, so a pending or rejected photo can never be linked here.
 */
export async function getApprovedPhotos(reportId: string): Promise<ReportPhoto[]> {
  await connection();
  const { data, error } = await createPublicClient()
    .from("public_report_images")
    .select("id, storage_path, thumbnail_path, width, height")
    .eq("report_id", reportId)
    .order("position");
  if (error) throw new Error(`Could not load photos: ${error.message}`);
  const rows = (data ?? []).filter((row) => row.id && row.storage_path);
  if (rows.length === 0) return [];

  const paths = rows.flatMap((row) => [row.storage_path!, row.thumbnail_path ?? row.storage_path!]);
  const { data: signed, error: signError } = await createAdminClient()
    .storage.from(PHOTO_BUCKET)
    .createSignedUrls(paths, LINK_LIFETIME_SECONDS);
  if (signError || !signed) throw new Error("Could not link photos.");

  const urlFor = (path: string) => signed.find((entry) => entry.path === path)?.signedUrl ?? "";
  return rows
    .map((row) => ({
      id: row.id!,
      url: urlFor(row.storage_path!),
      thumbnailUrl: urlFor(row.thumbnail_path ?? row.storage_path!),
      width: row.width,
      height: row.height,
    }))
    .filter((photo) => photo.url !== "");
}
