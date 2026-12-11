import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

export const ORG_COOKIE = "tikafrik_org";

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET manquant ou trop court (16 caractères minimum)");
  return new TextEncoder().encode(s);
}

export async function createOrgSession(organizerId: string) {
  const token = await new SignJWT({ role: "organizer" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(organizerId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  cookies().set(ORG_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function destroyOrgSession() {
  cookies().delete(ORG_COOKIE);
}

async function organizerId() {
  const token = cookies().get(ORG_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.role === "organizer" && payload.sub ? String(payload.sub) : null;
  } catch {
    return null;
  }
}

/** Organisateur connecté (relu en base à chaque requête : une suspension prend effet immédiatement). */
export const getOrganizer = cache(async () => {
  const id = await organizerId();
  if (!id) return null;
  return db.organizer.findUnique({ where: { id } });
});

/** À appeler dans chaque page et chaque action de l'espace organisateur. */
export async function requireOrganizer() {
  const o = await getOrganizer();
  if (!o) redirect("/espace/connexion");
  if (o.status === "PENDING") redirect("/espace/connexion?err=" + encodeURIComponent("Votre compte est en cours de validation par notre équipe."));
  if (o.status === "SUSPENDED") redirect("/espace/connexion?err=" + encodeURIComponent("Ce compte est suspendu. Contactez-nous."));
  return o;
}
