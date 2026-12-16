"use client"; // Uses the clipboard and the current address, which only the browser has.

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";

export function ShareCard() {
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the visible link can still be copied by hand.
    }
  }

  return (
    <section className="grid gap-3 rounded-3xl border bg-card p-5">
      <h2 className="text-base font-bold">Share this report</h2>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-xl bg-muted px-3 py-2.5 text-xs text-muted-foreground">
          {pathname}
        </code>
        <Button onClick={copy} size="icon-lg" className="rounded-xl bg-ink text-ink-foreground hover:bg-ink/85">
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          <span className="sr-only">{copied ? "Link copied" : "Copy link"}</span>
        </Button>
      </div>
      <p className="sr-only" role="status">
        {copied ? "Link copied" : ""}
      </p>
    </section>
  );
}
