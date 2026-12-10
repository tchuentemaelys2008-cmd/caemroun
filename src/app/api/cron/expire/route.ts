import { NextResponse } from "next/server";
import { releaseExpiredOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

// Optionnel : la libération des places expirées se fait déjà à chaque visite.
// Appeler cette route depuis un cron : Authorization: Bearer <CRON_SECRET>
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const released = await releaseExpiredOrders(500);
  return NextResponse.json({ released });
}
