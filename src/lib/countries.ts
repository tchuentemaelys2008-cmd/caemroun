export type Country = {
  code: string;
  name: string;
  dial: string;
  /** Mobile Money via PawaPay disponible (sinon page de paiement GeniusPay) */
  pawapay: boolean;
};

export const COUNTRIES: Country[] = [
  { code: "CM", name: "Cameroun", dial: "237", pawapay: true },
  { code: "CI", name: "Côte d'Ivoire", dial: "225", pawapay: false },
  { code: "SN", name: "Sénégal", dial: "221", pawapay: true },
  { code: "BJ", name: "Bénin", dial: "229", pawapay: true },
  { code: "GA", name: "Gabon", dial: "241", pawapay: true },
  { code: "CG", name: "Congo", dial: "242", pawapay: true },
  { code: "CD", name: "RD Congo", dial: "243", pawapay: true },
  { code: "TG", name: "Togo", dial: "228", pawapay: false },
  { code: "BF", name: "Burkina Faso", dial: "226", pawapay: false },
  { code: "ML", name: "Mali", dial: "223", pawapay: false },
];

export const DEFAULT_COUNTRY = COUNTRIES[0];

export function findCountry(code: string) {
  return COUNTRIES.find((c) => c.code === code.toUpperCase());
}

/** Met un numéro au format international (+237…). Retourne null si invalide. */
export function normalizePhone(raw: string, dial: string): string | null {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) {
    d = d.slice(1);
  } else if (d.startsWith("00")) {
    d = d.slice(2);
  } else {
    d = dial + d.replace(/^0+/, "");
  }
  if (d.length < 9 || d.length > 15) return null;
  return `+${d}`;
}
