"use client";

import { useActionState } from "react";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { EMPTY_STATE } from "@/features/auth/form-state";
import { reopenReport } from "../actions";

/** Shown only to the reporter of a resolved report. The database checks the time limit. */
export function ReopenForm({ reportId }: { reportId: string }) {
  const [state, action, pending] = useActionState(reopenReport, EMPTY_STATE);

  return (
    <section aria-labelledby="reopen-heading" className="grid gap-3 rounded-3xl border bg-card p-5">
      <h2 id="reopen-heading" className="text-base font-bold">
        Not fixed?
      </h2>
      <p className="text-sm text-muted-foreground">
        If the problem is still there, you can reopen your report for a limited time after it was marked resolved.
      </p>
      <form action={action} className="grid gap-2">
        <input type="hidden" name="reportId" value={reportId} />
        <label htmlFor="reopen-note" className="text-sm font-semibold">
          What is still wrong? (optional)
        </label>
        <textarea
          id="reopen-note"
          name="note"
          rows={3}
          maxLength={500}
          defaultValue={state.values?.note}
          className="w-full rounded-xl border bg-card px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {state.fieldErrors?.note && <p className="text-sm text-destructive">{state.fieldErrors.note[0]}</p>}
        <FormNotice error={state.error} message={state.message} />
        <Button type="submit" variant="outline" disabled={pending} className="h-10 rounded-xl">
          {pending ? "Reopening…" : "Reopen this report"}
        </Button>
      </form>
    </section>
  );
}
