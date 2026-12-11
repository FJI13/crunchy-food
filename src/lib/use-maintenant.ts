"use client";

import { useSyncExternalStore } from "react";

let maintenant: Date | null = null;
const abonnes = new Set<() => void>();
let minuterie: ReturnType<typeof setInterval> | undefined;

function abonner(cb: () => void) {
  abonnes.add(cb);
  if (!minuterie) {
    maintenant = new Date();
    minuterie = setInterval(() => {
      maintenant = new Date();
      abonnes.forEach((f) => f());
    }, 30_000);
    queueMicrotask(() => abonnes.forEach((f) => f()));
  }
  return () => {
    abonnes.delete(cb);
    if (!abonnes.size) {
      clearInterval(minuterie);
      minuterie = undefined;
    }
  };
}

/**
 * Heure courante rafraîchie toutes les 30 s. null au rendu serveur et à l'hydratation :
 * l'affichage qui dépend de l'heure (ouvert / fermé) n'apparaît qu'une fois dans le navigateur.
 */
export function useMaintenant() {
  return useSyncExternalStore(
    abonner,
    () => maintenant,
    () => null,
  );
}
