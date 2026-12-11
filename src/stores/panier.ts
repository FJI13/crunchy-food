"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LignePanier, Mode } from "@/lib/carte/prix";
import type { Selection } from "@/lib/carte/types";

type Retire = { ligne: LignePanier; index: number };

type PanierState = {
  lignes: LignePanier[];
  mode: Mode;
  zoneId: string | null;
  code: string | null;
  retire: Retire | null;
  ajouter: (produitId: string, selection: Selection, quantite?: number) => void;
  changerQuantite: (uid: string, quantite: number) => void;
  annulerRetrait: () => void;
  oublierRetrait: () => void;
  setMode: (mode: Mode) => void;
  setZone: (zoneId: string) => void;
  setCode: (code: string | null) => void;
  vider: () => void;
};

const memeSelection = (a: Selection, b: Selection) =>
  a.taille === b.taille &&
  a.viande === b.viande &&
  [...a.sauces].sort().join() === [...b.sauces].sort().join() &&
  [...a.supplements].sort().join() === [...b.supplements].sort().join();

export const usePanier = create<PanierState>()(
  persist(
    (set) => ({
      lignes: [],
      mode: "livraison",
      zoneId: null,
      code: null,
      retire: null,
      ajouter: (produitId, selection, quantite = 1) =>
        set((s) => {
          // Même produit, mêmes options : on additionne au lieu de dupliquer la ligne.
          const i = s.lignes.findIndex((l) => l.produitId === produitId && memeSelection(l.selection, selection));
          if (i >= 0) {
            const lignes = [...s.lignes];
            lignes[i] = { ...lignes[i], quantite: Math.min(20, lignes[i].quantite + quantite) };
            return { lignes };
          }
          return { lignes: [...s.lignes, { uid: crypto.randomUUID(), produitId, selection, quantite }] };
        }),
      changerQuantite: (uid, quantite) =>
        set((s) => {
          if (quantite > 0) return { lignes: s.lignes.map((l) => (l.uid === uid ? { ...l, quantite: Math.min(20, quantite) } : l)) };
          const index = s.lignes.findIndex((l) => l.uid === uid);
          if (index < 0) return {};
          return { lignes: s.lignes.filter((l) => l.uid !== uid), retire: { ligne: s.lignes[index], index } };
        }),
      annulerRetrait: () =>
        set((s) => {
          if (!s.retire) return {};
          const lignes = [...s.lignes];
          lignes.splice(s.retire.index, 0, { ...s.retire.ligne, quantite: 1 });
          return { lignes, retire: null };
        }),
      oublierRetrait: () => set({ retire: null }),
      setMode: (mode) => set({ mode }),
      setZone: (zoneId) => set({ zoneId }),
      setCode: (code) => set({ code }),
      vider: () => set({ lignes: [], code: null, retire: null }),
    }),
    {
      name: "cf-panier",
      version: 1,
      // Réhydraté après le montage (PanierHydratation) pour éviter un écart serveur / client.
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ lignes, mode, zoneId, code }) => ({ lignes, mode, zoneId, code }),
    },
  ),
);

/** true une fois le panier relu depuis le navigateur (évite d'afficher « panier vide » trop tôt). */
export function usePanierPret() {
  return useSyncExternalStore(
    (cb) => usePanier.persist.onFinishHydration(cb),
    () => usePanier.persist.hasHydrated(),
    () => false,
  );
}

/** État d'interface partagé (non sauvegardé) : panneaux ouverts, toast. */
type UiState = {
  panierOuvert: boolean;
  ficheId: string | null;
  chefOuvert: boolean;
  toast: { id: number; texte: string } | null;
  ouvrirPanier: () => void;
  ouvrirChef: () => void;
  fermerChef: () => void;
  fermerPanier: () => void;
  ouvrirFiche: (id: string) => void;
  fermerFiche: () => void;
  afficherToast: (texte: string) => void;
  masquerToast: () => void;
};

export const useUi = create<UiState>()((set) => ({
  panierOuvert: false,
  ficheId: null,
  chefOuvert: false,
  toast: null,
  ouvrirPanier: () => set({ panierOuvert: true, ficheId: null, chefOuvert: false }),
  ouvrirChef: () => set({ chefOuvert: true, panierOuvert: false, ficheId: null }),
  fermerChef: () => set({ chefOuvert: false }),
  fermerPanier: () => set({ panierOuvert: false }),
  ouvrirFiche: (id) => set({ ficheId: id, panierOuvert: false }),
  fermerFiche: () => set({ ficheId: null }),
  afficherToast: (texte) => set({ toast: { id: Date.now(), texte } }),
  masquerToast: () => set({ toast: null }),
}));
