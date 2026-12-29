"use client";

import { useActionState } from "react";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { EMPTY_STATE } from "@/features/auth/form-state";
import { setUserRole } from "../actions";
import type { StaffRole } from "../session";

export function RoleForm({ userId, role, name }: { userId: string; role: StaffRole | null; name: string }) {
  const [state, action, pending] = useActionState(setUserRole, EMPTY_STATE);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <label className="flex items-center gap-2 text-sm">
        <span className="sr-only">Role for {name}</span>
        {/* Keyed by the saved role so the list always shows what the database holds. */}
        <select
          key={role ?? "none"}
          name="role"
          defaultValue={role ?? "none"}
          className="h-9 rounded-xl border bg-card px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="none">Resident</option>
          <option value="moderator">Moderator</option>
          <option value="admin">Administrator</option>
        </select>
      </label>
      <Button type="submit" variant="outline" disabled={pending} className="h-9 rounded-xl px-3">
        {pending ? "Saving…" : "Set role"}
      </Button>
      <FormNotice error={state.error} message={state.message} />
    </form>
  );
}
