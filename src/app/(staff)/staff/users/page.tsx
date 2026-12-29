import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/features/staff/components/action-button";
import { RoleForm } from "@/features/staff/components/role-form";
import { setUserSuspended } from "@/features/staff/actions";
import { listUsers } from "@/features/staff/queries";
import { requireStaff } from "@/features/staff/session";
import { formatDate } from "@/lib/format-date";

export const metadata: Metadata = { title: "Users" };
const pager = "grid size-10 place-items-center rounded-xl border bg-card hover:bg-secondary";

export default async function StaffUsersPage({ searchParams }: PageProps<"/staff/users">) {
  const me = await requireStaff("/staff/users", { admin: true });
  const params = await searchParams;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q)?.trim().slice(0, 100) ?? "";
  const pageNumber = Number(Array.isArray(params.page) ? params.page[0] : params.page);
  const result = await listUsers({ q, page: Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1 });

  const href = (page: number) => `/staff/users?${new URLSearchParams({ page: String(page), ...(q ? { q } : {}) })}`;

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="text-4xl font-extrabold">Users</h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Give or remove moderator and administrator roles, and suspend accounts that abuse the platform.
          You cannot change your own role or suspend yourself. Every change is written to the audit log.
        </p>
      </header>

      <form action="/staff/users" className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-semibold">
          Search by display name
          <input type="search" name="q" maxLength={100} defaultValue={q} className="h-11 rounded-xl border bg-card px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <Button type="submit" className="h-11 rounded-xl px-5">Search</Button>
        <Link href="/staff/users" className="pb-3 text-sm font-medium underline underline-offset-4">Clear</Link>
      </form>

      {result.items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No users found.</p>
      ) : (
        <ul className="grid gap-2">
          {result.items.map((user) => (
            <li key={user.id} className="grid gap-3 rounded-2xl border bg-card p-4 lg:grid-cols-[1fr_auto_auto] lg:items-center">
              <div className="text-sm">
                <p className="font-semibold">
                  {user.displayName}
                  {user.id === me.id && " (you)"}
                  {user.suspended && <span className="ml-2 rounded-full bg-destructive/10 px-2 py-0.5 text-xs text-destructive">Suspended</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {user.suburb ?? "No suburb"} · joined {formatDate(user.joinedAt)}
                </p>
              </div>
              {user.id === me.id ? (
                <p className="text-sm text-muted-foreground">Your own account cannot be changed here.</p>
              ) : (
                <>
                  <RoleForm userId={user.id} role={user.role} name={user.displayName} />
                  <ActionButton
                    action={setUserSuspended}
                    fields={{ userId: user.id, suspended: user.suspended ? "false" : "true" }}
                    label={user.suspended ? "Restore account" : "Suspend account"}
                    pendingLabel="Saving…"
                    variant={user.suspended ? "outline" : "destructive"}
                  />
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {result.pageCount > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Page {result.page} of {result.pageCount}</span>
          <div className="flex gap-2">
            {result.page > 1 && <Link href={href(result.page - 1)} className={pager} aria-label="Previous page"><ChevronLeft aria-hidden className="size-5" /></Link>}
            {result.page < result.pageCount && <Link href={href(result.page + 1)} className={pager} aria-label="Next page"><ChevronRight aria-hidden className="size-5" /></Link>}
          </div>
        </nav>
      )}
    </div>
  );
}
