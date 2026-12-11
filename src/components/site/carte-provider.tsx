"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { usePanier } from "@/stores/panier";
import { totauxPanier } from "@/lib/carte/prix";
import { useMaintenant } from "@/lib/use-maintenant";
import type { Carte } from "@/lib/carte/types";

const CarteContext = createContext<Carte | null>(null);

/** Met la carte (lue côté serveur) à disposition de tous les composants client du site. */
export function CarteProvider({ carte, children }: { carte: Carte; children: React.ReactNode }) {
  useEffect(() => {
    void usePanier.persist.rehydrate();
  }, []);
  return <CarteContext.Provider value={carte}>{children}</CarteContext.Provider>;
}

export function useCarte() {
  const carte = useContext(CarteContext);
  if (!carte) throw new Error("useCarte doit être utilisé sous <CarteProvider>.");
  return carte;
}

/** Totaux du panier courant (affichage). */
export function useTotaux() {
  const carte = useCarte();
  const lignes = usePanier((s) => s.lignes);
  const mode = usePanier((s) => s.mode);
  const zoneId = usePanier((s) => s.zoneId);
  const code = usePanier((s) => s.code);
  const maintenant = useMaintenant();
  const zone = carte.zones.find((z) => z.id === zoneId) ?? carte.zones.find((z) => z.active);
  return useMemo(
    () => ({ ...totauxPanier(carte, lignes, mode, zone, code, maintenant), zone, mode, code }),
    [carte, lignes, mode, zone, code, maintenant],
  );
}
