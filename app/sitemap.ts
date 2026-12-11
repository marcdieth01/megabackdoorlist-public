import type { MetadataRoute } from "next";
import { getEntries } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const entries = await getEntries();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/mega-backdoor-roth`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/submit`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/sponsor`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.3 },
    ...entries.map((e) => ({
      url: `${base}/employer/${e.slug}`,
      lastModified: e.last_verified ? new Date(e.last_verified) : now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
