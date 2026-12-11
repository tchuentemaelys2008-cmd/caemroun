import { EmptyState, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { fcfa, formatDateTime } from "@/lib/format";
import { requireOrganizer } from "@/lib/organizer-auth";

export const metadata = { title: "Ventes" };

export default async function OrgOrdersPage() {
  const o = await requireOrganizer();
  const orders = await db.order.findMany({
    where: { status: "PAID", event: { organizerId: o.id } },
    orderBy: { paidAt: "desc" },
    take: 300,
    include: { event: true, tickets: { include: { ticketType: true } } },
  });
  return (
    <div>
      <PageHeader title="Ventes" description="Commandes payées pour vos événements. Les coordonnées des acheteurs restent confidentielles ; le contrôle d'entrée se fait par QR code." />
      <div className="card overflow-x-auto p-0">
        <table className="table-admin">
          <thead>
            <tr><th>Commande</th><th>Acheteur</th><th>Tickets</th><th>Montant</th><th>Commission</th><th>Vous revient</th></tr>
          </thead>
          <tbody>
            {orders.length === 0 && <tr><td colSpan={6}><EmptyState title="Aucune vente pour le moment" /></td></tr>}
            {orders.map((r) => {
              const entered = r.tickets.filter((t) => t.usedAt).length;
              return (
                <tr key={r.id}>
                  <td>
                    <span className="font-semibold">{r.ref}</span>
                    <p className="max-w-[220px] truncate text-[12px] text-slate-500">{r.event.title}</p>
                    <p className="text-[12px] text-slate-500">{r.paidAt ? formatDateTime(r.paidAt) : ""}</p>
                  </td>
                  <td>{r.customerName ?? "—"}</td>
                  <td>
                    {r.tickets.length}
                    <p className="text-[12px] text-slate-500">{entered} entrée{entered > 1 ? "s" : ""} validée{entered > 1 ? "s" : ""}</p>
                  </td>
                  <td className="whitespace-nowrap">{fcfa(r.total)}</td>
                  <td className="whitespace-nowrap text-slate-500">{fcfa(r.commissionAmount)} <span className="text-[11px]">({r.commissionRate ?? 0} %)</span></td>
                  <td className="whitespace-nowrap font-semibold">{fcfa(r.total - r.commissionAmount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
