"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";

type ProfilSession = { prenom: string | null; nom: string | null; telephone: string | null; email: string | null };
type AdresseSession = { zone_id: string; quartier: string; repere: string | null };

type SessionState = {
  /** inconnu tant que le navigateur n'a pas vérifié la session. */
  etat: "inconnu" | "anonyme" | "connecte";
  profil: ProfilSession | null;
  adresse: AdresseSession | null;
  favoris: string[];
  charger: () => Promise<void>;
  setFavori: (produitId: string, favori: boolean) => void;
  oublier: () => void;
};

export const useSession = create<SessionState>()((set) => ({
  etat: "inconnu",
  profil: null,
  adresse: null,
  favoris: [],
  charger: async () => {
    const sb = createClient();
    const { data } = await sb.auth.getClaims();
    const id = data?.claims.sub;
    if (!id) return set({ etat: "anonyme", profil: null, adresse: null, favoris: [] });
    const [profil, adresse, favoris] = await Promise.all([
      sb.from("profils").select("prenom, nom, telephone, email").eq("id", id).maybeSingle(),
      sb.from("adresses").select("zone_id, quartier, repere").eq("user_id", id).eq("par_defaut", true).maybeSingle(),
      sb.from("favoris").select("produit_id").eq("user_id", id),
    ]);
    set({
      etat: "connecte",
      profil: profil.data,
      adresse: adresse.data,
      favoris: (favoris.data ?? []).map((f) => f.produit_id),
    });
  },
  setFavori: (produitId, favori) =>
    set((s) => ({ favoris: favori ? [...new Set([...s.favoris, produitId])] : s.favoris.filter((x) => x !== produitId) })),
  oublier: () => set({ etat: "anonyme", profil: null, adresse: null, favoris: [] }),
}));

/** Charge la session au montage et suit les changements (expiration, autre onglet). */
export function SessionSync() {
  useEffect(() => {
    const { charger, oublier } = useSession.getState();
    charger();
    const { data } = createClient().auth.onAuthStateChange((evenement) => {
      if (evenement === "SIGNED_OUT") oublier();
      else if (evenement === "SIGNED_IN") charger();
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return null;
}
