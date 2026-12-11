// Espace livreur : étapes d'une course (maquette Livreur : STL, STEP, PROBS), billets, heure promise.
// Les transitions réelles sont vérifiées en base par etape_livreur.

import type { Database } from "@/lib/supabase/types";

export type Course = {
  id: string;
  numero: number;
  statut: Database["public"]["Enums"]["statut_commande"];
  client_nom: string;
  client_telephone: string;
  quartier: string | null;
  repere: string | null;
  total: number;
  paiement_moyen: Database["public"]["Enums"]["moyen_paiement"];
  created_at: string;
  updated_at: string;
  programmee_pour: string | null;
  recuperee_at: string | null;
  en_route_at: string | null;
  especes_recues: number | null;
  zone: { nom: string; delai_max: number } | null;
  lignes: { nom: string; options_texte: string | null; quantite: number }[];
};

export const SELECTION_COURSE =
  "id, numero, statut, client_nom, client_telephone, quartier, repere, total, paiement_moyen, created_at, updated_at, programmee_pour, recuperee_at, en_route_at, especes_recues, zone:zones_livraison(nom, delai_max), lignes:commande_lignes(nom, options_texte, quantite)" as const;

/** Étape vue par le livreur : en cuisine, à récupérer, récupérée, en route, livrée. */
export type Etape = "cuisine" | "a_recuperer" | "recuperee" | "en_route" | "livree";

export function etape(c: Pick<Course, "statut" | "en_route_at">): Etape {
  if (c.statut === "livree") return "livree";
  if (c.statut === "livraison") return c.en_route_at ? "en_route" : "recuperee";
  if (c.statut === "prete") return "a_recuperer";
  return "cuisine";
}

export const ETAPES: Record<Etape, { libelle: string; action: string | null }> = {
  cuisine: { libelle: "En cuisine", action: null },
  a_recuperer: { libelle: "À récupérer", action: "J'ai récupéré la commande" },
  recuperee: { libelle: "Récupérée", action: "Je suis en route" },
  en_route: { libelle: "En route", action: "Commande livrée" },
  livree: { libelle: "Livrée", action: null },
};

/** Étape suivante côté base (etape_livreur). */
export const ETAPE_SQL: Partial<Record<Etape, "recuperee" | "en_route" | "livree">> = {
  a_recuperer: "recuperee",
  recuperee: "en_route",
  en_route: "livree",
};

export const PROBLEMES = [
  {
    motif: "injoignable",
    libelle: "Client injoignable",
    conseil: "Rappelez deux fois à 2 minutes d'intervalle et envoyez un WhatsApp. Le restaurant tente aussi de le joindre. Attendez sur place 10 minutes maximum.",
  },
  {
    motif: "adresse_introuvable",
    libelle: "Adresse introuvable",
    conseil: "Appelez le client pour qu'il vous guide depuis un repère connu (pharmacie, station, carrefour).",
  },
  {
    motif: "client_absent",
    libelle: "Client absent",
    conseil: "Attendez 10 minutes sur place. Sans nouvelle, le restaurant vous dit s'il faut revenir avec la commande.",
  },
  {
    motif: "refus_client",
    libelle: "Commande refusée",
    conseil: "Ne laissez pas la commande. Notez le motif donné par le client et rapportez le sac au restaurant. N'encaissez rien.",
  },
] as const;
export type Motif = (typeof PROBLEMES)[number]["motif"];

/** Montants proposés pour l'encaissement : compte juste, puis billets ronds au-dessus. */
export function billets(total: number) {
  const ronds = [1000, 2000, 5000, 10000].map((b) => Math.ceil(total / b) * b);
  return [...new Set([total, ...ronds, Math.ceil(total / 10000) * 10000 + 10000])].filter((v) => v >= total).slice(0, 5);
}

/** Heure promise au client : commande (ou créneau programmé) + délai maximum de la commune. */
export function promis(c: Pick<Course, "created_at" | "programmee_pour" | "zone">) {
  const depart = c.programmee_pour ? Date.parse(c.programmee_pour) : Date.parse(c.created_at);
  return new Date(depart + (c.zone?.delai_max ?? 45) * 60000).toISOString();
}

export const especes = (c: Pick<Course, "paiement_moyen">) => c.paiement_moyen === "especes";
