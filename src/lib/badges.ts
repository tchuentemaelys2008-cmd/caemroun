/** Couleurs proposées pour les badges (classes complètes pour que Tailwind les détecte). */
export const BADGE_COLORS = {
  red: { label: "Rouge", chip: "bg-red-600 text-white", soft: "bg-red-50 text-red-700 ring-red-200", dot: "bg-red-600", checked: "peer-checked:bg-red-600 peer-checked:text-white" },
  orange: { label: "Orange", chip: "bg-orange-500 text-white", soft: "bg-orange-50 text-orange-700 ring-orange-200", dot: "bg-orange-500", checked: "peer-checked:bg-orange-500 peer-checked:text-white" },
  amber: { label: "Or", chip: "bg-amber-400 text-amber-950", soft: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-400", checked: "peer-checked:bg-amber-400 peer-checked:text-amber-950" },
  green: { label: "Vert", chip: "bg-emerald-600 text-white", soft: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-600", checked: "peer-checked:bg-emerald-600 peer-checked:text-white" },
  blue: { label: "Bleu", chip: "bg-blue-600 text-white", soft: "bg-blue-50 text-blue-700 ring-blue-200", dot: "bg-blue-600", checked: "peer-checked:bg-blue-600 peer-checked:text-white" },
  purple: { label: "Violet", chip: "bg-purple-600 text-white", soft: "bg-purple-50 text-purple-700 ring-purple-200", dot: "bg-purple-600", checked: "peer-checked:bg-purple-600 peer-checked:text-white" },
  pink: { label: "Rose", chip: "bg-pink-600 text-white", soft: "bg-pink-50 text-pink-700 ring-pink-200", dot: "bg-pink-600", checked: "peer-checked:bg-pink-600 peer-checked:text-white" },
  dark: { label: "Noir", chip: "bg-neutral-800 text-white", soft: "bg-neutral-100 text-neutral-700 ring-neutral-300", dot: "bg-neutral-800", checked: "peer-checked:bg-neutral-800 peer-checked:text-white" },
} as const;

export type BadgeColor = keyof typeof BADGE_COLORS;

export const badgeColor = (c: string) => BADGE_COLORS[(c in BADGE_COLORS ? c : "red") as BadgeColor];

/** Ce que le site public reçoit d'un badge */
export type PublicBadge = { id: string; label: string; color: string };

export const toPublicBadges = (list: { id: string; label: string; color: string; active: boolean; position: number }[]): PublicBadge[] =>
  list
    .filter((b) => b.active)
    .sort((a, b) => a.position - b.position)
    .map(({ id, label, color }) => ({ id, label, color }));
