import { NextResponse } from "next/server";
import { z } from "zod";
import { OrderError, priceOrder } from "@/lib/orders";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const schema = z.object({
  eventId: z.string().min(1),
  code: z.string().trim().min(1).max(40),
  items: z.array(z.object({ ticketTypeId: z.string().min(1), quantity: z.number().int().min(1).max(100) })).min(1).max(20),
});

export async function POST(req: Request) {
  if (!rateLimit(`coupon:${clientIp(req.headers)}`, 20, 10 * 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives, réessayez dans quelques minutes" }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });

  try {
    const { eventId, items, code } = parsed.data;
    const p = await priceOrder({ eventId, items, couponCode: code });
    return NextResponse.json({ code: code.toUpperCase(), discount: p.discount, subtotal: p.subtotal, total: p.total });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "Une erreur est survenue" }, { status: 500 });
  }
}
