/** Pictogrammes simplifiés des moyens de paiement (pas de logos officiels). */

export function MobileMoneyLogo() {
  return (
    <svg viewBox="0 0 84 84" width="68" height="68" aria-hidden="true">
      <rect x="0" y="0" width="84" height="42" rx="8" fill="#111" />
      <rect x="0" y="42" width="42" height="42" rx="8" fill="#FFCC00" />
      <rect x="42" y="42" width="42" height="42" rx="8" fill="#0A5CA8" />
      <rect x="0" y="34" width="84" height="16" fill="#111" opacity="0" />
      <path d="M20 12h14v14M34 12 20 26" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M50 30h14V16M64 30 50 16" stroke="#FF7900" strokeWidth="4" fill="none" strokeLinecap="round" />
      <text x="42" y="38.5" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#FF7900" fontFamily="Arial, sans-serif">
        Orange Money
      </text>
      <text x="21" y="66" textAnchor="middle" fontSize="9" fontWeight="800" fill="#111" fontFamily="Arial, sans-serif">
        MTN
      </text>
      <text x="21" y="75" textAnchor="middle" fontSize="6" fontWeight="700" fill="#111" fontFamily="Arial, sans-serif">
        MoMo
      </text>
      <text x="63" y="64" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">
        Moov
      </text>
      <text x="63" y="74" textAnchor="middle" fontSize="6" fontWeight="700" fill="#FFCC00" fontFamily="Arial, sans-serif">
        Africa
      </text>
    </svg>
  );
}

export function CardLogo() {
  return (
    <svg viewBox="0 0 100 70" width="88" height="62" aria-hidden="true">
      <rect x="30" y="2" width="40" height="24" rx="6" fill="#0F8B8D" />
      <text x="50" y="20" textAnchor="middle" fontSize="14" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">
        CB
      </text>
      <circle cx="19" cy="42" r="10" fill="#EB001B" />
      <circle cx="29" cy="42" r="10" fill="#F79E1B" opacity=".9" />
      <text x="24" y="63" textAnchor="middle" fontSize="7" fill="#333" fontFamily="Arial, sans-serif">
        mastercard
      </text>
      <text x="48" y="49" fontSize="18" fontWeight="800" fontStyle="italic" fill="#1A1F71" fontFamily="Arial, sans-serif">
        VISA
      </text>
    </svg>
  );
}
