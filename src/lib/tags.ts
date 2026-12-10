/**
 * Étiquettes d'un pass. Deux sources :
 *  - manuelle : l'admin choisit une étiquette sur le ticket (champ `tag`)
 *  - automatique : « Plus demandé » pour le pass le plus vendu (désactivable par ticket avec `autoTags`)
 * (« Places limitées » / « Bientôt épuisé » / « Sold out » restent calculés à part, d'après le stock restant.)
 */
export const TAGS = {
  recommended: { label: "Fortement recommandé", chip: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  popular: { label: "Plus demandé", chip: "bg-orange-50 text-orange-700 ring-orange-200" },
  best: { label: "Meilleure offre", chip: "bg-blue-50 text-blue-700 ring-blue-200" },
} as const;

export type TagKey = keyof typeof TAGS;
export const isTagKey = (v: string | null | undefined): v is TagKey => !!v && v in TAGS;

type T = { id: string; tag: string | null; autoTags: boolean; sold: number; quantity: number };

export function ticketTags(t: T, siblings: T[]): TagKey[] {
  const out: TagKey[] = [];
  if (isTagKey(t.tag)) out.push(t.tag);
  if (t.autoTags && !out.includes("popular") && t.quantity > 0) {
    const ratio = (x: T) => (x.quantity > 0 ? x.sold / x.quantity : 0);
    const best = siblings.reduce((m, x) => (ratio(x) > ratio(m) ? x : m), siblings[0]);
    // le pass le plus vendu, s'il a déjà de vraies ventes (au moins 5 tickets et 20 %)
    if (best && best.id === t.id && t.sold >= 5 && ratio(t) >= 0.2) out.push("popular");
  }
  return out;
}
