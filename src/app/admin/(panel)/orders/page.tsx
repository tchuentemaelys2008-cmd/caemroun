import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { EmptyState, PageHeader, Pill } from "@/components/admin/ui";
import { fcfa, formatDateTime } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/labels";
import { releaseExpiredOrders } from "@/lib/orders";

export const metadata = { title: "Commandes" };
const PAGE_SIZE = 25;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: { status?: string; q?: string; event?: string; page?: string };
}) {
  await releaseExpiredOrders();
  const q = searchParams.q?.trim() ?? "";
  const page = Math.max(1, Number(searchParams.page) || 1);

  const where: Prisma.OrderWhereInput = {};
  if (searchParams.status && searchParams.status in ORDER_STATUS) where.status = searchParams.status as OrderStatus;
  if (searchParams.event) where.eventId = searchParams.event;
  if (q) {
    where.OR = [
      { ref: { contains: q.toUpperCase() } },
      { customerName: { contains: q, mode: "insensitive" } },
      { customerEmail: { contains: q, mode: "insensitive" } },
      { customerPhone: { contains: q.replace(/\s/g, "") } },
    ];
  }

  const [orders, total, events] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { event: true, items: true },
    }),
    db.order.count({ where }),
    db.event.findMany({ orderBy: { startsAt: "desc" }, select: { id: true, title: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (p: number) => {
    const u = new URLSearchParams();
    if (searchParams.status) u.set("status", searchParams.status);
    if (searchParams.event) u.set("event", searchParams.event);
    if (q) u.set("q", q);
    u.set("page", String(p));
    return `/admin/orders?${u}`;
  };

  return (
    <div>
      <PageHeader title="Commandes" description="Suivez les paiements, revérifiez ou validez une commande à la main." />

      <form className="card mb-5 grid gap-3 sm:grid-cols-4">
        <input name="q" defaultValue={q} placeholder="Référence, nom, e-mail, téléphone" className="input sm:col-span-2" />
        <select name="status" defaultValue={searchParams.status ?? ""} className="input">
          <option value="">Tous les statuts</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <select name="event" defaultValue={searchParams.event ?? ""} className="input">
          <option value="">Tous les événements</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>{e.title}</option>
          ))}
        </select>
        <button className="btn btn-primary sm:col-span-4 sm:w-fit">Filtrer</button>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="table-admin">
          <thead>
            <tr>
              <th>Référence</th>
              <th>Événement</th>
              <th>Client</th>
              <th>Tickets</th>
              <th>Total</th>
              <th>Statut</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr><td colSpan={7}><EmptyState title="Aucune commande" /></td></tr>
            )}
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="font-semibold"><Link href={`/admin/orders/${o.id}`} className="text-brand hover:underline">{o.ref}</Link></td>
                <td>{o.event.title}</td>
                <td>{o.customerName ?? "—"}<p className="text-xs text-slate-500">{o.customerPhone ?? ""}</p></td>
                <td>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</td>
                <td className="whitespace-nowrap font-semibold">{fcfa(o.total)}</td>
                <td><Pill tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Pill></td>
                <td className="whitespace-nowrap text-slate-500">{formatDateTime(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-slate-500">{total} commande{total > 1 ? "s" : ""}</span>
        <div className="flex items-center gap-3">
          {page > 1 && <Link href={qs(page - 1)} className="font-bold text-brand">← Précédent</Link>}
          <span>Page {page} / {pages}</span>
          {page < pages && <Link href={qs(page + 1)} className="font-bold text-brand">Suivant →</Link>}
        </div>
      </div>
    </div>
  );
}
