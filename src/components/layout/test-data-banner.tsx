/**
 * Warns that the reports shown are invented. It is shown unless the server
 * variable SHOW_TEST_DATA_BANNER is set to "false", so launching with real
 * data is a settings change, not a code change. Forgetting the variable keeps
 * the warning visible, which is the safe mistake.
 */
export function TestDataBanner() {
  if (process.env.SHOW_TEST_DATA_BANNER === "false") return null;
  return (
    <p
      role="note"
      className="bg-cta/25 px-4 py-1.5 text-center text-xs font-semibold text-cta-foreground"
    >
      Test version: the reports shown are invented examples, not real problems.
    </p>
  );
}
