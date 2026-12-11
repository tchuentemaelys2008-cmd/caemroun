import Link from "next/link";
import { IconPlus } from "@/components/admin/icons";
import { EmptyState, PageHeader, Pill } from "@/components/admin/ui";
import { Flash } from "@/components/Flash";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireOrganizer } from "@/lib/organizer-auth";

export const metadata = { title: "Mes événements" };

export default async function OrgEventsPage({ searchParams }: { searchParams: { ok?: string; err?: string } }) {
  const o = await requireOrganizer();
  const events = await db.event.findMany({ where: { organizerId: o.id }, orderBy: { startsAt: "desc" }, include: { ticketTypes: true } });
  return (
    <div>
      <PageHeader
        title="Mes événements"
        description="Créez votre événement, ajoutez vos tickets, puis soumettez-le pour publication."
        actions={
          <Link href="/espace/events/new" className="btn btn-primary">
            <IconPlus className="h-4 w-4" /> Nouvel événement
          </Link>
        }
      />
      <Flash ok={searchParams.ok} err={searchParams.err} />
      <div className="card overflow-x-auto p-0">
        <table className="table-admin">
          <thead>
            <tr>
              <th>Événement</th>
              <th>Date</th>
              <th>Vendus</th>
              <th>Statut</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {events.length === 0 && (
              <tr>
                <td colSpan={5}>
                  <EmptyState title="Aucun événement pour le moment">Cliquez sur « Nouvel événement » pour commencer.</EmptyState>
                </td>
              </tr>
            )}
            {events.map((e) => {
              const total = e.ticketTypes.reduce((a, t) => a + t.quantity, 0);
              const sold = e.ticketTypes.reduce((a, t) => a + t.sold, 0);
              return (
                <tr key={e.id}>
                  <td>
                    <Link href={`/espace/events/${e.id}`} className="font-semibold hover:text-brand">{e.title}</Link>
                    <p className="text-[12px] text-slate-500">{e.venue}, {e.city}</p>
                  </td>
                  <td className="whitespace-nowrap">{formatDateTime(e.startsAt)}</td>
                  <td className="whitespace-nowrap">{sold} / {total}</td>
                  <td>
                    {e.published ? <Pill tone="green">Publié</Pill> : e.submittedAt ? <Pill tone="amber">En validation</Pill> : e.reviewNote ? <Pill tone="red">Refusé</Pill> : <Pill>Brouillon</Pill>}
                  </td>
                  <td className="whitespace-nowrap text-right text-[13px]">
                    {e.published && (
                      <Link href={`/events/${e.slug}`} target="_blank" className="mr-3 font-medium text-slate-500 hover:text-brand">Voir</Link>
                    )}
                    <Link href={`/espace/events/${e.id}`} className="font-semibold text-brand">Modifier</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
