import type { Database } from "@/lib/supabase/types";

type Tables = Database["public"]["Tables"];

export type Categorie = Tables["categories"]["Row"];
export type Sauce = Tables["sauces"]["Row"];
export type Supplement = Tables["supplements"]["Row"];
export type Zone = Tables["zones_livraison"]["Row"];
export type Horaire = Tables["horaires"]["Row"];
export type Restaurant = Tables["restaurant"]["Row"];
export type Promotion = Tables["promotions"]["Row"];
export type Avis = Pick<Tables["avis"]["Row"], "id" | "auteur_nom" | "quartier" | "plat" | "note" | "texte" | "created_at">;

export type OptionProduit = { nom: string; prix_sup: number };

export type Produit = Tables["produits"]["Row"] & {
  tailles: OptionProduit[];
  viandes: string[];
  /** Photo (/photos/…) ou illustration (/illus/…), null si aucune. */
  image: string | null;
};

export type Carte = {
  restaurant: Restaurant;
  horaires: Horaire[];
  zones: Zone[];
  categories: Categorie[];
  produits: Produit[];
  sauces: Sauce[];
  supplements: Supplement[];
  promotions: Promotion[];
};

/** Ce que le client choisit dans la fiche produit (mêmes clés que passer_commande). */
export type Selection = {
  taille: number;
  viande: number;
  sauces: string[];
  supplements: string[];
};

export const SELECTION_VIDE: Selection = { taille: 0, viande: 0, sauces: [], supplements: [] };
