import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { APP_URL } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await db.event
    .findMany({ where: { published: true }, select: { slug: true, updatedAt: true, startsAt: true }, orderBy: { startsAt: "asc" } })
    .catch(() => []);
  return [
    { url: APP_URL, changeFrequency: "daily", priority: 1 },
    ...events.map((e) => ({
      url: `${APP_URL}/events/${e.slug}`,
      lastModified: e.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
