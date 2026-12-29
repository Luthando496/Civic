"use client";

import { useActionState } from "react";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { EMPTY_STATE } from "@/features/auth/form-state";
import { flagReport } from "../actions";

/** Folded away until needed, so it does not compete with the main actions. */
export function FlagForm({ reportId }: { reportId: string }) {
  const [state, action, pending] = useActionState(flagReport, EMPTY_STATE);

  return (
    <details className="rounded-3xl border bg-card p-5 text-sm">
      <summary className="cursor-pointer font-semibold">Report a problem with this report</summary>
      <form action={action} className="mt-3 grid gap-2">
        <input type="hidden" name="reportId" value={reportId} />
        <label htmlFor="flag-reason" className="font-semibold">
          What is wrong with it?
        </label>
        <textarea
          id="flag-reason"
          name="reason"
          rows={3}
          maxLength={500}
          required
          minLength={5}
          defaultValue={state.values?.reason}
          aria-invalid={state.fieldErrors?.reason ? true : undefined}
          className="w-full rounded-xl border bg-card px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
        />
        {state.fieldErrors?.reason && <p className="text-destructive">{state.fieldErrors.reason[0]}</p>}
        <p className="text-xs text-muted-foreground">
          For example: it shows personal details, it is abusive, or it is spam. A moderator will review it.
        </p>
        <FormNotice error={state.error} message={state.message} />
        <Button type="submit" variant="outline" disabled={pending} className="h-10 rounded-xl">
          {pending ? "Sending…" : "Send to moderators"}
        </Button>
      </form>
    </details>
  );
}
