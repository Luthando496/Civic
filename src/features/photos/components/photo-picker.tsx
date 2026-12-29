"use client";

/**
 * Lets the person add up to three photos. Chosen photos are shrunk in the
 * browser, shown as small previews, and attached to the form through a hidden
 * file input so they travel with the other fields.
 */
import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { compressPhoto } from "../compress";
import { MAX_PHOTOS } from "../limits";

type Chosen = { key: string; file: File; preview: string };

export function PhotoPicker() {
  const picker = useRef<HTMLInputElement>(null);
  const attached = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Mirror the chosen photos into the hidden input that the form submits. The
  // browser empties file inputs after a submit, so this also restores them if
  // the server sent the form back with an error.
  useEffect(() => {
    if (!attached.current) return;
    const transfer = new DataTransfer();
    chosen.forEach((item) => transfer.items.add(item.file));
    attached.current.files = transfer.files;
  });

  // Free the preview images when they are removed or the form closes.
  useEffect(() => {
    return () => chosen.forEach((item) => URL.revokeObjectURL(item.preview));
    // Only on unmount; removed items are revoked in `remove`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function add(files: FileList | null) {
    if (!files || files.length === 0) return;
    setNotice(null);
    setBusy(true);
    const room = MAX_PHOTOS - chosen.length;
    const next: Chosen[] = [];
    let skipped = 0;

    for (const file of Array.from(files).slice(0, room)) {
      try {
        const small = await compressPhoto(file);
        next.push({ key: crypto.randomUUID(), file: small, preview: URL.createObjectURL(small) });
      } catch {
        skipped += 1;
      }
    }

    if (files.length > room) setNotice(`You can add up to ${MAX_PHOTOS} photos.`);
    if (skipped > 0) {
      setNotice("A photo could not be read. Please use a JPEG, PNG or WebP picture.");
    }
    setChosen((current) => [...current, ...next]);
    setBusy(false);
    if (picker.current) picker.current.value = "";
  }

  function remove(key: string) {
    setChosen((current) => {
      current.filter((item) => item.key === key).forEach((item) => URL.revokeObjectURL(item.preview));
      return current.filter((item) => item.key !== key);
    });
    setNotice(null);
  }

  return (
    <div className="grid gap-2">
      <span id="photos-label" className="text-sm font-semibold">
        Photos (optional)
      </span>
      <p id="photos-help" className="text-xs text-muted-foreground">
        Up to {MAX_PHOTOS} photos of the problem. A moderator checks each photo before it is shown
        publicly, so it may appear a little after your report. Please do not photograph people&apos;s
        faces or number plates. Location details are removed from your photos.
      </p>

      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {chosen.map((item, index) => (
            <li key={item.key} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of a file the person just chose */}
              <img
                src={item.preview}
                alt={`Chosen photo ${index + 1}`}
                className="size-24 rounded-xl border object-cover"
              />
              <button
                type="button"
                onClick={() => remove(item.key)}
                aria-label={`Remove photo ${index + 1}`}
                className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border bg-card shadow-sm hover:bg-muted"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div>
        <Button
          type="button"
          variant="outline"
          disabled={busy || chosen.length >= MAX_PHOTOS}
          onClick={() => picker.current?.click()}
          className="h-10 gap-2 rounded-xl"
          aria-describedby="photos-help"
        >
          <ImagePlus aria-hidden className="size-4" />
          {busy ? "Preparing…" : chosen.length > 0 ? "Add another photo" : "Add photos"}
        </Button>
      </div>

      {notice && (
        <p role="status" className="text-sm text-destructive">
          {notice}
        </p>
      )}

      {/* The visible picker has no name, so the original big files are never sent. */}
      <input
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-labelledby="photos-label"
        data-testid="photo-picker"
        onChange={(event) => void add(event.target.files)}
      />
      <input ref={attached} type="file" name="photos" multiple className="hidden" tabIndex={-1} aria-hidden />
    </div>
  );
}
