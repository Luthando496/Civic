"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field } from "@/components/forms/field";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { register } from "../actions";
import { EMPTY_STATE } from "../form-state";

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(register, EMPTY_STATE);

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Display name" name="displayName" autoComplete="nickname" required minLength={2} maxLength={50} hint="Not shown on your public reports." defaultValue={state.values?.displayName} errors={state.fieldErrors?.displayName} />
      <Field label="Email" name="email" type="email" autoComplete="email" required hint="Kept private." defaultValue={state.values?.email} errors={state.fieldErrors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} hint="At least 8 characters." errors={state.fieldErrors?.password} />
      <FormNotice error={state.error} message={state.message} />
      <Button type="submit" disabled={pending} className="h-11 rounded-xl">
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-sm">
        Already registered?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-primary underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  );
}
