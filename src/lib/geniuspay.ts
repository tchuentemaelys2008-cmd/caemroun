import { createHmac, timingSafeEqual } from "crypto";

/**
 * Client du service de paiement (hébergé sur Railway).
 * Le site n'appelle plus GeniusPay directement : les clés GeniusPay
 * restent uniquement sur Railway.
 */

export class GpError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status = 500, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type GpPayment = {
  id?: number;
  reference: string;
  status: string;
  amount: number;
  currency?: string;
  checkout_url?: string | null;
  payment_url?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type GpCreateBody = {
  amount: number;
  currency?: string;
  payment_method?: string;
  description?: string;
  customer?: { name?: string; email?: string; phone?: string; country?: string };
  success_url?: string;
  error_url?: string;
  metadata?: Record<string, string | number>;
};

const serviceUrl = () => (process.env.PAYMENT_SERVICE_URL || "").replace(/\/$/, "");

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const base = serviceUrl();
  const secret = process.env.PAYMENT_SERVICE_SECRET;
  if (!base || !secret) {
    throw new GpError("Le paiement n'est pas encore configuré (service de paiement manquant)", 500, "NOT_CONFIGURED");
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25_000);
  try {
    const res = await fetch(base + path, {
      ...init,
      headers: { "x-service-secret": secret, "Content-Type": "application/json", Accept: "application/json" },
      signal: ctrl.signal,
      cache: "no-store",
    });
    const text = await res.text();
    let json: { success?: boolean; data?: T; error?: { code?: string; message?: string } } | null = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* réponse non JSON */
    }
    if (!res.ok || !json || json.success === false || json.data === undefined) {
      throw new GpError(json?.error?.message || `Erreur du service de paiement (${res.status})`, res.status, json?.error?.code);
    }
    return json.data;
  } catch (e) {
    if (e instanceof GpError) throw e;
    throw new GpError("Le service de paiement est injoignable, réessayez dans un instant", 502, "NETWORK");
  } finally {
    clearTimeout(timer);
  }
}

export const gpCreatePayment = (body: GpCreateBody) =>
  call<GpPayment>("/payments", { method: "POST", body: JSON.stringify(body) });

export const gpGetPayment = (reference: string) => call<GpPayment>(`/payments/${encodeURIComponent(reference)}`);

/**
 * Vérifie qu'un webhook vient bien du service Railway :
 * HMAC-SHA256( timestamp + "." + corps_brut , PAYMENT_SERVICE_SECRET ), moins de 5 minutes.
 */
export function verifyInternalWebhook(rawBody: string, signature: string | null, timestamp: string | null) {
  const secret = process.env.PAYMENT_SERVICE_SECRET;
  if (!secret || !signature || !timestamp) return false;

  let ts = Number(timestamp);
  if (!Number.isFinite(ts)) return false;
  if (ts > 1e12) ts = ts / 1000;
  if (Math.abs(Date.now() / 1000 - ts) > 300) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature.trim());
  return a.length === b.length && timingSafeEqual(a, b);
}
