"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, fromLocalInput, slugify } from "@/lib/format";
import { cancelPendingOrder, markOrderPaid, syncOrderPayment } from "@/lib/orders";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { BADGE_COLORS } from "@/lib/badges";
import { isTagKey } from "@/lib/tags";
import { fapshiConfigured, saveSettings } from "@/lib/settings";
import { mailConfigured, sendMail } from "@/lib/mail";
import { SITE_NAME } from "@/lib/env";
import { sendOrderTicketsEmail } from "@/lib/ticket-email";
import { SEO_DESC_MAX } from "@/lib/seo";

/* ───────────── utilitaires ───────────── */

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const checked = (fd: FormData, key: string) => fd.get(key) === "on";
const ids = (fd: FormData, key: string) => fd.getAll(key).map(String).filter(Boolean);

function go(path: string, kind: "ok" | "err", msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);
}

const DUMMY_HASH = "$2a$12$C6UzMDM.H6dfI/f/IKcEeO5S6o6p5C1k6aS3p9m8g5kqV0m5pWk2K";

/* ───────────── connexion ───────────── */

export async function loginAction(formData: FormData) {
  if (!rateLimit(`login:${clientIp(headers())}`, 8, 10 * 60_000)) {
    go("/admin/login", "err", "Trop de tentatives. Réessayez dans 10 minutes.");
  }
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const admin = email ? await db.admin.findUnique({ where: { email } }) : null;
  const valid = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !valid) go("/admin/login", "err", "E-mail ou mot de passe incorrect.");
  await createSession(admin.id, admin.email);
  redirect("/admin");
}

export async function logoutAction() {
  destroySession();
  redirect("/admin/login");
}

/* ───────────── événements ───────────── */

export async function saveEventAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const here = id ? `/admin/events/${id}` : "/admin/events/new";

  const title = str(formData, "title");
  const venue = str(formData, "venue");
  const city = str(formData, "city");
  const organizerName = str(formData, "organizerName");
  const startsAt = fromLocalInput(str(formData, "startsAt"));
  const slug = slugify(str(formData, "slug") || title);
  if (!title || !venue || !city || !organizerName || !startsAt || !slug) {
    go(here, "err", "Titre, date, lieu, ville et organisateur sont obligatoires.");
  }

  // Affiche : fichier envoyé (stocké en base) ou lien
  let posterUrl: string | null = str(formData, "posterUrl") || null;
  const file = formData.get("poster");
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith("image/")) go(here, "err", "L'affiche doit être une image (JPG, PNG, WebP).");
    if (file.size > 3_000_000) go(here, "err", "L'affiche est trop lourde (3 Mo maximum).");
    const media = await db.media.create({ data: { mime: file.type, data: Buffer.from(await file.arrayBuffer()) } });
    posterUrl = `/api/media/${media.id}`;
  }

  const data = {
    title,
    slug,
    startsAt: startsAt!,
    venue,
    city,
    organizerName,
    description: String(formData.get("description") ?? "").trim(),
    conditions: String(formData.get("conditions") ?? "").trim(),
    published: checked(formData, "published"),
    posterUrl,
    seoTitle: str(formData, "seoTitle").slice(0, 120) || null,
    seoDescription: str(formData, "seoDescription").slice(0, 300) || null,
  };
  const badgeIds = ids(formData, "badgeIds");

  let savedId = id;
  try {
    if (id) await db.event.update({ where: { id }, data: { ...data, badges: { set: badgeIds.map((b) => ({ id: b })) } } });
    else savedId = (await db.event.create({ data: { ...data, badges: { connect: badgeIds.map((b) => ({ id: b })) } } })).id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      go(here, "err", "Ce lien (slug) est déjà utilisé par un autre événement.");
    }
    throw e;
  }
  go(`/admin/events/${savedId}`, "ok", id ? "Événement enregistré." : "Événement créé. Ajoutez maintenant les types de tickets.");
}

export async function deleteEventAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const orders = await db.order.count({ where: { eventId: id } });
  if (orders > 0) {
    go(`/admin/events/${id}`, "err", "Cet événement a des commandes : dépubliez-le plutôt que de le supprimer.");
  }
  await db.event.delete({ where: { id } });
  go("/admin/events", "ok", "Événement supprimé.");
}

