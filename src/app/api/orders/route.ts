import { NextResponse } from "next/server";
import { z } from "zod";
import { createOrder, OrderError } from "@/lib/orders";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const schema = z.object({
  eventId: z.string().min(1),
  items: z.array(z.object({ ticketTypeId: z.string().min(1), quantity: z.number().int().min(1).max(100) })).min(1).max(20),
  couponCode: z.string().trim().max(40).nullish(),
});

export async function POST(req: Request) {
  if (!rateLimit(`order:${clientIp(req.headers)}`, 10, 10 * 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives, réessayez dans quelques minutes" }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });

  try {
    const order = await createOrder(parsed.data);
    return NextResponse.json({ token: order.token, status: order.status });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("[orders] création impossible", e);
    return NextResponse.json({ error: "Une erreur est survenue, réessayez" }, { status: 500 });
  }
}
