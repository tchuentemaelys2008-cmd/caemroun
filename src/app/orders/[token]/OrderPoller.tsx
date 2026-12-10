"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Interroge le serveur toutes les 4 s tant que la commande est en attente de paiement. */
export function OrderPoller({ token, silent = false }: { token: string; silent?: boolean }) {
  const router = useRouter();

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let tries = 0;

    const poll = async () => {
      try {
        const res = await fetch(`/api/orders/${token}/status`, { cache: "no-store" });
        const json = await res.json();
        if (json.status !== "PENDING") {
          router.refresh();
          return;
        }
      } catch {
        /* on réessaie */
      }
      tries += 1;
      if (!stopped && tries < 90) timer = setTimeout(poll, 4000);
    };
    timer = setTimeout(poll, silent ? 4000 : 1500);

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [token, router, silent]);

  if (silent) return null;
  return (
    <div>
      <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-brand" aria-hidden />
      <h1 className="mt-5 text-[20px] font-extrabold">Vérification du paiement…</h1>
      <p className="mt-2 text-mute">
        Si une demande de confirmation apparaît sur votre téléphone, validez-la avec votre code secret. Cette page se met à jour toute seule.
      </p>
    </div>
  );
}