export async function duplicateEventAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const source = await db.event.findUnique({
    where: { id },
    include: { ticketTypes: { include: { badges: { select: { id: true } } } }, badges: { select: { id: true } } },
  });
  if (!source) go("/admin/events", "err", "Événement introuvable.");

  const baseSlug = `${source.slug}-copie`;
  let slug = baseSlug;
  let suffix = 2;
  while (await db.event.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const copy = await db.event.create({
    data: {
      title: `${source.title} (copie)`,
      slug,
      startsAt: source.startsAt,
      venue: source.venue,
      city: source.city,
      organizerName: source.organizerName,
      description: source.description,
      conditions: source.conditions,
      posterUrl: source.posterUrl,
      seoTitle: source.seoTitle,
      seoDescription: source.seoDescription,
      badges: { connect: source.badges },
      published: false,
    },
  });

  for (const ticket of source.ticketTypes) {
    await db.ticketType.create({
      data: {
        eventId: copy.id,
        name: ticket.name,
        price: ticket.price,
        quantity: ticket.quantity,
        sold: 0,
        reserved: 0,
        details: ticket.details,
        maxPerOrder: ticket.maxPerOrder,
        position: ticket.position,
        active: ticket.active,
        soldOutOverride: false,
        salesStart: ticket.salesStart,
        salesEnd: ticket.salesEnd,
        tag: ticket.tag,
        autoTags: ticket.autoTags,
        badges: { connect: ticket.badges },
      },
    });
  }

  go(`/admin/events/${copy.id}`, "ok", "Événement dupliqué. Modifiez sa date, puis publiez-le.");
}

/* ───────────── types de tickets ───────────── */

const ticketSchema = z.object({
  name: z.string().trim().min(1, "Le nom du ticket est obligatoire").max(60),
  price: z.coerce
    .number()
    .int()
    .min(0)
    .max(10_000_000)
    .refine((p) => p === 0 || p >= 200, "Le prix doit être 0 (gratuit) ou d'au moins 200 F CFA"),
  quantity: z.coerce.number().int().min(0, "Quantité invalide").max(1_000_000),
  maxPerOrder: z.coerce.number().int().min(1).max(100),
  position: z.coerce.number().int().min(0).max(999),
  details: z.string().max(2000),
});

export async function saveTicketTypeAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const eventId = str(formData, "eventId");
  const here = `/admin/events/${eventId}`;

  const parsed = ticketSchema.safeParse({
    name: formData.get("name"),
    price: formData.get("price"),
    quantity: formData.get("quantity"),
    maxPerOrder: formData.get("maxPerOrder") || 10,
    position: formData.get("position") || 0,
    details: String(formData.get("details") ?? "").trim(),
  });
  if (!parsed.success) go(here, "err", parsed.error.issues[0]?.message ?? "Données invalides");
  const d = parsed.data;

  const data = {
    ...d,
    active: checked(formData, "active"),
    soldOutOverride: checked(formData, "soldOutOverride"),
    salesStart: fromLocalInput(str(formData, "salesStart")),
    salesEnd: fromLocalInput(str(formData, "salesEnd")),
    tag: isTagKey(str(formData, "tag")) ? str(formData, "tag") : null,
    autoTags: checked(formData, "autoTags"),
  };
  const badgeIds = ids(formData, "badgeIds").map((b) => ({ id: b }));

  if (id) {
    const current = await db.ticketType.findUnique({ where: { id } });
    if (!current) go(here, "err", "Ticket introuvable.");
    const taken = current.sold + current.reserved;
    if (d.quantity < taken) {
      go(here, "err", `La quantité ne peut pas être inférieure à ${taken} (déjà vendus ou réservés).`);
    }
    await db.ticketType.update({ where: { id }, data: { ...data, badges: { set: badgeIds } } });
    go(here, "ok", `« ${d.name} » enregistré.`);
  }
  await db.ticketType.create({ data: { ...data, eventId, badges: { connect: badgeIds } } });
  go(here, "ok", `« ${d.name} » ajouté.`);
}

