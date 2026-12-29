/** A labelled input with its error message tied to it for screen readers. */
export function Field({
  label,
  errors,
  hint,
  ...input
}: React.ComponentProps<"input"> & { label: string; name: string; errors?: string[]; hint?: string }) {
  const errorId = `${input.name}-error`;
  const hintId = `${input.name}-hint`;
  const describedBy = [errors && errorId, hint && hintId].filter(Boolean).join(" ");

  return (
    <div className="grid gap-1.5">
      <label htmlFor={input.name} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={input.name}
        aria-invalid={errors ? true : undefined}
        aria-describedby={describedBy || undefined}
        className="h-11 w-full rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
        {...input}
      />
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {errors && (
        <p id={errorId} className="text-sm text-destructive">
          {errors[0]}
        </p>
      )}
    </div>
  );
}
