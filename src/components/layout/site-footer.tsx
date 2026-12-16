import Link from "next/link";
import { Info } from "lucide-react";
import { FOOTER_LINKS, SITE } from "@/lib/site";

/** The disclaimer is on every page by design: CivicPulse is independent. */
export function SiteFooter() {
  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-sm md:flex-row md:items-center md:justify-between">
        <p className="flex max-w-3xl items-start gap-2 text-ink-foreground/85">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-cta" />
          {SITE.disclaimer}
        </p>
        <ul className="flex shrink-0 gap-5">
          {FOOTER_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="underline-offset-4 hover:underline">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
