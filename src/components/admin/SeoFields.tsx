"use client";

import { useEffect, useState } from "react";

const TITLE_MAX = 60;
const DESC_MAX = 160;

function Counter({ value, max }: { value: number; max: number }) {
  const over = value > max;
  return <span className={`text-[11px] ${over ? "font-semibold text-red-600" : "text-slate-400"}`}>{value}/{max}</span>;
}

/** Titre et description pour Google, avec compteurs et aperçu du résultat de recherche. */
export function SeoFields({
  defaultTitle,
  defaultDescription,
  siteUrl,
  siteName,
}: {
  defaultTitle: string;
  defaultDescription: string;
  siteUrl: string;
  siteName: string;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [desc, setDesc] = useState(defaultDescription);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDesc, setEventDesc] = useState("");
  const [slug, setSlug] = useState("");

  // lit le titre, la description et le lien de l'événement saisis plus haut dans le formulaire
  useEffect(() => {
    const get = (id: string) => document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;
    const t = get("title");
    const d = get("description");
    const s = get("slug");
    const sync = () => {
      setEventTitle(t?.value ?? "");
      setEventDesc(d?.value ?? "");
      setSlug(s?.value ?? "");
    };
    sync();
    [t, d, s].forEach((el) => el?.addEventListener("input", sync));
    return () => [t, d, s].forEach((el) => el?.removeEventListener("input", sync));
  }, []);

  const shownTitle = (title || eventTitle || "Titre de l'événement").slice(0, 70);
  const shownDesc = (desc || eventDesc || "La description de l'événement apparaîtra ici.").replace(/\s+/g, " ").slice(0, DESC_MAX);
  const path = slug || eventTitle.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="seoTitle">Titre Google (optionnel)</label>
          <Counter value={title.length} max={TITLE_MAX} />
        </div>
        <input
          id="seoTitle"
          name="seoTitle"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="input"
          placeholder="Par défaut : titre de l'événement + ville"
        />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="seoDescription">Description Google (optionnelle)</label>
          <Counter value={desc.length} max={DESC_MAX} />
        </div>
        <textarea
          id="seoDescription"
          name="seoDescription"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          rows={3}
          className="input"
          placeholder="Par défaut : le début de la description de l'événement"
        />
        <p className="hint">Entre 70 et 160 caractères : dites qui, quand, où, et pourquoi venir.</p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4" aria-label="Aperçu du résultat Google">
        <p className="mb-2 text-[11px] font-medium text-slate-500">Aperçu dans Google</p>
        <p className="truncate text-[12px] text-slate-600">
          {siteUrl.replace(/^https?:\/\//, "")} › events › {path || "…"}
        </p>
        <p className="mt-0.5 truncate font-sans text-[17px] leading-snug text-[#1a0dab]">
          {shownTitle} | {siteName}
        </p>
        <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-slate-600">{shownDesc}</p>
      </div>
    </div>
  );
}
