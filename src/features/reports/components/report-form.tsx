"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/field";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { EMPTY_STATE } from "@/features/auth/form-state";
import { PhotoPicker } from "@/features/photos/components/photo-picker";
import { createReport } from "../actions";
import type { Category } from "../types";
import { LocationPicker } from "./location-picker";

const control =
  "w-full rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

export function ReportForm({ categories, defaultSuburb }: { categories: Category[]; defaultSuburb: string }) {
  const [state, action, pending] = useActionState(createReport, EMPTY_STATE);
  const errors = state.fieldErrors;
  const values = state.values;

  return (
    <form action={action} className="grid gap-5">
      <Field
        label="Short title"
        name="title"
        required
        minLength={5}
        maxLength={100}
        placeholder="e.g. Large pothole outside the clinic"
        defaultValue={values?.title}
        errors={errors?.title}
      />

      <div className="grid gap-1.5">
        <label htmlFor="category" className="text-sm font-semibold">
          Category
        </label>
        {/* The key makes React rebuild the list after a failed submit; otherwise
            React's automatic form reset puts the dropdown back to "Choose". */}
        <select
          key={values?.category ?? "none"}
          id="category"
          name="category"
          required
          defaultValue={values?.category ?? ""}
          aria-invalid={errors?.category ? true : undefined}
          className={`${control} h-11`}
        >
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
        {errors?.category && <p className="text-sm text-destructive">{errors.category[0]}</p>}
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="description" className="text-sm font-semibold">
          What is the problem?
        </label>
        <textarea
          id="description"
          name="description"
          required
          minLength={20}
          maxLength={2000}
          rows={5}
          defaultValue={values?.description}
          aria-invalid={errors?.description ? true : undefined}
          aria-describedby="description-hint"
          className={`${control} py-2.5`}
        />
        <p id="description-hint" className="text-xs text-muted-foreground">
          Say what is wrong, how long it has been like this, and any danger it causes. Do not include
          names, phone numbers or other personal details. Reports are public.
        </p>
        {errors?.description && <p className="text-sm text-destructive">{errors.description[0]}</p>}
      </div>

      <Field
        label="Suburb or area (optional)"
        name="suburb"
        maxLength={80}
        defaultValue={values?.suburb ?? defaultSuburb}
        errors={errors?.suburb}
      />

      <LocationPicker errors={errors?.lat ?? errors?.lng} />

      <PhotoPicker />

      <FormNotice error={state.error} message={state.message} />
      <Button type="submit" disabled={pending} className="h-11 rounded-xl">
        {pending ? "Sending…" : "Submit report"}
      </Button>
    </form>
  );
}
