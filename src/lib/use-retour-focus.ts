"use client";

import { useRef } from "react";

/**
 * Rend le focus à l'élément qui l'avait à l'ouverture d'un dialogue Radix.
 * Radix ne le rend qu'à un Dialog.Trigger : nos tiroirs ouverts par l'état ou l'URL (?commande=)
 * n'en ont pas, et le focus tombait sur <body> à la fermeture.
 */
export function useRetourFocus() {
  const origine = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: () => {
      const actif = document.activeElement;
      origine.current = actif instanceof HTMLElement && actif !== document.body ? actif : null;
    },
    onCloseAutoFocus: (e: Event) => {
      const el = origine.current;
      if (!el?.isConnected) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
    },
  };
}
