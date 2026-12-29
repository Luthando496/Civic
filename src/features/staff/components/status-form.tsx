"use client";

import { useActionState } from "react";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { EMPTY_STATE } from "@/features/auth/form-state";
import { NOTE_REQUIRED, STAFF_TRANSITIONS, STATUS_LABELS, type ReportStatus } from "@/features/status/rules";
import { changeReportStatus } from "../actions";

const control =
  "w-full rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

export function StatusForm({ reportId, status }: { reportId: string; status: ReportStatus }) {
  const [state, action, pending] = useActionState(changeReportStatus, EMPTY_STATE);
  const options = STAFF_TRANSITIONS[status];

  if (options.length === 0) {
    return <p className="text-sm text-muted-foreground">No further status changes are possible from here.</p>;
  }

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="reportId" value={reportId} />
      <label className="grid gap-1 text-sm font-semibold">
        Change status to
        {/* The key rebuilds the list after a failed submit; otherwise React's automatic
            form reset puts the dropdown back to "Choose" and the choice is lost. */}
        <select key={state.values?.status ?? "none"} name="status" required defaultValue={state.values?.status ?? ""} className={`${control} h-10 font-normal`}>
          <option value="" disabled>
            Choose…
          </option>
          {options.map((next) => (
            <option key={next} value={next}>
              {STATUS_LABELS[next]}
              {NOTE_REQUIRED.includes(next) ? " (note required)" : ""}
            </option>
          ))}
        </select>
        {state.fieldErrors?.status && <span className="text-sm font-normal text-destructive">{state.fieldErrors.status[0]}</span>}
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Note shown on the public timeline
        <textarea
          name="note"
          rows={3}
          maxLength={500}
          defaultValue={state.values?.note}
          aria-invalid={state.fieldErrors?.note ? true : undefined}
          aria-describedby="note-help"
          className={`${control} py-2 font-normal`}
        />
        {state.fieldErrors?.note && <span className="text-sm font-normal text-destructive">{state.fieldErrors.note[0]}</span>}
      </label>
      <p id="note-help" className="text-xs text-muted-foreground">
        For &quot;Acknowledged&quot; and &quot;Rejected&quot;, say where the information came from (for example, a
        phone call or letter, with its date). Only write what you can source. CivicPulse is independent, so never
        imply an official response you do not have.
      </p>
      <FormNotice error={state.error} message={state.message} />
      <Button type="submit" disabled={pending} className="h-10 rounded-xl">
        {pending ? "Saving…" : "Update status"}
      </Button>
    </form>
  );
}
