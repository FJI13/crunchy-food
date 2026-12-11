import { z } from "zod";
import { telephoneValide } from "@/lib/commande/schema";

/** Formulaire de contact : mêmes règles dans le navigateur et dans l'action serveur. */
export const messageSchema = z.object({
  nom: z.string().trim().min(1, "Indiquez votre nom.").max(80, "80 caractères au maximum."),
  telephone: z.string().trim().refine(telephoneValide, "Numéro invalide. Exemple : +225 07 08 12 34 56."),
  message: z.string().trim().min(10, "Écrivez au moins 10 caractères.").max(2000, "2 000 caractères au maximum."),
});

export type MessageContact = z.infer<typeof messageSchema>;
export type ChampMessage = keyof MessageContact;

export type ResultatMessage = { ok: true } | { ok: false; message: string; champs?: Partial<Record<ChampMessage, string>> };

export { telephoneNormalise } from "@/lib/compte/schema";
