"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/field";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { EMPTY_STATE } from "@/features/auth/form-state";
import { updateProfile } from "../actions";

export function ProfileForm({ profile }: { profile: { displayName: string; suburb: string } }) {
  const [state, action, pending] = useActionState(updateProfile, EMPTY_STATE);

  return (
    <form action={action} className="grid gap-4">
      <Field label="Display name" name="displayName" required minLength={2} maxLength={50} defaultValue={state.values?.displayName ?? profile.displayName} errors={state.fieldErrors?.displayName} />
      <Field label="Suburb (optional)" name="suburb" maxLength={80} defaultValue={state.values?.suburb ?? profile.suburb} errors={state.fieldErrors?.suburb} />
      <FormNotice error={state.error} message={state.message} />
      <Button type="submit" disabled={pending} className="h-11 rounded-xl">
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
