import type { Metadata } from "next";
import Link from "next/link";
import { BadgeRow } from "@/components/BadgeChip";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Calendar, Pin } from "@/components/icons";
import { toPublicBadges } from "@/lib/badges";
import { db } from "@/lib/db";
import { SITE_NAME } from "@/lib/env";
import { fcfa, formatEventDate } from "@/lib/format";
import { remaining } from "@/lib/orders";
import { absoluteUrl, jsonLdString, OG_DEFAULTS, OG_SIZE, websiteJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const title = `${SITE_NAME} — Billetterie en ligne au Cameroun`;
  const images = s.site_og_image ? [{ url: absoluteUrl(s.site_og_image) }] : [{ url: "/opengraph-image", ...OG_SIZE, alt: title }];
  return {
    alternates: { canonical: "/" },
    openGraph: { ...OG_DEFAULTS, type: "website", url: "/", title, description: s.site_description, images },
  };
}

/** « Yaoundé, Cameroun » → « Yaoundé » */
const cityOf = (city: string) => city.split(",")[0].trim();
const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default async function HomePage({ searchParams }: { searchParams: { ville?: string } }) {
  const [events, settings] = await Promise.all([
    db.event.findMany({
      where: { published: true, startsAt: { gte: new Date(Date.now() - 12 * 3600_000) } },
      orderBy: { startsAt: "asc" },
      include: { ticketTypes: { where: { active: true } }, badges: true },
    }),
    getSettings(),
  ]);

  // filtre par ville : une pastille par ville où un événement est programmé
  const cityCount = new Map<string, number>();
  for (const e of events) cityCount.set(cityOf(e.city), (cityCount.get(cityOf(e.city)) ?? 0) + 1);
  const cities: [string, number][] = Array.from(cityCount).sort((a, b) => a[0].localeCompare(b[0], "fr"));
  const selected = cities.find(([c]) => norm(c) === norm(searchParams.ville ?? ""))?.[0] ?? null;
  const shown = selected ? events.filter((e) => cityOf(e.city) === selected) : events;

  return (
    <div className="min-h-screen bg-[#F6F7F8]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(websiteJsonLd(settings.site_description)) }} />

      <header className="bg-white shadow-[0_1px_8px_rgba(0,0,0,.08)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            Tik<span className="text-brand">{SITE_NAME.replace(/^Tik/i, "") || "Afrik"}</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/vendre" className="text-[13px] font-semibold text-mute hover:text-brand">Vendre mes tickets</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-7">
        <h1 className="text-[22px] font-extrabold">Événements à venir au Cameroun</h1>
        <p className="mb-5 mt-1 text-[14px] text-mute">Réservez vos tickets en quelques secondes et payez par Mobile Money ou carte bancaire.</p>

        {cities.length > 1 && (
          <nav aria-label="Filtrer par ville" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
            {[["", "Toutes les villes", events.length] as const, ...cities.map(([c, n]) => [c, c, n] as const)].map(([value, label, n]) => {
              const active = (selected ?? "") === value;
              return (
                <Link
                  key={value || "all"}
                  href={value ? `/?ville=${encodeURIComponent(value)}` : "/"}
                  aria-current={active ? "true" : undefined}
                  scroll={false}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
                    active ? "border-brand bg-brand text-white" : "border-gray-200 bg-white text-ink hover:border-brand"
                  }`}
                >
                  {label} <span className={active ? "text-white/80" : "text-mute"}>{n}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {shown.length === 0 ? (
          <p className="rounded-xl bg-white p-8 text-center text-mute shadow-card">Aucun événement pour le moment. Revenez bientôt !</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((e) => {
              const buyable = e.ticketTypes.filter((t) => remaining(t) > 0 && !t.soldOutOverride);
              const from = buyable.length ? Math.min(...buyable.map((t) => t.price)) : null;
              const badges = toPublicBadges(e.badges);
              // étiquette automatique : il reste moins de 10 % des places
              const cap = e.ticketTypes.reduce((a, t) => a + t.quantity, 0);
              const left = e.ticketTypes.reduce((a, t) => a + Math.max(remaining(t), 0), 0);
              const almostGone = cap > 0 && left > 0 && left / cap <= 0.1;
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
                      <div className="absolute left-2.5 top-2.5 z-10 flex max-w-[85%] flex-wrap gap-1.5">
                        {almostGone && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-amber-950">Bientôt épuisé</span>}
                        <BadgeRow badges={badges} size="sm" />
                      </div>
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
      <SiteFooter />
    </div>
  );
}