export async function deleteTicketTypeAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const eventId = str(formData, "eventId");
  const used = await db.orderItem.count({ where: { ticketTypeId: id } });
  if (used > 0) {
    go(`/admin/events/${eventId}`, "err", "Ce ticket a déjà été commandé : désactivez-le plutôt que de le supprimer.");
  }
  await db.ticketType.delete({ where: { id } });
  go(`/admin/events/${eventId}`, "ok", "Type de ticket supprimé.");
}

/* ───────────── coupons ───────────── */

export async function saveCouponAction(formData: FormData) {
  await requireAdmin();
  const code = str(formData, "code").toUpperCase();
  const type = str(formData, "type") === "FIXED" ? "FIXED" : "PERCENT";
  const value = Number(str(formData, "value"));
  const maxUsesRaw = str(formData, "maxUses");
  const maxUses = maxUsesRaw ? Number(maxUsesRaw) : null;

  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) go("/admin/coupons", "err", "Code : 3 à 30 caractères (lettres, chiffres, - ou _).");
  if (!Number.isInteger(value) || value < 1 || (type === "PERCENT" && value > 100)) {
    go("/admin/coupons", "err", type === "PERCENT" ? "Le pourcentage doit être entre 1 et 100." : "Le montant doit être supérieur à 0.");
  }
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) go("/admin/coupons", "err", "Limite d'utilisations invalide.");

  try {
    await db.coupon.create({
      data: {
        code,
        type,
        value,
        maxUses,
        expiresAt: fromLocalInput(str(formData, "expiresAt")),
        eventId: str(formData, "eventId") || null,
        active: true,
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") go("/admin/coupons", "err", "Ce code existe déjà.");
    throw e;
  }
  go("/admin/coupons", "ok", `Coupon ${code} créé.`);
}

export async function toggleCouponAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const c = await db.coupon.findUnique({ where: { id } });
  if (c) await db.coupon.update({ where: { id }, data: { active: !c.active } });
  redirect("/admin/coupons");
}

export async function deleteCouponAction(formData: FormData) {
  await requireAdmin();
  await db.coupon.delete({ where: { id: str(formData, "id") } });
  go("/admin/coupons", "ok", "Coupon supprimé.");
}

/* ───────────── commandes ───────────── */

export async function recheckPaymentAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  await syncOrderPayment(id);
  go(`/admin/orders/${id}`, "ok", "Paiement vérifié auprès du prestataire de paiement.");
}

export async function markPaidAction(formData: FormData) {
  const session = await requireAdmin();
  const id = str(formData, "id");
  const r = await markOrderPaid(id, { note: `Marquée payée manuellement par ${session.email} le ${formatDateTime(new Date())}.` });
  if (r.refundRequired) go(`/admin/orders/${id}`, "err", "Plus assez de places : la commande est passée en « À rembourser ».");
  go(`/admin/orders/${id}`, "ok", "Commande marquée comme payée, tickets générés.");
}

export async function cancelOrderAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  await cancelPendingOrder(id);
  go(`/admin/orders/${id}`, "ok", "Commande annulée, places remises en vente.");
}

/* ───────────── contrôle d'entrée ───────────── */

export type CheckinResult = {
  ok: boolean;
  message: string;
  ticket?: { code: string; type: string; event: string; holder: string | null; usedAt?: string };
};

export async function checkInAction(codeRaw: string): Promise<CheckinResult> {
  await requireAdmin();
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { ok: false, message: "Saisissez ou scannez un code" };

  const t = await db.ticket.findUnique({
    where: { code },
    include: { ticketType: true, order: { include: { event: true } } },
  });
  if (!t) return { ok: false, message: "Ticket inconnu" };

  const info = { code: t.code, type: t.ticketType.name, event: t.order.event.title, holder: t.order.customerName };
  if (t.usedAt) return { ok: false, message: "Ticket DÉJÀ UTILISÉ", ticket: { ...info, usedAt: formatDateTime(t.usedAt) } };

  const res = await db.ticket.updateMany({ where: { id: t.id, usedAt: null }, data: { usedAt: new Date() } });
  if (res.count === 0) return { ok: false, message: "Ticket DÉJÀ UTILISÉ", ticket: info };
  return { ok: true, message: "Ticket valide : entrée autorisée", ticket: info };
}

/* ───────────── badges ───────────── */

