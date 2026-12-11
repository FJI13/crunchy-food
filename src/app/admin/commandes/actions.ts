"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";

type Resultat = { ok: true } | { ok: false; message: string };

const id = z.uuid();
const statut = z.enum(["acceptee", "preparation", "prete", "livraison", "livree"]);
const OUPS = "Action impossible pour le moment. Réessayez.";
const CUISINE = ["admin", "gerant", "cuisine"] as const;

// Les fonctions SQL renvoient des messages déjà rédigés pour l'équipe (P0001, 42501).
function messageDe(error: { code?: string; message: string } | null): Resultat {
  if (!error) return { ok: true };
  return { ok: false, message: error.code === "P0001" || error.code === "42501" || error.code === "P0002" ? error.message : OUPS };
}

/** Fait passer une commande à l'étape suivante (transition vérifiée en base). */
export async function avancerCommande(commande: string, vers: string): Promise<Resultat> {
  const c = id.safeParse(commande);
  const s = statut.safeParse(vers);
  if (!c.success || !s.success) return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole([...CUISINE]))) return { ok: false, message: "Action réservée à l'équipe du restaurant." };
  const { error } = await (await createClient()).rpc("changer_statut_commande", { p_commande: c.data, p_statut: s.data });
  return messageDe(error);
}

const refusSchema = z.object({
  commande: id,
  motif: z.string().trim().min(3, "Choisissez un motif.").max(120),
  message: z.string().trim().max(160).optional(),
});

/** Refus (commande nouvelle) ou annulation (gérant, administrateur) avec motif. */
export async function refuserCommande(donnees: unknown): Promise<Resultat> {
  const v = refusSchema.safeParse(donnees);
  if (!v.success) return { ok: false, message: v.error.issues[0]?.message ?? "Demande invalide." };
  if (!(await membreAvecRole([...CUISINE]))) return { ok: false, message: "Action réservée à l'équipe du restaurant." };
  const motif = v.data.message ? `${v.data.motif} · ${v.data.message}` : v.data.motif;
  const { error } = await (await createClient()).rpc("changer_statut_commande", {
    p_commande: v.data.commande,
    p_statut: "annulee",
    p_motif: motif,
  });
  return messageDe(error);
}

/** Attribue un livreur (ou le retire avec null). */
export async function attribuerLivreur(commande: string, livreur: string | null): Promise<Resultat> {
  const c = id.safeParse(commande);
  const l = id.nullable().safeParse(livreur);
  if (!c.success || !l.success) return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole([...CUISINE]))) return { ok: false, message: "Action réservée à l'équipe du restaurant." };
  const { error } = await (await createClient()).rpc("attribuer_livreur", { p_commande: c.data, p_livreur: l.data as string });
  return messageDe(error);
}
