import Link from "next/link";
import { badgeColor } from "@/lib/badges";

type B = { id: string; label: string; color: string; active: boolean };

/** Cases à cocher stylées : un clic pour attribuer un badge à un événement ou à un ticket. */
export function BadgePicker({ badges, selected = [] }: { badges: B[]; selected?: string[] }) {
  if (badges.length === 0) {
    return (
      <p className="text-[13px] text-slate-500">
        Aucun badge pour l'instant.{" "}
        <Link href="/admin/badges" className="font-semibold text-brand hover:underline">
          Créer un badge
        </Link>
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {badges.map((b) => {
        const c = badgeColor(b.color);
        return (
          <label key={b.id} className="cursor-pointer">
            <input type="checkbox" name="badgeIds" value={b.id} defaultChecked={selected.includes(b.id)} className="peer sr-only" />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-[12px] font-semibold text-slate-600 transition hover:border-slate-400 peer-checked:border-transparent ${c.checked} peer-focus-visible:ring-2 peer-focus-visible:ring-brand ${
                b.active ? "" : "opacity-60"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${c.dot}`} />
              {b.label}
              {!b.active && <span className="text-[10px] font-normal">(masqué)</span>}
            </span>
          </label>
        );
      })}
    </div>
  );
}
