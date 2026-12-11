import "server-only";
import { createHmac } from "node:crypto";

/**
 * Mot de passe Supabase d'un livreur, dérivé de son PIN (4 chiffres) et d'un secret serveur.
 * Le livreur ne tape que son PIN ; le mot de passe réel (64 caractères) ne quitte jamais le serveur.
 * Changer LIVREUR_PIN_SECRET invalide tous les PIN.
 */
export function motDePasseLivreur(id: string, pin: string) {
  const secret = process.env.LIVREUR_PIN_SECRET;
  if (!secret) throw new Error("Variable d'environnement manquante : LIVREUR_PIN_SECRET (voir .env.example).");
  return createHmac("sha256", secret).update(`${id}:${pin}`).digest("hex");
}

/** Adresse e-mail technique du compte (Supabase en exige une ; jamais utilisée pour écrire au livreur). */
export function emailLivreur(telephone: string) {
  return `livreur.${telephone.replace(/\D/g, "").slice(-10)}@crunchyfood.ci`;
}

export const PIN = /^\d{4}$/;
/** PIN trop faciles refusés. */
export const PIN_INTERDITS = new Set(["0000", "1111", "2222", "3333", "4444", "5555", "6666", "7777", "8888", "9999", "1234", "4321", "0123"]);
