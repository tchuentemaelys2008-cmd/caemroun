import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { APP_URL, PAYMENT_GRACE_MINUTES } from "@/lib/env";
import { findCountry, normalizePhone } from "@/lib/countries";
import { fapshiInitiate, FapshiError } from "@/lib/fapshi";
import { gpCreatePayment, GpError, type GpCreateBody, type GpPayment } from "@/lib/geniuspay";
import { releaseExpiredOrders } from "@/lib/orders";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { enabledProviders } from "@/lib/settings";

export const dynamic = "force-dynamic";

const schema = z.object({
  country: z.string().length(2),
  method: z.enum(["mobile_money", "card"]),
  name: z.string().trim().min(2, "Entrez votre nom").max(80),
  email: z.string().trim().email("Adresse e-mail invalide").max(120),
  phone: z.string().trim().min(6, "Numéro invalide").max(25),
  provider: z.enum(["geniuspay", "fapshi"]).optional(),
});

export async function POST(req: Request, { params }: { params: { token: string } }) {
  if (!rateLimit(`pay:${clientIp(req.headers)}`, 15, 10 * 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives, réessayez dans quelques minutes" }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Requête invalide" }, { status: 400 });
  }
  const data = parsed.data;

  const order = await db.order.findUnique({
    where: { token: params.token },
    include: { event: true, items: true },
  });
  if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  if (order.status === "PAID") return NextResponse.json({ url: `${APP_URL}/orders/${order.token}` });
  if (order.status !== "PENDING") {
    return NextResponse.json({ error: "Cette commande a expiré. Recommencez votre sélection." }, { status: 410 });
  }
  if (order.expiresAt < new Date()) {
    await releaseExpiredOrders();
    return NextResponse.json({ error: "Le temps est écoulé. Recommencez votre sélection." }, { status: 410 });
  }
  if (order.total <= 0) return NextResponse.json({ error: "Rien à payer pour cette commande" }, { status: 400 });

  const country = findCountry(data.country);
  const phone = country ? normalizePhone(data.phone, country.dial) : null;
  if (!country || !phone) return NextResponse.json({ error: "Numéro de téléphone invalide" }, { status: 400 });

  // Prestataire : uniquement ceux que l'admin a activés (Fapshi reste coupé tant qu'il n'est pas activé)
  const providers = await enabledProviders();
  const provider = data.provider ?? (providers.geniuspay ? "geniuspay" : providers.fapshi ? "fapshi" : null);
  if (!provider || !providers[provider]) {
    return NextResponse.json({ error: "Ce moyen de paiement n'est pas disponible pour le moment." }, { status: 503 });
  }
  if (provider === "fapshi") {
    if (country.code !== "CM") {
      return NextResponse.json({ error: "Fapshi est disponible uniquement au Cameroun." }, { status: 400 });
    }
    if (data.method === "card") {
      return NextResponse.json({ error: "Fapshi accepte MTN Mobile Money et Orange Money uniquement." }, { status: 400 });
    }
  }

  // On laisse le temps de valider le paiement sur le téléphone sans perdre les places
  const hold = new Date(Date.now() + PAYMENT_GRACE_MINUTES * 60_000);
  await db.order.updateMany({
    where: { id: order.id, status: "PENDING", expiresAt: { lt: hold } },
    data: { expiresAt: hold },
  });
  await db.order.update({
    where: { id: order.id },
    data: { customerName: data.name, customerEmail: data.email, customerPhone: phone, country: country.code },
  });

  const qty = order.items.reduce((s, i) => s + i.quantity, 0);
  const base: GpCreateBody = {
    amount: order.total,
    description: `${order.event.title} - ${qty} ticket${qty > 1 ? "s" : ""}`.slice(0, 500),
    customer: { name: data.name, email: data.email, phone, country: country.code },
    success_url: `${APP_URL}/orders/${order.token}?payment=success`,
    error_url: `${APP_URL}/orders/${order.token}?payment=failed`,
    metadata: { order_token: order.token, order_ref: order.ref, event: order.event.slug },
  };

  if (provider === "fapshi") {
    try {
      const fp = await fapshiInitiate({
        amount: order.total,
        email: data.email,
        redirectUrl: `${APP_URL}/orders/${order.token}?payment=success`,
        externalId: order.ref,
        message: base.description,
      });
      await db.payment.create({
        data: { orderId: order.id, reference: fp.transId, provider: "fapshi", method: "mobile_money", amount: order.total, status: "created" },
      });
      return NextResponse.json({ url: fp.link, reference: fp.transId });
    } catch (e) {
      console.error("[fapshi] création du paiement impossible", e);
      const msg = e instanceof FapshiError && e.status < 500 ? e.message : "Impossible de lancer le paiement Fapshi, réessayez";
      return NextResponse.json({ error: msg }, { status: 502 });
    }
  }

  // Mobile Money → PawaPay (opérateur détecté depuis le numéro) ; carte → "card".
  // Si le pays n'est pas couvert ou si la méthode directe échoue, on retombe sur la page de paiement GeniusPay.
  const forceCheckout = process.env.GENIUSPAY_FORCE_CHECKOUT === "true";
  const direct = forceCheckout ? null : data.method === "card" ? "card" : country.pawapay ? "pawapay" : null;

  let gp: GpPayment;
  let used = direct ?? "checkout";
  try {
    gp = await gpCreatePayment(direct ? { ...base, payment_method: direct } : base);
  } catch (e) {
    if (direct && !(e instanceof GpError && e.code === "NOT_CONFIGURED")) {
      console.error("[geniuspay] méthode directe refusée, repli sur la page de paiement", e);
      try {
        gp = await gpCreatePayment(base);
        used = "checkout";
      } catch (e2) {
        return failure(e2);
      }
    } else {
      return failure(e);
    }
  }

  await db.payment.create({
    data: { orderId: order.id, reference: gp.reference, provider: "geniuspay", method: used, amount: order.total, status: gp.status || "pending" },
  });

  const url = gp.checkout_url || gp.payment_url || null;
  return NextResponse.json({ url, reference: gp.reference });
}

function failure(e: unknown) {
  console.error("[geniuspay] création du paiement impossible", e);
  if (e instanceof GpError && (e.status === 401 || e.status === 403)) {
    return NextResponse.json(
      { error: "Paiement refusé : les clés GeniusPay sont invalides ou non autorisées. Vérifiez les clés API et le mode sandbox/production dans Vercel." },
      { status: 502 },
    );
  }
  const message = e instanceof GpError ? e.message : "Impossible de lancer le paiement, réessayez";
  return NextResponse.json({ error: message }, { status: 502 });
}
