import { describe, expect, it } from "vitest";
import { buildCsp, securityHeaders } from "./csp";

const options = { nonce: "abc123", isDev: false, supabaseUrl: "https://example-ref.supabase.co/" };

describe("buildCsp", () => {
  const csp = buildCsp(options);
  const directive = (name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

  it("only lets scripts with this request's nonce run", () => {
    expect(directive("script-src")).toContain("'nonce-abc123'");
    expect(directive("script-src")).not.toContain("'unsafe-inline'");
    expect(directive("script-src")).not.toContain("'unsafe-eval'");
  });

  it("allows eval only in development", () => {
    expect(buildCsp({ ...options, isDev: true })).toContain("'unsafe-eval'");
  });

  it("allows Supabase and the map tiles, and nothing else off-site", () => {
    expect(directive("connect-src")).toContain("https://example-ref.supabase.co");
    expect(directive("connect-src")).toContain("https://tiles.openfreemap.org");
    expect(directive("img-src")).toContain("https://example-ref.supabase.co");
    expect(csp).not.toMatch(/\*/);
  });

  it("blocks framing, plugins and changing the base URL", () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
  });

  it("works without a Supabase address", () => {
    expect(buildCsp({ nonce: "n", isDev: false })).not.toContain("undefined");
  });
});

describe("securityHeaders", () => {
  it("sends HSTS in production only", () => {
    expect(securityHeaders(false)["Strict-Transport-Security"]).toBeDefined();
    expect(securityHeaders(true)["Strict-Transport-Security"]).toBeUndefined();
  });
});
