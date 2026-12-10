import { EmptyState, PageHeader, Pill } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Flash } from "@/components/Flash";
import { db } from "@/lib/db";
import { fcfa, formatDateTime } from "@/lib/format";
import { deleteCouponAction, saveCouponAction, toggleCouponAction } from "@/app/admin/actions";

export const metadata = { title: "Coupons" };

export default async function CouponsPage({ searchParams }: { searchParams: { ok?: string; err?: string } }) {
  const [coupons, events] = await Promise.all([
    db.coupon.findMany({ orderBy: { createdAt: "desc" }, include: { event: true } }),
    db.event.findMany({ orderBy: { startsAt: "desc" }, select: { id: true, title: true } }),
  ]);
  return (
    <div className="max-w-4xl">
      <PageHeader title="Coupons de réduction" description="Codes que vos clients saisissent dans leur panier : pourcentage ou montant fixe." />
      <Flash ok={searchParams.ok} err={searchParams.err} />

      <form action={saveCouponAction} className="card mb-6 grid gap-3 sm:grid-cols-6">
        <div className="sm:col-span-2">
          <label className="label">Code</label>
          <input name="code" required placeholder="BIENVENUE10" className="input uppercase" />
        </div>
        <div>
          <label className="label">Type</label>
          <select name="type" className="input">
            <option value="PERCENT">Pourcentage (%)</option>
            <option value="FIXED">Montant (F CFA)</option>
          </select>
        </div>
        <div>
          <label className="label">Valeur</label>
          <input name="value" type="number" min={1} required className="input" />
        </div>
        <div>
          <label className="label">Utilisations max</label>
          <input name="maxUses" type="number" min={1} placeholder="illimité" className="input" />
        </div>
        <div>
          <label className="label">Expire le</label>
          <input name="expiresAt" type="datetime-local" className="input" />
        </div>
        <div className="sm:col-span-4">
          <label className="label">Événement</label>
          <select name="eventId" className="input">
            <option value="">Tous les événements</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>{e.title}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end sm:col-span-2">
          <button className="btn btn-primary w-full">Créer le coupon</button>
        </div>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="table-admin">
          <thead>
            <tr>
              <th>Code</th>
              <th>Réduction</th>
              <th>Utilisé</th>
              <th>Portée</th>
              <th>Expire</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {coupons.length === 0 && (
              <tr><td colSpan={6}><EmptyState title="Aucun coupon" /></td></tr>
            )}
            {coupons.map((c) => (
              <tr key={c.id} className={c.active ? "" : "opacity-50"}>
                <td className="font-mono font-semibold">{c.code}</td>
                <td>{c.type === "PERCENT" ? `${c.value} %` : fcfa(c.value)}</td>
                <td>{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                <td>{c.event?.title ?? "Tous"}</td>
                <td className="whitespace-nowrap">{c.expiresAt ? formatDateTime(c.expiresAt) : "—"}</td>
                <td className="whitespace-nowrap text-right text-[13px]">
                  <form action={toggleCouponAction} className="inline">
                    <input type="hidden" name="id" value={c.id} />
                    <button className="mr-4 font-semibold text-brand">{c.active ? "Désactiver" : "Activer"}</button>
                  </form>
                  <form action={deleteCouponAction} className="inline">
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmButton message={`Supprimer le coupon ${c.code} ?`} className="font-semibold text-red-700">Supprimer</ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
