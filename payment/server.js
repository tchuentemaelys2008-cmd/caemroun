import http from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";

const PORT = process.env.PORT || 3000;
const GP_BASE = (process.env.GENIUSPAY_BASE_URL || "https://pay.genius.ci/api/v1/merchant").replace(/\/$/, "");
const SERVICE_SECRET = process.env.PAYMENT_SERVICE_SECRET || "";
const APP_URL = (process.env.APP_URL || "").replace(/\/$/, "");

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > 1_000_000) {
        reject(new Error("Corps trop grand"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });

/* ───────── Appel à l'API GeniusPay (la réponse est renvoyée telle quelle) ───────── */
async function callGeniusPay(path, init = {}) {
  const key = process.env.GENIUSPAY_API_KEY;
  const secret = process.env.GENIUSPAY_API_SECRET;
  if (!key || !secret) {
    return {
      status: 500,
      json: { success: false, error: { code: "NOT_CONFIGURED", message: "Clés GeniusPay manquantes sur le service de paiement" } },
    };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const r = await fetch(GP_BASE + path, {
      ...init,
      headers: { "X-API-Key": key, "X-API-Secret": secret, "Content-Type": "application/json", Accept: "application/json" },
      signal: ctrl.signal,
    });
    const text = await r.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      json = { success: false, error: { code: "BAD_RESPONSE", message: `Erreur GeniusPay (${r.status})` } };
    }
    return { status: r.status, json };
  } catch {
    return { status: 502, json: { success: false, error: { code: "NETWORK", message: "GeniusPay est injoignable, réessayez dans un instant" } } };
  } finally {
    clearTimeout(timer);
  }
}

/* ───────── Vérification de la signature envoyée par GeniusPay ───────── */
function verifyGeniusPayWebhook(rawBody, signature, timestamp) {
  const secret = process.env.GENIUSPAY_WEBHOOK_SECRET;
  if (!secret || !signature || !timestamp) return false;
  let ts = Number(timestamp);
  if (!Number.isFinite(ts)) return false;
  if (ts > 1e12) ts = ts / 1000;
  if (Math.abs(Date.now() / 1000 - ts) > 300) return false;

  const candidates = [rawBody];
  try {
    candidates.push(JSON.stringify(JSON.parse(rawBody)));
  } catch {}

  const given = signature.trim().replace(/^sha256=/i, "");
  return candidates.some((body) => {
    const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
    return safeEqual(expected, given);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;

    if (req.method === "GET" && (path === "/" || path === "/health")) {
      return send(res, 200, { ok: true, service: "tikafrik-payment" });
    }

    /* ── Webhook GeniusPay → vérifié ici, puis transmis au site (Vercel) ── */
    if (req.method === "POST" && path === "/webhooks/geniuspay") {
      const raw = await readBody(req);
      const ok = verifyGeniusPayWebhook(raw, req.headers["x-webhook-signature"] ?? null, req.headers["x-webhook-timestamp"] ?? null);
      if (!ok) return send(res, 401, { error: "Signature invalide" });
      if (!APP_URL || !SERVICE_SECRET) return send(res, 500, { error: "APP_URL ou PAYMENT_SERVICE_SECRET manquant" });

      const ts = String(Math.floor(Date.now() / 1000));
      const sig = createHmac("sha256", SERVICE_SECRET).update(`${ts}.${raw}`).digest("hex");
      try {
        const r = await fetch(`${APP_URL}/api/webhooks/geniuspay`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-internal-timestamp": ts, "x-internal-signature": sig },
          body: raw,
          signal: AbortSignal.timeout(20_000),
        });
        if (!r.ok) {
          console.error("[webhook] le site a répondu", r.status);
          return send(res, 502, { error: "Le site a refusé le webhook" }); // GeniusPay réessaiera
        }
        return send(res, 200, { received: true });
      } catch (e) {
        console.error("[webhook] site injoignable", e);
        return send(res, 502, { error: "Site injoignable" });
      }
    }

    /* ── Routes appelées par le site : protégées par le secret partagé ── */
    if (path === "/payments" || path.startsWith("/payments/")) {
      if (!SERVICE_SECRET || !safeEqual(req.headers["x-service-secret"] ?? "", SERVICE_SECRET)) {
        return send(res, 401, { success: false, error: { code: "UNAUTHORIZED", message: "Non autorisé" } });
      }

      if (req.method === "POST" && path === "/payments") {
        const raw = await readBody(req);
        const out = await callGeniusPay("/payments", { method: "POST", body: raw });
        return send(res, out.status, out.json);
      }
      if (req.method === "GET" && path.startsWith("/payments/")) {
        const reference = path.slice("/payments/".length);
        if (!reference) return send(res, 400, { success: false, error: { message: "Référence manquante" } });
        const out = await callGeniusPay(`/payments/${encodeURIComponent(decodeURIComponent(reference))}`);
        return send(res, out.status, out.json);
      }
    }

    send(res, 404, { error: "Introuvable" });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: "Erreur interne" });
  }
});

server.listen(PORT, () => console.log(`Service de paiement prêt sur le port ${PORT}`));
