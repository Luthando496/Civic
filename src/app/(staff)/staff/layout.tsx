import type { Metadata } from "next";
import Link from "next/link";
import { getStaffRole } from "@/features/staff/session";

// Staff pages should never appear in search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

const linkClass = "rounded-full border bg-card px-4 py-1.5 text-sm font-medium hover:bg-secondary";

/**
 * The staff area's shared header. A layout does not re-run when you move
 * between its pages, so it only decorates: every page and action does its own
 * staff check.
 */
export default async function StaffLayout({ children }: LayoutProps<"/staff">) {
  const role = await getStaffRole();
  return (
    <div className="grid gap-6">
      <nav aria-label="Moderation" className="flex flex-wrap items-center gap-2">
        <span className="mr-2 rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-foreground">
          {role === "admin" ? "Administrator" : "Moderator"}
        </span>
        <Link href="/staff" className={linkClass}>Overview</Link>
        <Link href="/staff/reports" className={linkClass}>Reports</Link>
        <Link href="/staff/photos" className={linkClass}>Photos</Link>
        <Link href="/staff/flags" className={linkClass}>Flags</Link>
        <Link href="/staff/analytics" className={linkClass}>Analytics</Link>
        {role === "admin" && (
          <>
            <Link href="/staff/users" className={linkClass}>Users</Link>
            <Link href="/staff/audit" className={linkClass}>Audit log</Link>
          </>
        )}
      </nav>
      {children}
    </div>
  );
}
