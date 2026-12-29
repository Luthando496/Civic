import { describe, expect, it } from "vitest";
import { siteUrl } from "./site-url";

describe("siteUrl", () => {
  it("prefers the address set for the site", () => {
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://civic.example", VERCEL_URL: "x.vercel.app" }).origin).toBe("https://civic.example");
  });
  it("falls back to the Vercel address, then localhost", () => {
    expect(siteUrl({ VERCEL_URL: "x.vercel.app" }).origin).toBe("https://x.vercel.app");
    expect(siteUrl({}).origin).toBe("http://localhost:3000");
  });
  it("ignores a value that is not an address", () => {
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "not a url" }).origin).toBe("http://localhost:3000");
  });
});
