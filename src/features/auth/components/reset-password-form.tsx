"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/field";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { updatePassword } from "../actions";
import { EMPTY_STATE } from "../form-state";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, EMPTY_STATE);

  return (
    <form action={action} className="grid gap-4">
      <Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} errors={state.fieldErrors?.password} />
      <Field label="Repeat the new password" name="confirm" type="password" autoComplete="new-password" required errors={state.fieldErrors?.confirm} />
      <FormNotice error={state.error} message={state.message} />
      <Button type="submit" disabled={pending} className="h-11 rounded-xl">
        {pending ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}
