import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";
import { getPublicRoutePaths } from "@/services/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const paths = await getPublicRoutePaths();
  const now = new Date();

  return paths.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency: path === "/" || path === "/newsroom/" ? "weekly" : "monthly",
    priority:
      path === "/"
        ? 1
        : path.startsWith("/sectors/") || path === "/about/" || path === "/leadership/"
          ? 0.8
          : 0.6,
  }));
}
