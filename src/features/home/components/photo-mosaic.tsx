import Image from "next/image";
import Link from "next/link";
import { CategoryIcon } from "@/features/reports/components/category-icon";
import { cn } from "@/lib/utils";
import { HOME_PHOTOS } from "../photos";

/**
 * Uneven photo grid on the home page. Each tile opens the report list for its
 * category. Tile sizes live with the photo data, in `../photos.ts`.
 */
export function PhotoMosaic() {
  return (
    <ul className="grid auto-rows-[8.5rem] grid-cols-6 gap-2 sm:auto-rows-[10rem] sm:gap-3">
      {HOME_PHOTOS.map((photo, index) => (
        <li key={photo.src} className={cn("min-w-0", photo.tile)}>
          <Link
            href={`/reports?category=${photo.category}`}
            className="group relative block size-full overflow-hidden rounded-xl bg-muted"
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              preload={index === 0}
              sizes="(min-width: 1024px) 33vw, 66vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
            />
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-ink/90 to-transparent p-2 pt-8 text-sm font-semibold text-ink-foreground">
              <CategoryIcon slug={photo.category} className="size-7 rounded-lg" />
              <span className="truncate">{photo.label}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Attribution required by the photo licences. */
export function PhotoCredits() {
  return (
    <p className="text-xs text-muted-foreground">
      Illustrative photos, not submitted reports. Resized and cropped. Credits:{" "}
      {HOME_PHOTOS.map((photo, index) => (
        <span key={photo.src}>
          {index > 0 && "; "}
          <a href={photo.sourceUrl} className="underline underline-offset-2">
            {photo.author}
          </a>{" "}
          (
          <a href={photo.licenseUrl} className="underline underline-offset-2">
            {photo.license}
          </a>
          )
        </span>
      ))}
      .
    </p>
  );
}
