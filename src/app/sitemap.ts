import type { MetadataRoute } from "next";
import { PACKS } from "@/core/packs";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/bots`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/studio`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/safety`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/developers`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/support`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.4 },
  ];
  const bots: MetadataRoute.Sitemap = PACKS.map((pack) => ({
    url: `${SITE_URL}/bots/${pack.id}`,
    changeFrequency: "monthly",
    priority: 0.7,
  }));
  return [...pages, ...bots];
}
