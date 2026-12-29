/** What a form action sends back to the form. */
import type { z } from "zod";

export type FormState = {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Echoed so typed text survives a failed submit. Never put passwords here. */
  values?: Record<string, string>;
};

export const EMPTY_STATE: FormState = {};

export function invalid(error: z.ZodError, values: Record<string, string>): FormState {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    (fieldErrors[String(issue.path[0])] ??= []).push(issue.message);
  }
  return { fieldErrors, values };
}

export function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}
