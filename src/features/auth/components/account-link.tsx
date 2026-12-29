import Link from "next/link";
import { LOGIN_LINK } from "@/lib/site";
import { getViewer } from "../session";

/** The header link: "Log in" for visitors, "Account" once signed in. */
export async function AccountLink() {
  const viewer = await getViewer();
  return (
    <Link
      href={viewer ? "/account" : LOGIN_LINK.href}
      className="text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      {viewer ? "Account" : LOGIN_LINK.label}
    </Link>
  );
}
