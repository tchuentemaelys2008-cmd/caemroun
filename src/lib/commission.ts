import { db } from "./db";
import { getSettings, type Settings } from "./settings";

/** Taux (en %) applicable à un organisateur : le sien s'il en a un, sinon le taux par défaut. */
export function effectiveRate(organizerRate: number | null | undefined, settings: Pick<Settings, "commission_default">) {
  const fallback = Number(settings.commission_default);
  const rate = organizerRate ?? (Number.isFinite(fallback) ? fallback : 10);
  return Math.min(Math.max(Math.round(rate), 0), 100);
}

export const commissionOf = (total: number, rate: number) => Math.round((total * rate) / 100);

/** Ventes, commission et solde à reverser d'un organisateur (commandes payées uniquement). */
export async function organizerBalance(organizerId: string) {
  const [orders, paid, tickets] = await Promise.all([
    db.order.aggregate({
      where: { status: "PAID", event: { organizerId } },
      _sum: { total: true, commissionAmount: true },
      _count: true,
    }),
    db.payout.aggregate({ where: { organizerId }, _sum: { amount: true } }),
    db.ticket.count({ where: { order: { status: "PAID", event: { organizerId } } } }),
  ]);
  const gross = orders._sum.total ?? 0;
  const commission = orders._sum.commissionAmount ?? 0;
  const net = gross - commission;
  const paidOut = paid._sum.amount ?? 0;
  return { gross, commission, net, paidOut, balance: net - paidOut, orders: orders._count, tickets };
}

export const defaultRate = async () => effectiveRate(null, await getSettings());
