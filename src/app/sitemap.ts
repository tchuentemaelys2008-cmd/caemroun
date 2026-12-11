import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/env";

// Next.js transforme ce tableau en vrai XML (<urlset><url><loc><lastmod><changefreq><priority>)
// servi avec l'en-tête Content-Type: application/xml sur /sitemap.xml.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await db.event
    .findMany({ where: { published: true }, select: { slug: true, updatedAt: true }, orderBy: { startsAt: "asc" } })
    .catch(() => []);
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    ...events.map((e) => ({
      url: `${SITE_URL}/events/${e.slug}`,
      lastModified: e.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/vendre`, lastModified: new Date("2026-12-11"), changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/confidentialite`, lastModified: new Date("2026-12-11"), changeFrequency: "yearly", priority: 0.3 },
  ];
}
