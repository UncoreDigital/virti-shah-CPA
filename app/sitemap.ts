import type { MetadataRoute } from "next";
import { getPublishedSitemapEntries } from "@/lib/blog/public";
import { auditServices } from "@/lib/firm-data";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 60;

const STATIC_PUBLIC_ROUTES = [
  "",
  "/about",
  "/services",
  "/services/audit",
  "/services/tax-preparation",
  "/services/bookkeeping",
  "/services/ai-implementation",
  "/services/independent-tax-review",
  "/how-we-work",
  "/why-vscpa",
  "/team",
  "/industries",
  "/security",
  "/software",
  "/gallery",
  "/success-stories",
  "/contact",
  "/privacy-policy",
  "/blog",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const seenUrls = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  const addEntry = (
    path: string,
    options: Omit<MetadataRoute.Sitemap[number], "url">
  ) => {
    const url = `${siteUrl}${path}`;
    if (seenUrls.has(url)) {
      return;
    }
    seenUrls.add(url);
    entries.push({ url, ...options });
  };

  for (const route of STATIC_PUBLIC_ROUTES) {
    addEntry(route, {
      changeFrequency: route === "/blog" || route === "" ? "weekly" : "monthly",
      priority: route === "" ? 1 : route === "/blog" ? 0.9 : 0.8,
    });
  }

  for (const service of auditServices) {
    addEntry(`/services/audit/${service.slug}`, {
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  const publishedPosts = await getPublishedSitemapEntries();
  for (const post of publishedPosts) {
    const lastModRaw = post.updated_at || post.published_at;
    const lastModified = lastModRaw ? new Date(lastModRaw) : undefined;

    addEntry(`/blog/${post.slug}`, {
      lastModified:
        lastModified && !Number.isNaN(lastModified.getTime())
          ? lastModified
          : undefined,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return entries;
}
