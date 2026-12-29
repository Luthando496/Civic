import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/features/staff/components/action-button";
import { reviewPhoto } from "@/features/staff/actions";
import { getPendingPhotos } from "@/features/staff/queries";
import { requireStaff } from "@/features/staff/session";
import { formatDateTime } from "@/lib/format-date";

export const metadata: Metadata = { title: "Review photos" };

export default async function StaffPhotosPage() {
  await requireStaff("/staff/photos");
  const { photos, total } = await getPendingPhotos();

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="text-4xl font-extrabold">Photos to review</h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Approved photos become public. Reject any photo that shows faces, number plates, private property,
          or anything unrelated to the problem. {total > photos.length && `Showing the oldest ${photos.length} of ${total}.`}
        </p>
      </header>

      {photos.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No photos are waiting.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.id} className="grid gap-3 rounded-3xl border bg-card p-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed link to a private photo */}
              <img src={photo.url} alt={`Photo submitted with report ${photo.reportCode}`} className="aspect-4/3 w-full rounded-2xl border object-cover" />
              <div className="text-sm">
                <Link href={`/staff/reports/${photo.reportId}`} className="font-semibold underline underline-offset-4">
                  {photo.reportCode}: {photo.reportTitle}
                </Link>
                <p className="text-xs text-muted-foreground">Uploaded {formatDateTime(photo.createdAt)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ActionButton action={reviewPhoto} fields={{ imageId: photo.id, state: "approved" }} label="Approve" pendingLabel="Approving…" variant="default" />
                <ActionButton action={reviewPhoto} fields={{ imageId: photo.id, state: "rejected" }} label="Reject" pendingLabel="Rejecting…" variant="destructive" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
