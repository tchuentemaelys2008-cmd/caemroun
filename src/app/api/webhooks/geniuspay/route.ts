import { NextResponse } from "next/server";
import { verifyInternalWebhook } from "@/lib/geniuspay";
import { applyGatewayStatus } from "@/lib/orders";

export const dynamic = "force-dynamic";

type WebhookPayload = {
  event?: string;
  data?: {
    reference?: string;
    amount?: number | string;
    status?: string;
    metadata?: Record<string, unknown> | null;
  };
};

const EVENT_STATUS: Record<string, string> = {
  "payment.success": "completed",
  "payment.failed": "failed",
  "payment.cancelled": "cancelled",
  "payment.expired": "expired",
  "payment.refunded": "refunded",
};

export async function POST(req: Request) {
  const raw = await req.text(); // corps brut : indispensable pour la signature
  const ok = verifyInternalWebhook(raw, req.headers.get("x-internal-signature"), req.headers.get("x-internal-timestamp"));
  if (!ok) return NextResponse.json({ error: "Signature invalide" }, { status: 401 });

  let payload: WebhookPayload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }

  const event = payload.event ?? req.headers.get("x-webhook-event") ?? "";
  const status = EVENT_STATUS[event];
  const reference = payload.data?.reference;
  if (!status || !reference) return NextResponse.json({ received: true, ignored: true });

  try {
    const token = typeof payload.data?.metadata?.order_token === "string" ? payload.data.metadata.order_token : null;
    const amount = payload.data?.amount != null ? Number(payload.data.amount) : null;
    await applyGatewayStatus(reference, status, amount, token);
    return NextResponse.json({ received: true });
  } catch (e) {
    console.error("[webhook geniuspay] traitement impossible", e);
    return NextResponse.json({ error: "Erreur de traitement" }, { status: 500 }); // GeniusPay réessaiera
  }
}
