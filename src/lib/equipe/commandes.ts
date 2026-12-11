// Commandes côté équipe : statuts, colonnes de la vue cuisine, étape suivante (maquette Admin : ST, COLS, NEXT).
// Les transitions réelles sont vérifiées en base par changer_statut_commande.

import type { Database } from "@/lib/supabase/types";

export type Statut = Database["public"]["Enums"]["statut_commande"];
export type StatutPaiement = Database["public"]["Enums"]["statut_paiement"];

export const STATUTS: Record<Statut, { libelle: string; ton: "jaune" | "neutre" | "succes" | "brun" | "erreur" }> = {
  nouvelle: { libelle: "Nouvelle", ton: "jaune" },
  acceptee: { libelle: "Acceptée", ton: "neutre" },
  preparation: { libelle: "En préparation", ton: "neutre" },
  prete: { libelle: "Prête", ton: "succes" },
  livraison: { libelle: "En livraison", ton: "brun" },
  livree: { libelle: "Livrée", ton: "succes" },
  annulee: { libelle: "Annulée", ton: "erreur" },
};

export const PAIEMENT_STATUTS: Record<StatutPaiement, string> = {
  en_attente: "En attente",
  reussi: "Réussi",
  echoue: "Échoué",
  rembourse: "Remboursé",
};

export const COLONNES = ["nouvelle", "acceptee", "preparation", "prete", "livraison"] as const;
export type Colonne = (typeof COLONNES)[number];
export const COLONNES_LIBELLES: Record<Colonne, string> = {
  nouvelle: "Nouvelles",
  acceptee: "Acceptées",
  preparation: "En préparation",
  prete: "Prêtes",
  livraison: "En livraison",
};

/** Minutes au-delà desquelles la minuterie d'une carte passe au rouge. */
export const RETARD_MINUTES = 15;

export const MOTIFS_REFUS = [
  "Produit épuisé",
  "Zone non desservie",
  "Restaurant trop chargé",
  "Adresse incomplète",
  "Autre motif",
] as const;

/** Champs lus pour la vue cuisine, la liste et le détail (RLS : équipe). */
export const SELECTION_COMMANDE =
  "id, numero, statut, mode, quartier, repere, client_nom, client_telephone, sous_total, remise, frais_livraison, total, promo_code, paiement_moyen, paiement_statut, programmee_pour, livreur_id, motif_annulation, created_at, updated_at, recuperee_at, especes_recues, zone:zones_livraison(nom), lignes:commande_lignes(nom, options_texte, quantite, total)" as const;

export type CommandeAdmin = {
  id: string;
  numero: number;
  statut: Statut;
  mode: "livraison" | "retrait";
  quartier: string | null;
  repere: string | null;
  client_nom: string;
  client_telephone: string;
  sous_total: number;
  remise: number;
  frais_livraison: number;
  total: number;
  promo_code: string | null;
  paiement_moyen: Database["public"]["Enums"]["moyen_paiement"];
  paiement_statut: StatutPaiement;
  programmee_pour: string | null;
  livreur_id: string | null;
  motif_annulation: string | null;
  created_at: string;
  updated_at: string;
  recuperee_at: string | null;
  especes_recues: number | null;
  zone: { nom: string } | null;
  lignes: { nom: string; options_texte: string | null; quantite: number; total: number }[];
};

export type LivreurEquipe = Database["public"]["Functions"]["livreurs_equipe"]["Returns"][number];

/** La cuisine peut la prendre en charge : paiement réussi ou espèces à la livraison. */
export function estPayee(c: Pick<CommandeAdmin, "paiement_statut" | "paiement_moyen">) {
  return c.paiement_statut === "reussi" || c.paiement_moyen === "especes";
}

/** Étape suivante et libellé du bouton, ou null (fin, ou retrait prêt → « Remise au client »). */
export function etapeSuivante(c: Pick<CommandeAdmin, "statut" | "mode">): { statut: Statut; libelle: string } | null {
  switch (c.statut) {
    case "nouvelle":
      return { statut: "acceptee", libelle: "Accepter" };
    case "acceptee":
      return { statut: "preparation", libelle: "Préparer" };
    case "preparation":
      return { statut: "prete", libelle: "Prête" };
    case "prete":
      return c.mode === "retrait" ? { statut: "livree", libelle: "Remise au client" } : { statut: "livraison", libelle: "Remettre" };
    case "livraison":
      return { statut: "livree", libelle: "Livrée" };
    default:
      return null;
  }
}

/** Glisser vers une colonne n'est permis que vers l'étape suivante (comme en base). */
export function peutDeposer(c: Pick<CommandeAdmin, "statut" | "mode">, cible: Colonne) {
  return etapeSuivante(c)?.statut === cible;
}

export const numeroCommande = (n: number) => `CF-${n}`;

export function lieu(c: Pick<CommandeAdmin, "mode" | "zone" | "quartier">) {
  return c.mode === "retrait" ? "Retrait au comptoir" : [c.zone?.nom, c.quartier].filter(Boolean).join(" · ");
}

export function nbArticles(c: Pick<CommandeAdmin, "lignes">) {
  return c.lignes.reduce((n, l) => n + l.quantite, 0);
}

export function resumeArticles(c: Pick<CommandeAdmin, "lignes">) {
  return c.lignes.map((l) => `${l.quantite} × ${l.nom}`).join(", ");
}

/** Minutes écoulées depuis la commande (ou depuis l'heure programmée, une fois atteinte). */
export function minutesDepuis(c: Pick<CommandeAdmin, "created_at" | "programmee_pour">, maintenant: number) {
  const depart = c.programmee_pour ? Math.max(Date.parse(c.programmee_pour), Date.parse(c.created_at)) : Date.parse(c.created_at);
  return Math.max(0, Math.floor((maintenant - depart) / 60000));
}

/** « 12 min », « 2 h 05 », « 3 j » : durée lisible pour les minuteries. */
export function duree(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
  return `${Math.floor(minutes / 1440)} j`;
}

const heureFmt = new Intl.DateTimeFormat("fr-FR", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Abidjan" });
const jourFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Africa/Abidjan" });

/** « 14 h 05 » à l'heure d'Abidjan. */
export function heure(iso: string) {
  return heureFmt.format(new Date(iso)).replace(":", " h ");
}

/** « Aujourd'hui, 14 h 05 », « Hier, 9 h 40 » ou « 21 oct., 9 h 40 ». */
export function quand(iso: string, maintenant: number) {
  const jour = (t: number) => Math.floor(t / 86400000); // Abidjan = UTC+0
  const ecart = jour(maintenant) - jour(Date.parse(iso));
  const prefixe = ecart === 0 ? "Aujourd'hui" : ecart === 1 ? "Hier" : jourFmt.format(new Date(iso));
  return `${prefixe}, ${heure(iso)}`;
}
