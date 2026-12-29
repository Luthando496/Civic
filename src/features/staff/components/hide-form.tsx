"use client";

import { useActionState } from "react";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { EMPTY_STATE } from "@/features/auth/form-state";
import { setReportHidden } from "../actions";

/** Hiding needs a reason (the reporter sees it). Showing again needs nothing. */
export function HideForm({ reportId, isHidden }: { reportId: string; isHidden: boolean }) {
  const [state, action, pending] = useActionState(setReportHidden, EMPTY_STATE);

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="reportId" value={reportId} />
      <input type="hidden" name="hidden" value={isHidden ? "false" : "true"} />
      {!isHidden && (
        <label className="grid gap-1 text-sm font-semibold">
          Reason (the reporter will see this)
          <textarea
            name="reason"
            rows={2}
            maxLength={500}
            defaultValue={state.values?.reason}
            aria-invalid={state.fieldErrors?.reason ? true : undefined}
            className="w-full rounded-xl border bg-card px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
          />
          {state.fieldErrors?.reason && <span className="text-sm font-normal text-destructive">{state.fieldErrors.reason[0]}</span>}
        </label>
      )}
      <FormNotice error={state.error} message={state.message} />
      <Button type="submit" variant={isHidden ? "outline" : "destructive"} disabled={pending} className="h-10 rounded-xl">
        {pending ? "Saving…" : isHidden ? "Show this report publicly again" : "Hide this report from the public"}
      </Button>
    </form>
  );
}