export async function saveBadgeAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const label = str(formData, "label");
  const color = str(formData, "color");
  const position = Number(str(formData, "position") || 0);
  if (!label || label.length > 30) go("/admin/badges", "err", "Le texte du badge est obligatoire (30 caractères maximum).");
  if (!(color in BADGE_COLORS)) go("/admin/badges", "err", "Couleur invalide.");
  const data = { label, color, position: Number.isInteger(position) && position >= 0 ? position : 0, active: id ? checked(formData, "active") : true };
  if (id) await db.badge.update({ where: { id }, data });
  else await db.badge.create({ data });
  go("/admin/badges", "ok", id ? `Badge « ${label} » enregistré.` : `Badge « ${label} » créé. Vous pouvez l'attribuer à un événement ou à un ticket.`);
}

export async function deleteBadgeAction(formData: FormData) {
  await requireAdmin();
  await db.badge.delete({ where: { id: str(formData, "id") } });
  go("/admin/badges", "ok", "Badge supprimé (retiré de tous les événements et tickets).");
}

/* ───────────── paramètres ───────────── */

export async function savePaymentSettingsAction(formData: FormData) {
  await requireAdmin();
  const here = "/admin/settings/payments";
  const geniuspay = checked(formData, "geniuspay_enabled");
  const fapshi = checked(formData, "fapshi_enabled");
  const mode = str(formData, "fapshi_mode") === "live" ? "live" : "sandbox";

  if (fapshi && !fapshiConfigured()) {
    go(here, "err", "Fapshi ne peut pas être activé : ajoutez FAPSHI_API_USER et FAPSHI_API_KEY dans les variables d'environnement, puis redéployez.");
  }
  await saveSettings({
    geniuspay_enabled: geniuspay ? "true" : "false",
    fapshi_enabled: fapshi ? "true" : "false",
    fapshi_mode: mode,
  });
  if (!geniuspay && !fapshi) go(here, "ok", "Réglages enregistrés. Attention : aucun moyen de paiement n'est actif, les clients ne peuvent plus payer.");
  go(here, "ok", "Réglages de paiement enregistrés.");
}

export async function saveSeoSettingsAction(formData: FormData) {
  await requireAdmin();
  const description = str(formData, "site_description").slice(0, SEO_DESC_MAX * 2);
  if (description.length < 50) go("/admin/settings/seo", "err", "La description du site doit faire au moins 50 caractères.");
  await saveSettings({
    site_description: description,
    site_keywords: str(formData, "site_keywords").slice(0, 300),
    site_og_image: str(formData, "site_og_image").slice(0, 500),
    google_verification: str(formData, "google_verification").slice(0, 200),
  });
  go("/admin/settings/seo", "ok", "Réglages SEO enregistrés.");
}

/* ───────────── e-mails ───────────── */

export async function resendTicketsEmailAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  try {
    await sendOrderTicketsEmail(id, { force: true });
  } catch (e) {
    console.error("[mail] renvoi impossible", e);
    go(`/admin/orders/${id}`, "err", e instanceof Error ? `E-mail non envoyé : ${e.message}` : "E-mail non envoyé.");
  }
  go(`/admin/orders/${id}`, "ok", "E-mail des tickets envoyé au client.");
}

export async function sendTestEmailAction(formData: FormData) {
  await requireAdmin();
  const here = "/admin/settings/email";
  const to = str(formData, "to");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) go(here, "err", "Adresse e-mail invalide.");
  if (!mailConfigured()) go(here, "err", "Variables SMTP_HOST, SMTP_USER et SMTP_PASS manquantes.");
  try {
    await sendMail({
      to,
      subject: `Test d'envoi — ${SITE_NAME}`,
      text: `Cet e-mail confirme que l'envoi depuis ${SITE_NAME} fonctionne.`,
      html: `<p style="font-family:Arial,sans-serif;font-size:15px">Cet e-mail confirme que l'envoi depuis <strong>${SITE_NAME}</strong> fonctionne ✓</p>`,
    });
  } catch (e) {
    console.error("[mail] test impossible", e);
    go(here, "err", `Échec de l'envoi : ${e instanceof Error ? e.message : "erreur inconnue"}`);
  }
  go(here, "ok", `E-mail de test envoyé à ${to}.`);
}
