import {
  Droplet,
  Ellipsis,
  Landmark,
  Lightbulb,
  Trash2,
  TrafficCone,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// One place that defines how each category looks, used by cards, filters and
// (later) map markers. Unknown slugs fall back to "other".
const CATEGORY_STYLES: Record<string, { icon: LucideIcon; tile: string }> = {
  "water-sanitation": { icon: Droplet, tile: "bg-sky-100 text-sky-700" },
  electricity: { icon: Zap, tile: "bg-amber-100 text-amber-700" },
  "roads-potholes": { icon: TrafficCone, tile: "bg-stone-200 text-stone-700" },
  "waste-management": { icon: Trash2, tile: "bg-emerald-100 text-emerald-700" },
  streetlights: { icon: Lightbulb, tile: "bg-violet-100 text-violet-700" },
  "public-infrastructure": { icon: Landmark, tile: "bg-rose-100 text-rose-700" },
  other: { icon: Ellipsis, tile: "bg-slate-200 text-slate-700" },
};

export function categoryStyle(slug: string) {
  return CATEGORY_STYLES[slug] ?? CATEGORY_STYLES.other;
}

/** A coloured tile with the category's icon. Decorative: the name is shown beside it. */
export function CategoryIcon({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  const { icon: Icon, tile } = categoryStyle(slug);
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-2xl", tile, className)}
    >
      <Icon className="size-1/2" />
    </span>
  );
}
