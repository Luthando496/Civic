/**
 * The public address of the site, used for the sitemap, robots.txt and link
 * previews. Set NEXT_PUBLIC_SITE_URL in production (for example
 * https://civicpulse.example). On Vercel previews it falls back to the
 * deployment's own address, and on a laptop to localhost.
 */
export function siteUrl(env: Record<string, string | undefined> = process.env): URL {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = env.VERCEL_URL?.trim();
  const raw = explicit || (vercel ? `https://${vercel}` : "http://localhost:3000");
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}
