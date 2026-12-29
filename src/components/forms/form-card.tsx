/** The centred card that the account pages share. */
export function FormCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto grid w-full max-w-md gap-5 py-4">
      <div>
        <h1 className="text-4xl font-extrabold">{title}</h1>
        {intro && <p className="mt-1 text-sm text-muted-foreground">{intro}</p>}
      </div>
      <div className="grid gap-4 rounded-3xl border bg-card p-6">{children}</div>
    </div>
  );
}
