import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { releaseExpiredOrders, syncOrderPayment } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { token: string } }) {
  await releaseExpiredOrders();
  let order = await db.order.findUnique({ where: { token: params.token }, select: { id: true, status: true } });
  if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });

  if (order.status === "PENDING") {
    await syncOrderPayment(order.id); // ne dépend pas uniquement du webhook
    order = (await db.order.findUnique({ where: { id: order.id }, select: { id: true, status: true } }))!;
  }
  const last = await db.payment.findFirst({ where: { orderId: order.id }, orderBy: { createdAt: "desc" }, select: { status: true } });
  return NextResponse.json({ status: order.status, paymentStatus: last?.status ?? null });
}
