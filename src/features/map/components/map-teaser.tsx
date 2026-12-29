import { Map } from "lucide-react";
import Link from "next/link";

/**
 * A decorative card that links to the real map, keeping the list's filters.
 * The drawing is only a picture: no pins, because it is not the map itself.
 */
export function MapTeaser({ href }: { href: string }) {
  return (
    <div className="relative grid h-full min-h-80 place-items-center overflow-hidden rounded-3xl border bg-[oklch(0.94_0.025_150)]">
      {/* Decorative street grid. */}
      <svg
        aria-hidden
        className="absolute inset-0 size-full text-white"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 400 300"
      >
        <rect x="250" y="20" width="110" height="90" rx="14" fill="oklch(0.88 0.06 150)" />
        <path d="M0 230 C90 205 160 255 260 235 S360 215 400 235 V300 H0Z" fill="oklch(0.86 0.05 225)" />
        <g stroke="currentColor" strokeWidth="9" strokeLinecap="round" fill="none">
          <path d="M-10 90 H410" />
          <path d="M-10 170 H410" />
          <path d="M80 -10 V310" />
          <path d="M210 -10 V310" />
          <path d="M330 -10 V310" />
          <path d="M-10 40 L210 170" strokeWidth="5" />
        </g>
        <path d="M-10 130 H410" stroke="oklch(0.85 0.1 80)" strokeWidth="9" fill="none" />
      </svg>

      <div className="relative mx-4 max-w-xs rounded-2xl bg-card p-5 text-center shadow-lg">
        <span className="mx-auto mb-3 grid size-11 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <Map aria-hidden className="size-5" />
        </span>
        <h2 className="text-lg font-bold">See these on the map</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Zoom in, spot clusters and open any report from its pin.
        </p>
        <Link
          href={href}
          className="mt-3 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          Open the map
        </Link>
      </div>
    </div>
  );
}
