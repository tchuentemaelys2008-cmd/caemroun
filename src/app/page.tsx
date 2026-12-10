import type { Metadata } from "next";
import Link from "next/link";
import { BadgeRow } from "@/components/BadgeChip";
import { Calendar, Pin } from "@/components/icons";
import { toPublicBadges } from "@/lib/badges";
import { db } from "@/lib/db";
import { SITE_NAME } from "@/lib/env";
import { fcfa, formatEventDate } from "@/lib/format";
import { remaining } from "@/lib/orders";
import { jsonLdString, websiteJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [events, settings] = await Promise.all([
    db.event.findMany({
      where: { published: true, startsAt: { gte: new Date(Date.now() - 12 * 3600_000) } },
      orderBy: { startsAt: "asc" },
      include: { ticketTypes: { where: { active: true } }, badges: true },
    }),
    getSettings(),
  ]);

  return (
    <div className="min-h-screen bg-[#F6F7F8]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(websiteJsonLd(settings.site_description)) }} />

      <header className="bg-white shadow-[0_1px_8px_rgba(0,0,0,.08)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            Tik<span className="text-brand">{SITE_NAME.replace(/^Tik/i, "") || "Afrik"}</span>
          </Link>
          <span className="text-[13px] font-semibold text-mute">Billetterie en ligne</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-7">
        <h1 className="text-[22px] font-extrabold">Événements à venir au Cameroun</h1>
        <p className="mb-5 mt-1 text-[14px] text-mute">Réservez vos tickets en quelques secondes et payez par Mobile Money ou carte bancaire.</p>

        {events.length === 0 ? (
          <p className="rounded-xl bg-white p-8 text-center text-mute shadow-card">Aucun événement pour le moment. Revenez bientôt !</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => {
              const buyable = e.ticketTypes.filter((t) => remaining(t) > 0 && !t.soldOutOverride);
              const from = buyable.length ? Math.min(...buyable.map((t) => t.price)) : null;
              const badges = toPublicBadges(e.badges);
              return (
                <li key={e.id}>
                  <Link
                    href={`/events/${e.slug}`}
                    className="group block overflow-hidden rounded-2xl bg-white shadow-card transition hover:-translate-y-0.5"
                  >
                    <div className="relative aspect-video overflow-hidden bg-gray-100">
                      {e.posterUrl && (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={e.posterUrl} alt="" aria-hidden loading="lazy" decoding="async" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-80 blur-2xl" />
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={e.posterUrl} alt={`Affiche : ${e.title}`} loading="lazy" decoding="async" className="relative mx-auto h-full object-contain" />
                        </>
                      )}
                      <BadgeRow badges={badges} size="sm" className="absolute left-2.5 top-2.5 z-10 max-w-[85%]" />
                    </div>
                    <div className="space-y-1.5 p-4">
                      <h2 className="text-[16px] font-extrabold leading-tight">{e.title}</h2>
                      <p className="flex items-center gap-2 text-[13px] text-mute">
                        <Calendar className="h-4 w-4 shrink-0" />
                        <time dateTime={e.startsAt.toISOString()}>{formatEventDate(e.startsAt)}</time>
                      </p>
                      <p className="flex items-center gap-2 text-[13px] text-mute">
                        <Pin className="h-4 w-4 shrink-0" />
                        {e.venue}, {e.city}
                      </p>
                      <p className="pt-1 text-[13px] font-bold text-brand">{from === null ? "Complet" : `À partir de ${fcfa(from)}`}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
