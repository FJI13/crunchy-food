import { z } from "zod";

/** Ce que le navigateur envoie : la conversation en texte seul, jamais un prix. */
export const demandeChefSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(600) }))
    .min(1)
    .max(14),
});

export type ItemPropose = { id: string; quantite: number };

/** Réponse du Chef : un texte, et éventuellement des plats à cocher (identifiants seulement, prix lus dans la carte). */
export type ReponseChef = {
  texte: string;
  proposition?: {
    items: ItemPropose[];
    /** ensemble : tout est coché par défaut ; au_choix : le client choisit. */
    mode: "ensemble" | "au_choix";
    budget: number | null;
  };
  /** Suggestions cliquables. */
  chips?: string[];
  /** Affiche le bouton « Voir le panier ». */
  panier?: boolean;
  /** Modèle qui a répondu, ou « secours » (logique scriptée). */
  source: string;
};

export const CHIPS_ACCUEIL = ["J'ai 3 000 FCFA", "Pour 4 personnes", "Pas trop pimenté", "Quelque chose du pays", "Végétarien", "Un dessert"];
