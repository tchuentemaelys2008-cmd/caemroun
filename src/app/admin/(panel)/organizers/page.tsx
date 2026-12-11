import Link from "next/link";
import { EmptyState, PageHeader, Pill } from "@/components/admin/ui";
import { Flash } from "@/components/Flash";
import { organizerBalance } from "@/lib/commission";
import { db } from "@/lib/db";
import { fcfa, formatDateTime } from "@/lib/format";

export const metadata = { title: "Organisateurs" };

const STATUS: Record<string, { label: string; tone: "amber" | "green" | "red" }> = {
  PENDING: { label: "À valider", tone: "amber" },
  ACTIVE: { label: "Actif", tone: "green" },
  SUSPENDED: { label: "Suspendu", tone: "red" },
};

export default async function OrganizersPage({ searchParams }: { searchParams: { ok?: string; err?: string } }) {
  const [organizers, toReview] = await Promise.all([
    db.organizer.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { events: true } } } }),
    db.event.findMany({ where: { organizerId: { not: null }, published: false, submittedAt: { not: null } }, include: { organizer: true }, orderBy: { submittedAt: "asc" } }),
  ]);
  const balances = await Promise.all(organizers.map((o) => organizerBalance(o.id)));
  const rows = organizers
    .map((o, i) => ({ o, b: balances[i] }))
    .sort((a, b) => Number(b.o.status === "PENDING") - Number(a.o.status === "PENDING"));
  const totalOwed = rows.reduce((s, r) => s + r.b.balance, 0);
  const totalCommission = rows.reduce((s, r) => s + r.b.commission, 0);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Organisateurs"
        description="Comptes d'organisateurs tiers, leurs ventes, votre commission et ce que vous leur devez."
        actions={<Link href="/admin/settings/organizers" className="btn btn-ghost">Commission et inscriptions</Link>}
      />
      <Flash ok={searchParams.ok} err={searchParams.err} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card"><p className="text-[12px] font-medium text-slate-500">Organisateurs</p><p className="mt-1.5 text-[24px] font-bold">{organizers.length}</p></div>
        <div className="card"><p className="text-[12px] font-medium text-slate-500">Votre commission</p><p className="mt-1.5 text-[24px] font-bold">{fcfa(totalCommission)}</p></div>
        <div className="card"><p className="text-[12px] font-medium text-slate-500">À reverser</p><p className="mt-1.5 text-[24px] font-bold text-amber-600">{fcfa(totalOwed)}</p></div>
        <div className="card"><p className="text-[12px] font-medium text-slate-500">Événements à valider</p><p className="mt-1.5 text-[24px] font-bold">{toReview.length}</p></div>
      </div>

      {toReview.length > 0 && (
        <section>
          <h2 className="mb-3 text-[14px] font-semibold">Événements à valider</h2>
          <div className="card divide-y divide-slate-100 p-0">
            {toReview.map((e) => (
              <Link key={e.id} href={`/admin/events/${e.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-[13px] hover:bg-slate-50">
                <span><strong>{e.title}</strong> <span className="text-slate-500">· {e.organizer?.orgName}</span></span>
                <span className="text-slate-500">soumis le {e.submittedAt ? formatDateTime(e.submittedAt) : ""}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="card overflow-x-auto p-0">
        <table className="table-admin">
          <thead>
            <tr><th>Organisateur</th><th>Statut</th><th>Événements</th><th>Ventes</th><th>Commission</th><th>À reverser</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6}><EmptyState title="Aucun organisateur">Les inscriptions arrivent depuis la page « Vendre mes tickets ».</EmptyState></td></tr>}
            {rows.map(({ o, b }) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/admin/organizers/${o.id}`} className="font-semibold hover:text-brand">{o.orgName}</Link>
                  <p className="text-[12px] text-slate-500">{o.name} · {o.email}</p>
                </td>
                <td><Pill tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Pill></td>
                <td>{o._count.events}</td>
                <td className="whitespace-nowrap">{fcfa(b.gross)}</td>
                <td className="whitespace-nowrap">{fcfa(b.commission)}</td>
                <td className={`whitespace-nowrap font-semibold ${b.balance > 0 ? "text-amber-600" : ""}`}>{fcfa(b.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
