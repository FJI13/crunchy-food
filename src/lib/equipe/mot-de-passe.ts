import "server-only";
import { randomInt } from "node:crypto";

// Sans lettres ni chiffres ambigus (O/0, l/1/I) : dicté au téléphone sans erreur.
const LETTRES = "abcdefghjkmnpqrstuvwxyz";
const CHIFFRES = "23456789";

/** Mot de passe provisoire lisible, ex. « crunch-7k4m-9p2x » (15 caractères, ~45 bits). */
export function motDePasseProvisoire() {
  const tirer = (n: number) =>
    Array.from({ length: n }, (_, i) => (i % 2 ? CHIFFRES : LETTRES)[randomInt(i % 2 ? CHIFFRES.length : LETTRES.length)]).join("");
  return `crunch-${tirer(4)}-${tirer(4)}`;
}
