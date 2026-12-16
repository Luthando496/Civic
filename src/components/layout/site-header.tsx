import Link from "next/link";
import { Activity, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CTA_LINK, LOGIN_LINK, SITE } from "@/lib/site";
import { MainNav } from "./main-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
      <p className="bg-ink px-4 py-1.5 text-center text-xs text-ink-foreground">
        {SITE.tagline}
      </p>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-ink text-cta">
            <Activity aria-hidden className="size-5" strokeWidth={2.5} />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight">
            {SITE.name}
          </span>
        </Link>

        <div className="order-3 w-full md:order-none md:w-auto md:flex-1">
          <MainNav />
        </div>

        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <Link
            href={LOGIN_LINK.href}
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            {LOGIN_LINK.label}
          </Link>
          <Button asChild variant="cta" className="h-10 gap-1.5 rounded-xl px-4">
            <Link href={CTA_LINK.href}>
              <Plus aria-hidden strokeWidth={3} />
              {CTA_LINK.label}
            </Link>
          </Button>
        </div>
      </div>
      <div aria-hidden className="flex h-1">
        <span className="flex-[3] bg-primary" />
        <span className="flex-1 bg-cta" />
        <span className="flex-1 bg-emerald-600" />
      </div>
    </header>
  );
}
