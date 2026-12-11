import { z } from "zod";

/** Téléphone ivoirien : +225 suivi de 10 chiffres, ou 10 chiffres commençant par 0 (règle de la maquette). */
export const telephoneValide = (v: string) => {
  const d = v.replace(/\D/g, "");
  return (d.length === 13 && d.startsWith("225")) || (d.length === 10 && d.startsWith("0"));
};

export const MOYENS = {
  orange_money: { nom: "Orange Money", mobile: true },
  mtn_momo: { nom: "MTN Mobile Money", mobile: true },
  moov_money: { nom: "Moov Money", mobile: true },
  wave: { nom: "Wave", mobile: true },
  carte: { nom: "Carte bancaire", mobile: false },
  especes: { nom: "Espèces à la livraison", mobile: false },
} as const;
export type Moyen = keyof typeof MOYENS;

const ligne = z.object({
  produit_id: z.string().min(1).max(80),
  quantite: z.number().int().min(1).max(20),
  taille: z.number().int().min(0).max(10),
  viande: z.number().int().min(0).max(10),
  sauces: z.array(z.string().max(80)).max(10),
  supplements: z.array(z.string().max(80)).max(10),
});

/** Ce que le navigateur envoie : des identifiants et des quantités, jamais un prix. */
export const panierSchema = z
  .object({
    client: z.object({
      nom: z.string().trim().min(2, "Indiquez votre nom.").max(80),
      telephone: z.string().trim().refine(telephoneValide, "Numéro invalide. Exemple : +225 07 08 12 34 56."),
    }),
    mode: z.enum(["livraison", "retrait"]),
    zone_id: z.string().max(80).nullable(),
    quartier: z.string().trim().max(120).nullable(),
    repere: z.string().trim().max(300).nullable(),
    paiement: z.enum(Object.keys(MOYENS) as [Moyen, ...Moyen[]]),
    numero_paiement: z.string().trim().max(30).nullable(),
    promo: z.string().trim().toUpperCase().max(40).nullable(),
    programmee_pour: z.iso.datetime().nullable(),
    lignes: z.array(ligne).min(1, "Votre panier est vide.").max(50),
  })
  .superRefine((p, ctx) => {
    if (p.mode === "livraison") {
      if (!p.zone_id) ctx.addIssue({ code: "custom", path: ["zone_id"], message: "Choisissez votre commune." });
      if (!p.quartier) ctx.addIssue({ code: "custom", path: ["quartier"], message: "Indiquez le quartier." });
      if (!p.repere || p.repere.length < 5)
        ctx.addIssue({ code: "custom", path: ["repere"], message: "Ajoutez un repère pour le livreur, par exemple « derrière la pharmacie »." });
    }
    if (p.paiement === "especes" && p.mode !== "livraison")
      ctx.addIssue({ code: "custom", path: ["paiement"], message: "Les espèces sont acceptées en livraison seulement." });
    if (MOYENS[p.paiement].mobile && !(p.numero_paiement && telephoneValide(p.numero_paiement)))
      ctx.addIssue({ code: "custom", path: ["numero_paiement"], message: "Numéro invalide pour ce moyen de paiement." });
  });

export type PanierEnvoye = z.infer<typeof panierSchema>;

export type ResultatCommande =
  | { ok: true; token: string; numero: number; total: number }
  | { ok: false; message: string; champs?: Partial<Record<string, string>> };
