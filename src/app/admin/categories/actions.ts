"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";

type Resultat = { ok: true } | { ok: false; message: string };

const REFUS: Resultat = { ok: false, message: "Réservé au gérant et à l'administrateur." };
const OUPS: Resultat = { ok: false, message: "Enregistrement impossible. Réessayez." };
const id = z.string().regex(/^[a-z0-9-]{1,50}$/);

async function autorise() {
  return !!(await membreAvecRole(["admin", "gerant"]));
}

export async function ordonnerCategories(ids: unknown): Promise<Resultat> {
  const v = z.array(id).min(1).max(50).safeParse(ids);
  if (!v.success) return { ok: false, message: "Demande invalide." };
  if (!(await autorise())) return REFUS;
  const { error } = await (await createClient()).rpc("ordonner_categories", { p_ids: v.data });
  if (error) return OUPS;
  updateTag("carte");
  return { ok: true };
}

const categorieSchema = z.object({
  id,
  accroche: z.string().trim().max(120, "120 caractères maximum."),
  accepte_sauces: z.boolean(),
  accepte_supplements: z.boolean(),
});

export async function majCategorie(donnees: unknown): Promise<Resultat> {
  const v = categorieSchema.safeParse(donnees);
  if (!v.success) return { ok: false, message: v.error.issues[0]?.message ?? "Demande invalide." };
  if (!(await autorise())) return REFUS;
  const { id: cat, accroche, ...reste } = v.data;
  const { data, error } = await (await createClient())
    .from("categories")
    .update({ accroche: accroche || null, ...reste })
    .eq("id", cat)
    .select("id");
  if (error || !data?.length) return OUPS;
  updateTag("carte");
  return { ok: true };
}

const optionSchema = z.object({
  table: z.enum(["sauces", "supplements"]),
  id,
  prix: z.number().int().min(0).max(100_000),
  disponible: z.boolean(),
});

/** Prix et disponibilité d'une sauce ou d'un supplément (pris en compte par passer_commande). */
export async function majOption(donnees: unknown): Promise<Resultat> {
  const v = optionSchema.safeParse(donnees);
  if (!v.success) return { ok: false, message: "Prix invalide : un nombre entier de FCFA." };
  if (!(await autorise())) return REFUS;
  const { table, id: opt, ...champs } = v.data;
  const { data, error } = await (await createClient()).from(table).update(champs).eq("id", opt).select("id");
  if (error || !data?.length) return OUPS;
  updateTag("carte");
  return { ok: true };
}
