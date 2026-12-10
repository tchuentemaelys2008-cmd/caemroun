"use client";

import type { ButtonHTMLAttributes } from "react";

/** Bouton de formulaire qui demande confirmation avant d'envoyer. */
export function ConfirmButton({
  message,
  children,
  ...props
}: { message: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
