import { expect, test } from "@playwright/test";

test("robots.txt hides private areas and the sitemap lists public pages and reports", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /staff");
  expect(robots).toContain("Disallow: /dashboard");
  expect(robots).toContain("Sitemap:");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/reports</loc>");
  expect(sitemap).toMatch(/\/reports\/[0-9a-f-]{36}<\/loc>/);
  expect(sitemap).not.toContain("/staff");
});

test("the health check answers ok and reveals nothing else", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(await response.json()).toEqual({ status: "ok" });
});
