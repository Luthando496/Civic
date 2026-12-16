/** Remove once the database holds real reports instead of seed data. */
export function TestDataBanner() {
  return (
    <p
      role="note"
      className="bg-cta/25 px-4 py-1.5 text-center text-xs font-semibold text-cta-foreground"
    >
      Test version: the reports shown are invented examples, not real problems.
    </p>
  );
}
