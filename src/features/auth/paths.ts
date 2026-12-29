/**
 * Where to go after signing in. The value comes from the URL, so only addresses
 * on this site are allowed; anything else would let a link send people to a
 * look-alike website after they log in.
 */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;

  const base = "http://site.invalid";
  const url = new URL(value, base);
  const path = `${url.pathname}${url.search}`;
  return url.origin === base && !path.startsWith("//") ? path : fallback;
}
