import type { Moyen } from "./schema";

// Logos officiels des moyens de paiement (public/paiement/, sources et licences dans CREDITS.json).

/** carre : logo carré, affiché plus haut pour garder le même poids visuel que les logos en largeur. */
export type LogoPaiement = { src: string; alt: string; largeur: number; hauteur: number; carre?: boolean };

export const LOGOS_PAIEMENT: Record<Moyen, LogoPaiement[]> = {
  orange_money: [{ src: "/paiement/orange-money.svg", alt: "Orange Money", largeur: 431, hauteur: 115 }],
  mtn_momo: [{ src: "/paiement/mtn.svg", alt: "MTN Mobile Money", largeur: 1280, hauteur: 640 }],
  moov_money: [{ src: "/paiement/moov-money.png", alt: "Moov Money", largeur: 200, hauteur: 180, carre: true }],
  wave: [{ src: "/paiement/wave.png", alt: "Wave", largeur: 230, hauteur: 101 }],
  carte: [
    { src: "/paiement/visa.svg", alt: "Visa", largeur: 1000, hauteur: 325 },
    { src: "/paiement/mastercard.svg", alt: "Mastercard", largeur: 1000, hauteur: 618 },
  ],
  especes: [],
};
