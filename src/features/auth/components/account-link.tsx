import Link from "next/link";
import { getStaffRole } from "@/features/staff/session";
import { LOGIN_LINK } from "@/lib/site";
import { getViewer } from "../session";

const linkClass = "text-sm font-medium text-muted-foreground hover:text-foreground";

/** The header links: "Log in" for visitors, "Account" once signed in, plus "Moderation" for staff. */
export async function AccountLink() {
  const viewer = await getViewer();
  const role = viewer ? await getStaffRole() : null;
  return (
    <span className="flex items-center gap-4">
      {role && (
        <Link href="/staff" className={linkClass}>
          Moderation
        </Link>
      )}
      <Link href={viewer ? "/account" : LOGIN_LINK.href} className={linkClass}>
        {viewer ? "Account" : LOGIN_LINK.label}
      </Link>
    </span>
  );
}
