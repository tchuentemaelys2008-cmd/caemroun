import Link from "next/link";
import { PageHeader, Pill, Section } from "@/components/admin/ui";
import { Flash } from "@/components/Flash";
import { db } from "@/lib/db";
import { APP_URL, SITE_URL } from "@/lib/env";
import { SEO_DESC_MAX, seoAudit } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { saveSeoSettingsAction } from "@/app/admin/actions";

export const metadata = { title: "Référencement (SEO)" };
export const dynamic = "force-dynamic";

export default async function SeoSettingsPage({ searchParams }: { searchParams: { ok?: string; err?: string } }) {
  const [s, events] = await Promise.all([
    getSettings(),
    db.event.findMany({ where: { published: true }, orderBy: { startsAt: "asc" } }),
  ]);
  const audits = events.map((e) => ({ e, ...seoAudit(e) }));
  // APP_URL sert aux retours de paiement : il doit lui aussi pointer vers le vrai domaine
  const appUrlDiffers = APP_URL !== SITE_URL;

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Référencement (SEO)"
        description="Aidez Google à trouver votre billetterie. Le site génère déjà le sitemap, les données structurées « Événement » et les balises de partage."
      />
      <Flash ok={searchParams.ok} err={searchParams.err} />

      {appUrlDiffers && (
        <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] font-medium text-amber-900">
          Le sitemap et les liens Google utilisent {SITE_URL}. La variable APP_URL (retours de paiement) vaut encore {APP_URL} : mettez-la aussi à {SITE_URL} dans Vercel pour que vos clients reviennent sur le bon domaine.
        </p>
      )}

      <form action={saveSeoSettingsAction} className="space-y-8">
        <Section title="Page d'accueil" description="Texte affiché par Google sous le nom du site, et lors d'un partage du lien.">
          <div className="card space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <label className="label" htmlFor="site_description">Description du site</label>
                <span className="text-[11px] text-slate-400">{s.site_description.length}/{SEO_DESC_MAX}</span>
              </div>
              <textarea id="site_description" name="site_description" rows={3} required defaultValue={s.site_description} className="input" />
              <p className="hint">Visez 120 à 160 caractères.</p>
            </div>
            <div>
              <label className="label" htmlFor="site_keywords">Mots-clés (séparés par des virgules)</label>
              <input id="site_keywords" name="site_keywords" defaultValue={s.site_keywords} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="site_og_image">Image de partage par défaut (lien)</label>
              <input id="site_og_image" name="site_og_image" defaultValue={s.site_og_image} className="input" placeholder="https://… (1200 × 630 recommandé)" />
              <p className="hint">Affichée sur WhatsApp, Facebook… quand on partage la page d'accueil.</p>
            </div>
          </div>
        </Section>

        <Section title="Google Search Console" description="Pour suivre vos pages dans Google et lui envoyer le sitemap.">
          <div className="card space-y-4">
            <div>
              <label className="label" htmlFor="google_verification">Code de vérification (balise meta)</label>
              <input id="google_verification" name="google_verification" defaultValue={s.google_verification} className="input" placeholder="Seulement la valeur de content=&quot;…&quot;" />
            </div>
            <ul className="space-y-1.5 text-[13px]">
              <li>
                Sitemap :{" "}
                <Link href="/sitemap.xml" target="_blank" className="font-semibold text-brand hover:underline">
                  {SITE_URL}/sitemap.xml
                </Link>
              </li>
              <li>
                Robots :{" "}
                <Link href="/robots.txt" target="_blank" className="font-semibold text-brand hover:underline">
                  {SITE_URL}/robots.txt
                </Link>
              </li>
            </ul>
          </div>
        </Section>

        <div className="flex justify-end">
          <button className="btn btn-primary">Enregistrer</button>
        </div>
      </form>

      <div className="mt-10">
        <Section title="Contrôle des événements" description="Les événements publiés et ce qui peut être amélioré pour Google. Modifiez-les dans leur page, section « Référencement ».">
          <div className="card overflow-x-auto p-0">
            <table className="table-admin">
              <thead>
                <tr>
                  <th>Événement</th>
                  <th>Score</th>
                  <th>À corriger</th>
                </tr>
              </thead>
              <tbody>
                {audits.length === 0 && (
                  <tr>
                    <td colSpan={3} className="text-center text-slate-500">Aucun événement publié.</td>
                  </tr>
                )}
                {audits.map(({ e, issues, score }) => (
                  <tr key={e.id}>
                    <td>
                      <Link href={`/admin/events/${e.id}#seoTitle`} className="font-semibold hover:text-brand">
                        {e.title}
                      </Link>
                    </td>
                    <td>
                      <Pill tone={score >= 75 ? "green" : score >= 50 ? "amber" : "red"}>{score} / 100</Pill>
                    </td>
                    <td className="text-slate-600">{issues.length ? issues.join(" · ") : "Rien à signaler"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </div>
  );
}
