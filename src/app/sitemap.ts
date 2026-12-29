import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listSitemapReports } from "@/features/reports/queries";
import { siteUrl } from "@/lib/site-url";

/** Public pages plus every public report (from the safe public view). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = siteUrl();
  const at = (path: string) => new URL(path, base).toString();
  const pages = ["/", "/reports", "/map", "/guidelines", "/privacy"].map((path) => ({ url: at(path) }));
  const reports = (await listSitemapReports()).map((r) => ({ url: at(`/reports/${r.id}`), lastModified: r.createdAt }));
  return [...pages, ...reports];
}
