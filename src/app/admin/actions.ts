"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";

type Resultat = { ok: true } | { ok: false; message: string };

/** Fermeture temporaire du restaurant (interrupteur de l'en-tête) : s'applique tout de suite au site. */
export async function basculerFermeture(fermer: boolean): Promise<Resultat> {
  if (typeof fermer !== "boolean") return { ok: false, message: "Valeur invalide." };
  if (!(await membreAvecRole(["admin", "gerant"]))) {
    return { ok: false, message: "Seuls un gérant ou un administrateur peuvent ouvrir ou fermer le restaurant." };
  }
  const { error } = await (await createClient()).from("restaurant").update({ fermeture_temporaire: fermer }).eq("id", 1);
  if (error) return { ok: false, message: "Enregistrement impossible. Réessayez." };
  updateTag("carte");
  return { ok: true };
}

export async function deconnecterEquipe() {
  await (await createClient()).auth.signOut();
  redirect("/connexion");
}
