"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="rounded-full bg-brand px-5 py-2.5 text-[13px] font-bold text-white hover:bg-brand-dark">
      Imprimer / Enregistrer en PDF
    </button>
  );
}
