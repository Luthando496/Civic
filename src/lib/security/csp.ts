/**
 * The Content Security Policy: a list of where the browser may load things
 * from. It limits the damage if someone ever manages to inject script into a
 * page (cross-site scripting), and stops other sites framing ours.
 *
 * Scripts need a fresh random "nonce" on every request; only scripts that carry
 * it may run, so injected scripts do not. `src/proxy.ts` makes the nonce and
 * sets the header. This file is pure so it can be tested.
 *
 * What the app talks to, and why each source is listed:
 *  - Supabase (our database and photo storage): data and signed photo links.
 *  - OpenFreeMap: map tiles, fonts and the style for the MapLibre map.
 *  - blob: the map's background worker and images it draws.
 */
const OPENFREEMAP = "https://tiles.openfreemap.org";

export function buildCsp({ nonce, isDev, supabaseUrl }: { nonce: string; isDev: boolean; supabaseUrl?: string }) {
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : "";
  const withSupabase = (...sources: string[]) => [...sources, ...(supabase ? [supabase] : [])];

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // React needs eval in development only (it rebuilds server error stacks).
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(isDev ? ["'unsafe-eval'"] : [])],
    // Inline style attributes are used by the map and some components.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": withSupabase("'self'", "data:", "blob:", OPENFREEMAP),
    "font-src": ["'self'", "data:"],
    "connect-src": withSupabase("'self'", OPENFREEMAP, ...(isDev ? ["ws:", "wss:"] : [])),
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  if (!isDev) directives["upgrade-insecure-requests"] = [];

  return Object.entries(directives)
    .map(([name, sources]) => [name, ...sources].join(" "))
    .join("; ");
}

/** The other protective headers, sent on every page. */
export function securityHeaders(isDev: boolean): Record<string, string> {
  return {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // Only our own pages may ask for the person's location (the report map).
    "Permissions-Policy": "geolocation=(self), camera=(), microphone=(), payment=()",
    "X-Frame-Options": "DENY",
    ...(isDev ? {} : { "Strict-Transport-Security": "max-age=63072000; includeSubDomains" }),
  };
}
