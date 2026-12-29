"use client";

/**
 * A one-button form for simple staff actions (approve, reject, resolve, suspend).
 * Shows the result or the error under the button, announced to screen readers.
 */
import { useActionState } from "react";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/features/auth/form-state";
import { EMPTY_STATE } from "@/features/auth/form-state";

export function ActionButton({
  action,
  fields,
  label,
  pendingLabel,
  variant = "outline",
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Record<string, string>;
  label: string;
  pendingLabel: string;
  variant?: "outline" | "default" | "destructive";
}) {
  const [state, run, pending] = useActionState(action, EMPTY_STATE);
  return (
    <form action={run} className="grid gap-1">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" variant={variant} disabled={pending} className="h-9 rounded-xl px-4">
        {pending ? pendingLabel : label}
      </Button>
      <FormNotice error={state.error} message={state.message} />
    </form>
  );
}
