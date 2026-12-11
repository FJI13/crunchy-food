"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";
import { telephoneValide } from "@/lib/commande/schema";
import { telephoneNormalise } from "@/lib/compte/schema";

type Resultat = { ok: true } | { ok: false; message: string; champs?: Record<string, string> };

const REFUS: Resultat = { ok: false, message: "Réservé au gérant et à l'administrateur." };
const OUPS: Resultat = { ok: false, message: "Enregistrement impossible. Réessayez." };
const heure = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide.");

function champsDe(e: z.ZodError) {
  const champs: Record<string, string> = {};
  for (const i of e.issues) champs[i.path.join(".")] ??= i.message;
  return champs;
}

const horairesSchema = z
  .array(z.object({ jour: z.number().int().min(0).max(6), ouverture: heure, fermeture: heure, ferme: z.boolean() }))
  .length(7)
  .superRefine((l, ctx) => {
    l.forEach((h, i) => {
      if (!h.ferme && h.ouverture === h.fermeture)
        ctx.addIssue({ code: "custom", path: [i, "fermeture"], message: "L'ouverture et la fermeture sont identiques." });
    });
    if (new Set(l.map((h) => h.jour)).size !== 7) ctx.addIssue({ code: "custom", path: [], message: "Les 7 jours sont attendus." });
  });

/** Horaires des 7 jours. Une fermeture avant l'ouverture = le service passe minuit (ex. 10:30 → 01:00). */
export async function enregistrerHoraires(donnees: unknown): Promise<Resultat> {
  const v = horairesSchema.safeParse(donnees);
  if (!v.success) return { ok: false, message: "Vérifiez les horaires en rouge.", champs: champsDe(v.error) };
  if (!(await membreAvecRole(["admin", "gerant"]))) return REFUS;
  const { error } = await (await createClient()).from("horaires").upsert(v.data, { onConflict: "jour" });
  if (error) return OUPS;
  updateTag("carte");
  return { ok: true };
}

const entier = (min: number, max: number, nom: string) =>
  z.number({ error: `${nom} : un nombre entier.` }).int(`${nom} : un nombre entier.`).min(min, `${nom} : ${min} minimum.`).max(max, `${nom} : ${max} maximum.`);

const restaurantSchema = z.object({
  adresse: z.string().trim().min(5, "Indiquez l'adresse.").max(160),
  telephone: z.string().refine(telephoneValide, "Numéro invalide : 10 chiffres."),
  whatsapp: z.string().refine((t) => !t.trim() || telephoneValide(t), "Numéro invalide : 10 chiffres."),
  email: z.union([z.literal(""), z.email("Adresse e-mail invalide.")]),
  temps_preparation_minutes: entier(5, 120, "Temps de préparation"),
  minimum_livraison: entier(0, 100_000, "Minimum de livraison"),
  livraison_offerte_des: entier(0, 500_000, "Livraison offerte"),
  sauces_offertes: entier(0, 5, "Sauces offertes"),
  fermeture_temporaire: z.boolean(),
  message_fermeture: z.string().trim().max(160, "160 caractères maximum."),
});

const lisible = (t: string) => {
  const d = telephoneNormalise(t).slice(4);
  return `+225 ${d.replace(/(\d{2})(?=\d)/g, "$1 ")}`;
};

export async function enregistrerRestaurant(donnees: unknown): Promise<Resultat> {
  const v = restaurantSchema.safeParse(donnees);
  if (!v.success) return { ok: false, message: "Vérifiez les champs en rouge.", champs: champsDe(v.error) };
  if (!(await membreAvecRole(["admin", "gerant"]))) return REFUS;
  const r = v.data;
  const { data, error } = await (await createClient())
    .from("restaurant")
    .update({
      ...r,
      // Même présentation que les données d'origine (liens tel: et wa.me construits à partir des chiffres).
      telephone: lisible(r.telephone),
      whatsapp: r.whatsapp.trim() ? lisible(r.whatsapp) : null,
      email: r.email || null,
      message_fermeture: r.message_fermeture || null,
    })
    .eq("id", 1)
    .select("id");
  if (error || !data?.length) return OUPS;
  updateTag("carte");
  return { ok: true };
}
