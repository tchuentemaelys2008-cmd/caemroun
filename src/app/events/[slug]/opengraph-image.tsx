import { ImageResponse } from "next/og";
import { db } from "@/lib/db";
import { fcfa, formatEventDate } from "@/lib/format";
import { truncate } from "@/lib/seo";

export const alt = "Affiche de l'événement";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

// Satori (le moteur d'image) lit PNG, JPEG et GIF ; pas WebP.
const OK = /^image\/(png|jpe?g|gif)$/i;

/** Affiche → data URL (les liens relatifs /api/media/… ne sont pas lisibles par le générateur d'image). */
async function posterData(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    if (url.startsWith("/api/media/")) {
      const m = await db.media.findUnique({ where: { id: url.split("/").pop() ?? "" } });
      if (!m || !OK.test(m.mime) || m.data.length > 4_000_000) return null;
      return `data:${m.mime};base64,${Buffer.from(m.data).toString("base64")}`;
    }
    if (/^https:\/\//i.test(url)) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
      const mime = (res.headers.get("content-type") || "").split(";")[0];
      if (!res.ok || !OK.test(mime)) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 4_000_000) return null;
      return `data:${mime};base64,${buf.toString("base64")}`;
    }
  } catch {
    /* affiche illisible : on génère l'image sans elle */
  }
  return null;
}

export default async function Image({ params }: { params: { slug: string } }) {
  const e = await db.event.findUnique({ where: { slug: params.slug }, include: { ticketTypes: { where: { active: true } } } });
  const visible = !!e && e.published;
  const poster = visible ? await posterData(e.posterUrl) : null;
  const prices = visible ? e.ticketTypes.filter((t) => t.price > 0).map((t) => t.price) : [];
  const from = prices.length ? Math.min(...prices) : null;

  const title = visible ? truncate(e.title, 70) : "TikAfrik";
  const titleSize = title.length > 40 ? 46 : title.length > 24 ? 54 : 70;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #5c0b19 0%, #3b0711 55%, #1c0308 100%)",
          color: "#fff",
        }}
      >
        {poster && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 500, height: 630, padding: 40 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={poster} alt="" style={{ maxWidth: 420, maxHeight: 550, objectFit: "contain", borderRadius: 24, boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }} />
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: poster ? "64px 64px 64px 24px" : 72 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 52, height: 52, borderRadius: 14, background: "#dc3330", fontSize: 32 }}>T</div>
            <div style={{ display: "flex", marginLeft: 14, fontSize: 36 }}>TikAfrik</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: titleSize, lineHeight: 1.08 }}>{title}</div>
            {visible && (
              <div style={{ display: "flex", flexDirection: "column", marginTop: 22, fontSize: 28, color: "#f1c9cd" }}>
                <div style={{ display: "flex" }}>{formatEventDate(e.startsAt)}</div>
                <div style={{ display: "flex", marginTop: 8 }}>{truncate(`${e.venue}, ${e.city.split(",")[0].trim()}`, 46)}</div>
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {from !== null ? (
              <div style={{ display: "flex", padding: "14px 28px", borderRadius: 999, background: "#dc3330", fontSize: 30 }}>À partir de {fcfa(from)}</div>
            ) : (
              <div style={{ display: "flex", padding: "14px 28px", borderRadius: 999, background: "#dc3330", fontSize: 30 }}>Réservez vos tickets</div>
            )}
            <div style={{ display: "flex", fontSize: 28, color: "#f1c9cd" }}>tikafrik.store</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
