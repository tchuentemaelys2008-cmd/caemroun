import { badgeColor, type PublicBadge } from "@/lib/badges";

/** Petit badge promotionnel affiché sur le site public (« Promo spéciale »…) */
export function BadgeChip({ badge, size = "md" }: { badge: PublicBadge; size?: "sm" | "md" }) {
  const c = badgeColor(badge.color);
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full font-bold ${c.chip} ${
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-[12px]"
      }`}
    >
      {badge.label}
    </span>
  );
}

export function BadgeRow({ badges, size, className = "" }: { badges: PublicBadge[]; size?: "sm" | "md"; className?: string }) {
  if (badges.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {badges.map((b) => (
        <BadgeChip key={b.id} badge={b} size={size} />
      ))}
    </div>
  );
}
