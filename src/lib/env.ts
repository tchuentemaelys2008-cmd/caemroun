export const APP_URL = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "TikAfrik";
export const RESERVATION_MINUTES = Number(process.env.RESERVATION_MINUTES || 20);
export const PAYMENT_GRACE_MINUTES = Number(process.env.PAYMENT_GRACE_MINUTES || 30);
// Montant minimum accepté par GeniusPay (F CFA)
export const MIN_PAYMENT = 200;
