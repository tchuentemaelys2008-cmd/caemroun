import { getSettings } from "./settings";

/**
 * Client Fapshi (https://docs.fapshi.com).
 * - POST /initiate-pay        → crée un lien de paiement (page hébergée Fapshi : MTN MoMo / Orange Money)
 * - GET  /payment-status/{id} → statut d'une transaction : CREATED | PENDING | SUCCESSFUL | FAILED | EXPIRED
 * Authentification : en-têtes `apiuser` et `apikey`. Montant minimum : 100 F CFA.
 */

export class FapshiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status = 500, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type FapshiPayment = {
  transId: string;
  status: string;
  amount?: number;
  externalId?: string | null;
  medium?: string | null;
  link?: string | null;
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const user = process.env.FAPSHI_API_USER;
  const key = process.env.FAPSHI_API_KEY;
  if (!user || !key) throw new FapshiError("Fapshi n'est pas configuré (clés manquantes)", 500, "NOT_CONFIGURED");

  const settings = await getSettings();
  const base = settings.fapshi_mode === "live" ? "https://live.fapshi.com" : "https://sandbox.fapshi.com";

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(base + path, {
      ...init,
      headers: { apiuser: user, apikey: key, "Content-Type": "application/json", Accept: "application/json" },
      signal: ctrl.signal,
      cache: "no-store",
    });
    const text = await res.text();
    let json: (Record<string, unknown> & { message?: string }) | null = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* réponse non JSON */
    }
    if (!res.ok || !json) {
      throw new FapshiError(json?.message || `Erreur Fapshi (${res.status})`, res.status);
    }
    return json as T;
  } catch (e) {
    if (e instanceof FapshiError) throw e;
    throw new FapshiError("Fapshi est injoignable, réessayez dans un instant", 502, "NETWORK");
  } finally {
    clearTimeout(timer);
  }
}

export type FapshiInitBody = {
  amount: number;
  email: string;
  redirectUrl: string;
  externalId: string;
  message?: string;
};

export async function fapshiInitiate(body: FapshiInitBody) {
  const out = await call<{ link?: string; transId?: string }>("/initiate-pay", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!out.link || !out.transId) throw new FapshiError("Réponse Fapshi incomplète", 502);
  return { link: out.link, transId: out.transId };
}

export const fapshiGetStatus = (transId: string) =>
  call<FapshiPayment>(`/payment-status/${encodeURIComponent(transId)}`);
