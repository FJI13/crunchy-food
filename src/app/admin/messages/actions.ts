"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";

type Resultat = { ok: true } | { ok: false; message: string };
const REFUS: Resultat = { ok: false, message: "Réservé au gérant et à l'administrateur." };
const OUPS: Resultat = { ok: false, message: "Enregistrement impossible. Réessayez." };

export async function traiterMessage(id: string, traite: boolean): Promise<Resultat> {
  if (!z.uuid().safeParse(id).success || typeof traite !== "boolean") return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole(["admin", "gerant"]))) return REFUS;
  const { data, error } = await (await createClient()).from("messages_contact").update({ traite }).eq("id", id).select("id");
  return error || !data?.length ? OUPS : { ok: true };
}

/** Publie (ou retire) un avis sur l'accueil ; une note seule (sans texte) ne se publie pas. */
export async function modererAvis(id: string, publie: boolean): Promise<Resultat> {
  if (!z.uuid().safeParse(id).success || typeof publie !== "boolean") return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole(["admin", "gerant"]))) return REFUS;
  const sb = await createClient();
  const { data, error } = await sb.from("avis").update({ publie }).eq("id", id).not("texte", "is", null).select("id");
  if (error || !data?.length) return { ok: false, message: "Avis introuvable ou sans texte (une note seule ne se publie pas)." };
  updateTag("avis");
  return { ok: true };
}
