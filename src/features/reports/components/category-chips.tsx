import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ReportFilters } from "../filters";
import type { Category } from "../types";
import { categoryStyle } from "./category-icon";

function hrefFor(filters: ReportFilters, category: string) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (category) params.set("category", category);
  const query = params.toString();
  return query ? `/reports?${query}` : "/reports";
}

/** Plain links, so filtering works without JavaScript and is shareable. */
export function CategoryChips({
  filters,
  categories,
}: {
  filters: ReportFilters;
  categories: Category[];
}) {
  const chipClass =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition-colors";

  return (
    <nav aria-label="Filter by category" className="-mx-1 overflow-x-auto px-1 pb-1">
      <ul className="flex gap-2">
        <li>
          <Link
            href={hrefFor(filters, "")}
            aria-current={filters.category === "" ? "true" : undefined}
            className={cn(
              chipClass,
              filters.category === ""
                ? "border-ink bg-ink text-ink-foreground"
                : "bg-card hover:bg-secondary",
            )}
          >
            All
          </Link>
        </li>
        {categories.map((category) => {
          const { icon: Icon } = categoryStyle(category.slug);
          const active = filters.category === category.slug;
          return (
            <li key={category.slug}>
              <Link
                href={hrefFor(filters, category.slug)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  chipClass,
                  active
                    ? "border-ink bg-ink text-ink-foreground"
                    : "bg-card hover:bg-secondary",
                )}
              >
                <Icon aria-hidden className="size-4" />
                {category.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
