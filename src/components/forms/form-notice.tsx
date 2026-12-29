/** The result of submitting a form. Announced by screen readers. */
export function FormNotice({ error, message }: { error?: string; message?: string }) {
  return (
    <div aria-live="polite">
      {error && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      {message && <p className="rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">{message}</p>}
    </div>
  );
}
