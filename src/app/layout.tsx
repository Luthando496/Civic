import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { TestDataBanner } from "@/components/layout/test-data-banner";
import { AccountLink } from "@/features/auth/components/account-link";
import { SITE } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";
import { cn } from "@/lib/utils";
import "./globals.css";

const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
  openGraph: { siteName: SITE.name, locale: "en_ZA", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions add attributes to <html> before React loads. This
    // silences that warning for this element only, not for anything inside it.
    <html
      lang="en-ZA"
      className={cn("font-sans", body.variable, display.variable)}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:bg-card focus:p-3"
        >
          Skip to content
        </a>
        <TestDataBanner />
        <SiteHeader account={<AccountLink />} />
        <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
