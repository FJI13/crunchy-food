import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["14", "16", "17", "18", "24", "32", "42", "56", "75", "100", "133"],
      shadow: ["hard", "hard-sm", "hard-lg", "hard-jaune", "hard-erreur"],
      radius: ["control", "card", "pill"],
      font: ["display", "label", "body"],
      color: ["jaune", "orange", "brun", "creme", "blanc", "brun-80", "creme-fonce", "succes", "erreur"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** « 4 500 FCFA » : espace insécable pour les milliers et avant FCFA. */
export function formatFCFA(n: number) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " FCFA";
}
