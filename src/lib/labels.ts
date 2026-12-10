import type { OrderStatus } from "@prisma/client";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: "amber" | "green" | "gray" | "red"; className: string }> = {
  PENDING: { label: "En attente", tone: "amber", className: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200" },
  PAID: { label: "Payée", tone: "green", className: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200" },
  EXPIRED: { label: "Expirée", tone: "gray", className: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200" },
  CANCELLED: { label: "Annulée", tone: "gray", className: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200" },
  REFUND_REQUIRED: { label: "À rembourser", tone: "red", className: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200" },
};

export const PROVIDER_LABEL: Record<string, string> = { geniuspay: "GeniusPay", fapshi: "Fapshi" };
