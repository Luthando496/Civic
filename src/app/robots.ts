import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

/** Public pages may be indexed. Account and staff pages never should be. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/staff", "/account", "/dashboard", "/report/new", "/auth", "/login", "/register"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
