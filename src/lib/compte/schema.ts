import { z } from "zod";
import { telephoneValide } from "@/lib/commande/schema";

/** « +2250708123456 » : forme unique enregistrée en base, quelle que soit la saisie. */
export const telephoneNormalise = (v: string) => "+225" + v.replace(/\D/g, "").slice(-10);

/** « +225 07 08 12 34 56 » pour l'affichage. */
export const telephoneLisible = (v: string | null | undefined) => {
  const d = (v ?? "").replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `+225 ${d.replace(/(\d{2})(?=\d)/g, "$1 ")}` : (v ?? "");
};

/** Force du mot de passe de 0 à 4 (règle de la maquette : 8 caractères min., dont un chiffre = 2). */
export function forceMotDePasse(v: string) {
  if (!v) return 0;
  let s = v.length >= 8 ? 1 : 0;
  if (s && /\d/.test(v)) s++;
  if (s > 1 && /[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
  if (s > 2 && (/[^A-Za-z0-9]/.test(v) || v.length >= 12)) s++;
  return Math.max(s, 1);
}

const telephone = z.string().trim().refine(telephoneValide, "Numéro invalide. Exemple : 07 08 12 34 56.");
const email = z.string().trim().toLowerCase().max(120).pipe(z.email("Adresse e-mail invalide. Exemple : awa@exemple.ci."));
const motDePasse = z
  .string()
  .max(72, "72 caractères au maximum.")
  .refine((v) => forceMotDePasse(v) >= 2, "Au moins 8 caractères, dont un chiffre.");

export const inscriptionSchema = z.object({
  prenom: z.string().trim().min(1, "Indiquez votre prénom.").max(60),
  nom: z.string().trim().min(1, "Indiquez votre nom.").max(80),
  telephone,
  email,
  motDePasse,
  promosSms: z.boolean(),
});

export const connexionSchema = z.discriminatedUnion("par", [
  z.object({ par: z.literal("tel"), identifiant: telephone, motDePasse: z.string().min(1, "Saisissez votre mot de passe.").max(72) }),
  z.object({ par: z.literal("mail"), identifiant: email, motDePasse: z.string().min(1, "Saisissez votre mot de passe.").max(72) }),
]);

export const profilSchema = z.object({
  prenom: z.string().trim().min(1, "Indiquez votre prénom.").max(60),
  nom: z.string().trim().min(1, "Indiquez votre nom.").max(80),
  telephone: z.string().trim().refine(telephoneValide, "Numéro invalide. Exemple : +225 07 08 12 34 56."),
  email,
  promosSms: z.boolean(),
});

export const motDePasseSchema = z
  .object({ nouveau: motDePasse, confirmation: z.string() })
  .refine((v) => v.nouveau === v.confirmation, { path: ["confirmation"], message: "Les deux mots de passe ne correspondent pas." });

export const adresseSchema = z.object({
  id: z.uuid().nullable(),
  libelle: z.string().trim().min(1, "Donnez un nom à l'adresse.").max(40, "40 caractères au maximum."),
  zoneId: z.string().min(1).max(80),
  quartier: z.string().trim().min(1, "Indiquez le quartier.").max(120),
  repere: z.string().trim().min(5, "Ajoutez un repère, par exemple « derrière la pharmacie ».").max(300),
});

export const avisSchema = z.object({
  commandeId: z.uuid(),
  plat: z.string().trim().min(1).max(120),
  note: z.number().int().min(1, "Choisissez une note de 1 à 5 piments.").max(5),
  texte: z.string().trim().min(10, "Écrivez au moins 10 caractères.").max(400, "400 caractères au maximum."),
});

export type Champs = Record<string, string>;
export type Resultat = { ok: true } | { ok: false; message: string; champs?: Champs };

/** Premier message d'erreur par champ, pour les afficher sous les champs. */
export function champsEnErreur(e: z.ZodError): Champs {
  const champs: Champs = {};
  for (const i of e.issues) {
    const cle = String(i.path[0] ?? "");
    if (!champs[cle]) champs[cle] = i.message;
  }
  return champs;
}
