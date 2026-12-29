"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/field";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { requestPasswordReset } from "../actions";
import { EMPTY_STATE } from "../form-state";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, EMPTY_STATE);

  return (
    <form action={action} className="grid gap-4">
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} errors={state.fieldErrors?.email} />
      <FormNotice error={state.error} message={state.message} />
      <Button type="submit" disabled={pending} className="h-11 rounded-xl">
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
