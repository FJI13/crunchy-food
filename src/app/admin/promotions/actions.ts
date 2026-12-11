"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";
import { erreursParChamp, promoSchema } from "@/lib/equipe/catalogue";

type Resultat = { ok: true } | { ok: false; message: string; champs?: Record<string, string> };

const REFUS: Resultat = { ok: false, message: "Réservé au gérant et à l'administrateur." };
const OUPS: Resultat = { ok: false, message: "Enregistrement impossible. Réessayez." };

export async function enregistrerPromo(donnees: unknown): Promise<Resultat> {
  const v = promoSchema.safeParse(donnees);
  if (!v.success) return { ok: false, message: "Vérifiez les champs en rouge.", champs: erreursParChamp(v.error) };
  if (!(await membreAvecRole(["admin", "gerant"]))) return REFUS;
  const { id, ...p } = v.data;
  const ligne = {
    ...p,
    condition: p.condition || null,
    // Seul le prix fixe vise un produit ; la livraison offerte n'a pas de valeur.
    produit_id: p.type === "prix_fixe" ? p.produit_id : null,
    valeur: p.type === "livraison" ? 0 : p.valeur,
  };
  const sb = await createClient();
  const { error } = id ? await sb.from("promotions").update(ligne).eq("id", id) : await sb.from("promotions").insert(ligne);
  if (error) {
    if (error.code === "23505") return { ok: false, message: "Ce code existe déjà.", champs: { code: "Ce code existe déjà." } };
    return OUPS;
  }
  updateTag("carte");
  return { ok: true };
}

export async function basculerPromo(id: string, active: boolean): Promise<Resultat> {
  if (!z.uuid().safeParse(id).success || typeof active !== "boolean") return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole(["admin", "gerant"]))) return REFUS;
  const { data, error } = await (await createClient()).from("promotions").update({ active }).eq("id", id).select("id");
  if (error || !data?.length) return OUPS;
  updateTag("carte");
  return { ok: true };
}
