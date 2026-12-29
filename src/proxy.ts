import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, securityHeaders } from "@/lib/security/csp";

/**
 * Runs before every page and does two jobs:
 *  1. Sets the Content Security Policy and other protective headers. Each
 *     request gets a fresh nonce, which Next.js reads from the request's CSP
 *     header and adds to its own scripts.
 *  2. Refreshes an expiring login, writing the new cookies to both the
 *     request and the response.
 *
 * This is NOT what protects pages. Each protected page calls `requireUser()` or
 * `requireStaff()`, and the database enforces its own rules.
 */
export async function proxy(request: NextRequest) {
  const isDev = process.env.NODE_ENV === "development";
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp({ nonce, isDev, supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL });

  // Next.js finds the nonce in the request's CSP header.
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy", csp);

  const protect = (response: NextResponse) => {
    response.headers.set("Content-Security-Policy", csp);
    for (const [name, value] of Object.entries(securityHeaders(isDev))) response.headers.set(name, value);
    return response;
  };

  let response = protect(NextResponse.next({ request }));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = protect(NextResponse.next({ request }));
        for (const { name, value, options } of cookiesToSet) {
          // httpOnly: scripts in the page cannot read the login. Only our server does.
          response.cookies.set(name, value, { ...options, httpOnly: true, secure: !isDev });
        }
        // Stops a shared cache from handing one person's session to another.
        for (const [header, value] of Object.entries(headers ?? {})) {
          response.headers.set(header, value);
        }
      },
    },
  });

  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Skip build files and images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|maplibre/|.*\\.(?:png|jpg|jpeg|svg|webp)$).*)"],
};
