"use client"; // Shows errors and a pending state without reloading the page.

import Link from "next/link";
import { useActionState } from "react";
import { Field } from "@/components/forms/field";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { login } from "../actions";
import { EMPTY_STATE } from "../form-state";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, EMPTY_STATE);

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} errors={state.fieldErrors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required errors={state.fieldErrors?.password} />
      <FormNotice error={state.error} />
      <Button type="submit" disabled={pending} className="h-11 rounded-xl">
        {pending ? "Logging in…" : "Log in"}
      </Button>
      <p className="flex flex-wrap justify-between gap-2 text-sm">
        <Link href="/forgot-password" className="underline underline-offset-4">
          Forgot your password?
        </Link>
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-primary underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </form>
  );
}
