import type { Icon } from "@phosphor-icons/react";
import {
  BasketIcon,
  BowlFoodIcon,
  BreadIcon,
  CookieIcon,
  ForkKnifeIcon,
  HamburgerIcon,
  OrangeSliceIcon,
  PizzaIcon,
} from "@phosphor-icons/react";

// Réglages d'affichage repris de la maquette Carte (pas encore gérés dans l'admin).

export const ICONE_CATEGORIE: Record<string, Icon> = {
  burgers: HamburgerIcon,
  poulet: BowlFoodIcon,
  tacos: BreadIcon,
  pizzas: PizzaIcon,
  menus: ForkKnifeIcon,
  accompagnements: BasketIcon,
  boissons: OrangeSliceIcon,
  desserts: CookieIcon,
};

export { ALTERNATIVES } from "./alternatives";

/** « Ça va bien avec » dans la fiche produit. */
export const SUGGESTIONS = ["frites", "bissap", "sundae-caramel"];

export const TON_STICKER: Record<string, "orange" | "jaune" | "brun"> = {
  "Best-seller": "orange",
  Nouveau: "jaune",
  "Du pays": "jaune",
  Piquant: "orange",
  "-1 500 FCFA": "orange",
  Épuisé: "brun",
};

/** Fond derrière les photos, en alternance. */
export const FONDS_PHOTO = ["jaune", "creme", "orange"] as const;
