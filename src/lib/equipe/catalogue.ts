// Catalogue côté équipe : listes de la maquette Admin (ALLERG, STICKERS, PTYPE) et validations partagées
// entre les formulaires (erreurs sous les champs) et les actions serveur (contrôle final).

import { z } from "zod";

export const ALLERGENES = [
  "gluten",
  "lait",
  "œuf",
  "poisson",
  "arachide",
  "sésame",
  "soja",
  "moutarde",
] as const;
export const STICKERS = [
  "Best-seller",
  "Nouveau",
  "Du pays",
  "Piquant",
] as const;
export const NIVEAUX_PIMENT = ["Aucun", "Doux", "Moyen", "Fort"] as const;

export const TYPES_PROMO = {
  pourcentage: "Pourcentage",
  prix_fixe: "Prix fixe",
  livraison: "Livraison offerte",
  menu: "Offre sans code",
} as const;
export type TypePromo = keyof typeof TYPES_PROMO;

export const JOURS_COURTS = [
  "Dim",
  "Lun",
  "Mar",
  "Mer",
  "Jeu",
  "Ven",
  "Sam",
] as const;
/** Ordre d'affichage lundi → dimanche (0 = dimanche, comme en base). */
export const ORDRE_JOURS = [1, 2, 3, 4, 5, 6, 0] as const;

/** « Burger Feu de Brousse » → « burger-feu-de-brousse » (identifiant d'un nouveau produit). */
export function identifiant(nom: string) {
  return nom
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/gi, "oe")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

/** Montant saisi (« 4 500 », « 4500 ») → entier, ou NaN. */
export function montant(v: string) {
  const t = v.replace(/[\s  ]/g, "");
  return /^\d{1,7}$/.test(t) ? Number(t) : NaN;
}

const prix = (champ: string) =>
  z
    .number({ error: `Indiquez ${champ} en chiffres.` })
    .int(`Indiquez ${champ} en chiffres.`)
    .min(
      0,
      `${champ[0].toUpperCase()}${champ.slice(1)} ne peut pas être négatif.`,
    )
    .max(1_000_000, "Montant trop élevé.");

export const produitSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{2,50}$/, "Identifiant invalide."),
    nouveau: z.boolean(),
    nom: z
      .string()
      .trim()
      .min(2, "Indiquez le nom du produit.")
      .max(60, "60 caractères maximum."),
    description: z.string().trim().max(240, "240 caractères maximum."),
    prix: prix("le prix").refine(
      (n) => n > 0,
      "Le prix doit être supérieur à 0.",
    ),
    prix_barre: prix("le prix barré").nullable(),
    categorie_id: z.string().min(1, "Choisissez une catégorie."),
    sticker: z.enum(["", ...STICKERS]),
    piquant: z.number().int().min(0).max(3),
    allergenes: z.array(z.enum(ALLERGENES)),
    tailles: z
      .array(
        z.object({
          nom: z.string().trim().min(1, "Nommez chaque taille."),
          prix_sup: prix("le supplément"),
        }),
      )
      .max(5, "5 tailles maximum."),
    viandes: z
      .array(z.string().trim().min(1).max(40))
      .max(8, "8 viandes maximum."),
    photo: z.string().max(400).nullable(),
    disponible: z.boolean(),
  })
  // `when` : ces règles s'appliquent même si d'autres champs sont faux (toutes les erreurs du premier coup).
  .superRefine(
    (p, ctx) => {
      if (
        typeof p.prix_barre === "number" &&
        typeof p.prix === "number" &&
        p.prix_barre <= p.prix
      )
        ctx.addIssue({
          code: "custom",
          path: ["prix_barre"],
          message: "Le prix barré doit être supérieur au prix.",
        });
      const tailles = Array.isArray(p.tailles) ? p.tailles : [];
      if (
        new Set(tailles.map((t) => String(t?.nom ?? "").toLowerCase())).size !==
        tailles.length
      )
        ctx.addIssue({
          code: "custom",
          path: ["tailles"],
          message: "Deux tailles portent le même nom.",
        });
      if (tailles.length && tailles[0]?.prix_sup !== 0)
        ctx.addIssue({
          code: "custom",
          path: ["tailles"],
          message:
            "La première taille est celle du prix affiché : supplément 0.",
        });
    },
    { when: () => true },
  );
export type ProduitSaisi = z.infer<typeof produitSchema>;

const dateIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide.");

export const promoSchema = z
  .object({
    id: z.uuid().nullable(),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{4,20}$/, "4 à 20 lettres ou chiffres, sans espace.")
      .nullable(),
    titre: z
      .string()
      .trim()
      .min(3, "Décrivez l'offre (vue par les clients).")
      .max(80, "80 caractères maximum."),
    condition: z.string().trim().max(120, "120 caractères maximum."),
    type: z.enum(["pourcentage", "prix_fixe", "livraison", "menu"]),
    valeur: prix("la valeur"),
    minimum: prix("le minimum"),
    produit_id: z.string().nullable(),
    debut: dateIso.nullable(),
    fin: dateIso.nullable(),
    jours: z
      .array(z.number().int().min(0).max(6))
      .min(1, "Choisissez au moins un jour."),
    une_fois_par_compte: z.boolean(),
    active: z.boolean(),
  })
  .superRefine(
    (p, ctx) => {
      if (p.type !== "menu" && !p.code)
        ctx.addIssue({
          code: "custom",
          path: ["code"],
          message: "Indiquez le code saisi par les clients.",
        });
      if (p.type === "pourcentage" && (p.valeur < 1 || p.valeur > 90))
        ctx.addIssue({
          code: "custom",
          path: ["valeur"],
          message: "Entre 1 et 90 %.",
        });
      if (p.type === "prix_fixe" && !p.produit_id)
        ctx.addIssue({
          code: "custom",
          path: ["produit_id"],
          message: "Choisissez le produit.",
        });
      if (p.type === "prix_fixe" && p.valeur < 1)
        ctx.addIssue({
          code: "custom",
          path: ["valeur"],
          message: "Indiquez le prix promotionnel.",
        });
      if (p.debut && p.fin && p.fin < p.debut)
        ctx.addIssue({
          code: "custom",
          path: ["fin"],
          message: "La fin doit suivre le début.",
        });
    },
    { when: () => true },
  );
export type PromoSaisie = z.infer<typeof promoSchema>;

/** Premier message d'erreur par champ (« tailles.0.nom » → « tailles »). */
export function erreursParChamp(e: z.ZodError) {
  const champs: Record<string, string> = {};
  for (const i of e.issues) {
    const cle = String(i.path[0] ?? "");
    if (!champs[cle]) champs[cle] = i.message;
  }
  return champs;
}
