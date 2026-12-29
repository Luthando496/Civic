import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_PHOTOS } from "./limits";
import { PhotoRejected, processPhoto } from "./process";

export const PHOTO_BUCKET = "report-photos";

export type SaveResult = { saved: number; failed: number };

/**
 * Stores photos for a report that the caller has JUST created for the signed-in
 * user. The caller must not pass a report id that came from a form.
 *
 * Each photo is re-encoded (see process.ts), uploaded to the private bucket and
 * recorded as "pending": it stays invisible to the public until a moderator
 * approves it. A photo that fails is skipped, not fatal: the report is kept.
 */
export async function savePhotos(reportId: string, files: File[]): Promise<SaveResult> {
  const admin = createAdminClient();
  let saved = 0;
  let failed = 0;

  for (const file of files.slice(0, MAX_PHOTOS)) {
    const base = `${reportId}/${crypto.randomUUID()}`;
    const fullPath = `${base}.webp`;
    const thumbPath = `${base}-thumb.webp`;

    try {
      const photo = await processPhoto(Buffer.from(await file.arrayBuffer()));
      const options = { contentType: "image/webp", upsert: false } as const;

      const full = await admin.storage.from(PHOTO_BUCKET).upload(fullPath, photo.full, options);
      if (full.error) throw full.error;
      const thumb = await admin.storage.from(PHOTO_BUCKET).upload(thumbPath, photo.thumbnail, options);
      if (thumb.error) throw thumb.error;

      const { error } = await admin.from("report_images").insert({
        report_id: reportId,
        storage_path: fullPath,
        thumbnail_path: thumbPath,
        width: photo.width,
        height: photo.height,
        position: saved,
      });
      if (error) throw error;
      saved += 1;
    } catch (error) {
      failed += 1;
      // Do not leave orphaned files behind.
      await admin.storage.from(PHOTO_BUCKET).remove([fullPath, thumbPath]);
      if (!(error instanceof PhotoRejected)) console.error("Photo upload failed:", error);
    }
  }

  return { saved, failed };
}
