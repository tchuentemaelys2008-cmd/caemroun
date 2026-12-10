"use client";

import { useEffect, useRef, useState } from "react";
import { pad2 } from "@/lib/format";

/**
 * Compte à rebours basé sur le nombre de secondes restantes calculé par le serveur
 * (évite les écarts si l'horloge du téléphone est fausse).
 */
export function Countdown({ secondsLeft, onExpire }: { secondsLeft: number; onExpire?: () => void }) {
  const endRef = useRef<number | null>(null);
  const [left, setLeft] = useState(secondsLeft);

  useEffect(() => {
    endRef.current = Date.now() + secondsLeft * 1000;
    const tick = () => {
      const s = Math.max(0, Math.round(((endRef.current ?? 0) - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(id);
        onExpire?.();
      }
    };
    const id = setInterval(tick, 1000);
    tick();
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  return (
    <span>
      {pad2(Math.floor(left / 60))}:{pad2(left % 60)}
    </span>
  );
}
