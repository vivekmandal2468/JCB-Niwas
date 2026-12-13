import { getSiteUrl } from "@/lib/site";

export default function sitemap() {
  const siteUrl = getSiteUrl();

  return [
    {
      url: `${siteUrl}/`,
      lastModified: "2026-12-13",
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/feed`,
      lastModified: "2026-12-13",
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: "2026-12-13",
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: "2026-12-13",
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
