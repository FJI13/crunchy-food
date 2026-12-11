"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";
import { motDePasseLivreur, PIN } from "@/lib/equipe/livreurs";
import { telephoneValide } from "@/lib/commande/schema";
import { telephoneNormalise } from "@/lib/compte/schema";

type Resultat = { ok: true } | { ok: false; message: string };

const BLOQUE = "Compte bloqué. Appelez le restaurant pour le débloquer.";
const INCONNU = "Numéro ou code PIN incorrect.";

/**
 * Connexion du livreur : téléphone + PIN. Le serveur vérifie les essais restants (3, puis blocage
 * jusqu'à un nouveau PIN donné par le gérant), puis ouvre la session avec le mot de passe dérivé du PIN.
 */
export async function connecterLivreur(telephone: string, pin: string): Promise<Resultat> {
  if (typeof telephone !== "string" || !telephoneValide(telephone)) return { ok: false, message: "Numéro invalide : 10 chiffres, par exemple 07 48 21 90 13." };
  if (typeof pin !== "string" || !PIN.test(pin)) return { ok: false, message: "Saisissez les 4 chiffres du code PIN." };

  const adm = createAdminClient();
  const { data: profil } = await adm
    .from("profils")
    .select("id, email, actif")
    .eq("telephone", telephoneNormalise(telephone))
    .eq("role", "livreur")
    .maybeSingle();
  // Numéro inconnu ou compte désactivé : même message, sans dire lequel.
  if (!profil?.email || !profil.actif) return { ok: false, message: INCONNU };

  // Consomme un essai de façon ATOMIQUE en base (check + décrément indivisibles) : des tentatives
  // concurrentes ne peuvent plus tester plus de PIN que d'essais réellement disponibles.
  const { data: reste } = await adm.rpc("consommer_essai_livreur", { p_id: profil.id });
  if (reste === null || reste < 0) return { ok: false, message: BLOQUE };

  const sb = await createClient();
  const { error } = await sb.auth.signInWithPassword({ email: profil.email, password: motDePasseLivreur(profil.id, pin) });
  if (error) {
    return { ok: false, message: reste > 0 ? `Code PIN incorrect. Il vous reste ${reste} essai${reste > 1 ? "s" : ""}.` : BLOQUE };
  }
  // Connexion réussie : on recrédite les essais.
  await adm.rpc("reinitialiser_essais_livreur", { p_id: profil.id });
  return { ok: true };
}

export async function deconnecterLivreur() {
  const sb = await createClient();
  const { data } = await sb.auth.getClaims();
  // En partant, le livreur ne reçoit plus de course.
  if (data?.claims.sub) await sb.from("livreurs").update({ statut: "hors_service" }).eq("id", data.claims.sub);
  await sb.auth.signOut();
  redirect("/livreur/connexion");
}

const id = z.uuid();
const OUPS = "Action impossible pour le moment. Réessayez.";
function erreur(e: { code?: string; message: string }): Resultat {
  return { ok: false, message: ["P0001", "42501"].includes(e.code ?? "") ? e.message : OUPS };
}

/** Récupérée → en route → livrée (en espèces : montant reçu ≥ total, vérifié en base). */
export async function avancerCourse(commande: string, vers: string, especesRecues?: number): Promise<Resultat> {
  const v = z.enum(["recuperee", "en_route", "livree"]).safeParse(vers);
  if (!id.safeParse(commande).success || !v.success) return { ok: false, message: "Demande invalide." };
  if (especesRecues !== undefined && (!Number.isInteger(especesRecues) || especesRecues < 0 || especesRecues > 10_000_000))
    return { ok: false, message: "Montant reçu invalide." };
  if (!(await membreAvecRole(["livreur"]))) return { ok: false, message: "Action réservée aux livreurs." };
  const { error } = await (await createClient()).rpc("etape_livreur", {
    p_commande: commande,
    p_etape: v.data,
    p_especes: especesRecues as number,
  });
  return error ? erreur(error) : { ok: true };
}

export async function signalerProbleme(commande: string, motif: string): Promise<Resultat> {
  const m = z.enum(["injoignable", "adresse_introuvable", "client_absent", "refus_client"]).safeParse(motif);
  if (!id.safeParse(commande).success || !m.success) return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole(["livreur"]))) return { ok: false, message: "Action réservée aux livreurs." };
  const { error } = await (await createClient()).rpc("signaler_probleme", { p_commande: commande, p_motif: m.data });
  return error ? erreur(error) : { ok: true };
}

/** Disponible ou en pause (le restaurant ne lui attribue plus de nouvelle course). */
export async function changerDispo(disponible: boolean): Promise<Resultat> {
  if (typeof disponible !== "boolean") return { ok: false, message: "Demande invalide." };
  const moi = await membreAvecRole(["livreur"]);
  if (!moi) return { ok: false, message: "Action réservée aux livreurs." };
  const { error } = await (await createClient())
    .from("livreurs")
    .update({ statut: disponible ? "disponible" : "hors_service" })
    .eq("id", moi.id);
  return error ? { ok: false, message: OUPS } : { ok: true };
}
