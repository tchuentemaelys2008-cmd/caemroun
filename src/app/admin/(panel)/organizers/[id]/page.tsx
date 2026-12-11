import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Pill, Section, StatCard } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Flash } from "@/components/Flash";
import { effectiveRate, organizerBalance } from "@/lib/commission";
import { db } from "@/lib/db";
import { fcfa, formatDateTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { deletePayoutAction, recordPayoutAction, saveOrganizerTermsAction, setOrganizerStatusAction } from "@/app/admin/actions";

export const metadata = { title: "Organisateur" };

const STATUS: Record<string, { label: string; tone: "amber" | "green" | "red" }> = {
  PENDING: { label: "À valider", tone: "amber" },
  ACTIVE: { label: "Actif", tone: "green" },
  SUSPENDED: { label: "Suspendu", tone: "red" },
};

export default async function OrganizerDetailPage({ params, searchParams }: { params: { id: string }; searchParams: { ok?: string; err?: string } }) {
  const o = await db.organizer.findUnique({
    where: { id: params.id },
    include: { events: { orderBy: { startsAt: "desc" } }, payouts: { orderBy: { paidAt: "desc" } } },
  });
  if (!o) notFound();
  const [b, settings] = await Promise.all([organizerBalance(o.id), getSettings()]);
  const rate = effectiveRate(o.commissionRate, settings);

  return (
    <div className="max-w-4xl space-y-8">
      <PageHeader
        title={o.orgName}
        back={<Link href="/admin/organizers" className="font-medium text-slate-500 hover:text-brand">← Organisateurs</Link>}
        description={`${o.name} · ${o.email} · ${o.phone}`}
        actions={
          <>
            <Pill tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Pill>
            {o.status !== "ACTIVE" && (
              <form action={setOrganizerStatusAction}>
                <input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value="ACTIVE" />
                <button className="btn btn-primary">{o.status === "PENDING" ? "Valider le compte" : "Réactiver"}</button>
              </form>
            )}
            {o.status === "ACTIVE" && (
              <form action={setOrganizerStatusAction}>
                <input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value="SUSPENDED" />
                <ConfirmButton message="Suspendre ce compte ? Ses événements seront dépubliés immédiatement." className="btn btn-danger">Suspendre</ConfirmButton>
              </form>
            )}
          </>
        }
      />
      <Flash ok={searchParams.ok} err={searchParams.err} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Ventes" value={fcfa(b.gross)} hint={`${b.tickets} tickets · ${b.orders} commandes`} />
        <StatCard label="Votre commission" value={fcfa(b.commission)} />
        <StatCard label="Déjà reversé" value={fcfa(b.paidOut)} />
        <StatCard label="À reverser" value={fcfa(b.balance)} tone={b.balance > 0 ? "warn" : "default"} />
      </div>

      <Section title="Reverser" description={o.payoutNumber ? `Compte de reversement : ${o.payoutMethod ?? "Mobile Money"} · ${o.payoutNumber}` : "L'organisateur n'a pas encore renseigné son numéro de reversement."}>
        <form action={recordPayoutAction} className="card grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="organizerId" value={o.id} />
          <div>
            <label className="label" htmlFor="amount">Montant reversé (F CFA)</label>
            <input id="amount" name="amount" type="number" min={1} max={Math.max(b.balance, 1)} defaultValue={b.balance > 0 ? b.balance : undefined} required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="method">Moyen utilisé</label>
            <input id="method" name="method" defaultValue={o.payoutMethod ?? ""} className="input" placeholder="MTN Mobile Money" />
          </div>
          <div>
            <label className="label" htmlFor="reference">Référence de la transaction</label>
            <input id="reference" name="reference" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="note">Note</label>
            <input id="note" name="note" className="input" />
          </div>
          <div className="sm:col-span-2 flex items-center justify-between gap-3">
            <p className="hint">À enregistrer après avoir envoyé l'argent : l'organisateur est prévenu par e-mail.</p>
            <button className="btn btn-primary" disabled={b.balance <= 0}>Enregistrer le reversement</button>
          </div>
        </form>
        {o.payouts.length > 0 && (
          <div className="card mt-4 overflow-x-auto p-0">
            <table className="table-admin">
              <thead><tr><th>Date</th><th>Montant</th><th>Référence</th><th /></tr></thead>
              <tbody>
                {o.payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap">{formatDateTime(p.paidAt)}</td>
                    <td className="whitespace-nowrap font-semibold">{fcfa(p.amount)}</td>
                    <td>{[p.method, p.reference, p.note].filter(Boolean).join(" · ") || "—"}</td>
                    <td className="text-right">
                      <form action={deletePayoutAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <ConfirmButton message="Supprimer ce reversement ? À utiliser seulement pour corriger une erreur de saisie." className="text-[12px] font-medium text-red-700 hover:underline">Supprimer</ConfirmButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Conditions" description={`Commission actuellement appliquée : ${rate} %${o.commissionRate === null ? " (taux par défaut)" : ""}. Laissez vide pour suivre le taux par défaut.`}>
        <form action={saveOrganizerTermsAction} className="card grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={o.id} />
          <div>
            <label className="label" htmlFor="commissionRate">Commission spécifique (%)</label>
            <input id="commissionRate" name="commissionRate" type="number" min={0} max={100} step={1} defaultValue={o.commissionRate ?? ""} placeholder={`Par défaut : ${effectiveRate(null, settings)}`} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="note">Note interne</label>
            <input id="note" name="note" defaultValue={o.note ?? ""} className="input" />
          </div>
          <div className="sm:col-span-2 flex justify-end"><button className="btn btn-ghost">Enregistrer</button></div>
        </form>
      </Section>

      <Section title="Événements">
        <div className="card divide-y divide-slate-100 p-0">
          {o.events.length === 0 && <p className="px-4 py-6 text-center text-[13px] text-slate-500">Aucun événement.</p>}
          {o.events.map((e) => (
            <Link key={e.id} href={`/admin/events/${e.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-[13px] hover:bg-slate-50">
              <span className="font-semibold">{e.title}</span>
              {e.published ? <Pill tone="green">Publié</Pill> : e.submittedAt ? <Pill tone="amber">À valider</Pill> : <Pill>Brouillon</Pill>}
            </Link>
          ))}
        </div>
      </Section>
    </div>
  );
}
