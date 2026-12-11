"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { panierSchema, type ResultatCommande } from "@/lib/commande/schema";

const jeton = z.uuid();

/**
 * Crée la commande. Les montants sont recalculés par public.passer_commande :
 * le navigateur n'envoie que des identifiants et des quantités.
 */
export async function passerCommande(donnees: unknown): Promise<ResultatCommande> {
  const analyse = panierSchema.safeParse(donnees);
  if (!analyse.success) {
    const champs: Record<string, string> = {};
    for (const i of analyse.error.issues) {
      const cle = i.path.join(".");
      if (!champs[cle]) champs[cle] = i.message;
    }
    return { ok: false, message: "Vérifiez les champs en rouge.", champs };
  }
  const p = analyse.data;

  // Utilisateur connecté (vérifié par Supabase), sinon commande sans compte.
  const sb = await createClient();
  const { data: claims } = await sb.auth.getClaims();
  const userId = claims?.claims.sub ?? null;

  const { data, error } = await createAdminClient().rpc("passer_commande", {
    p_panier: {
      client: p.client,
      mode: p.mode,
      zone_id: p.zone_id,
      quartier: p.quartier,
      repere: p.repere,
      paiement: p.paiement,
      promo: p.promo,
      programmee_pour: p.programmee_pour,
      lignes: p.lignes,
    },
    ...(userId ? { p_user: userId } : {}),
  });

  if (error) {
    // P0001 : message métier rédigé pour le client (« Bouye est épuisé… »).
    if (error.code === "P0001") return { ok: false, message: error.message };
    console.error("passer_commande", error.code, error.message);
    return { ok: false, message: "La commande n'a pas pu être enregistrée. Réessayez dans un instant." };
  }
  const c = data?.[0];
  if (!c) return { ok: false, message: "La commande n'a pas pu être enregistrée. Réessayez dans un instant." };
  // Le paiement réel (agrégateur, Lot F) sera lancé ici avec p.numero_paiement.
  return { ok: true, token: c.suivi_token, numero: c.numero, total: c.total };
}

/**
 * Développement uniquement : simule la réponse de l'opérateur mobile money.
 * Remplacé au Lot F par le webhook vérifié de l'agrégateur.
 */
export async function simulerPaiement(token: string, issue: "reussi" | "echoue" | "annule" | "relance") {
  // Démo uniquement : activé par PAIEMENT_SIMULE=1 (y compris en production tant que le paiement réel
  // n'existe pas). À RETIRER au Lot F : « réussi » ne devra venir QUE du webhook signé de l'agrégateur.
  if (process.env.PAIEMENT_SIMULE !== "1") return { ok: false as const };
  if (!jeton.safeParse(token).success) return { ok: false as const };
  if (!z.enum(["reussi", "echoue", "annule", "relance"]).safeParse(issue).success) return { ok: false as const };
  const sb = createAdminClient();
  const maj =
    issue === "reussi"
      ? { paiement_statut: "reussi" as const }
      : issue === "echoue"
        ? { paiement_statut: "echoue" as const }
        : issue === "annule"
          ? { paiement_statut: "echoue" as const, statut: "annulee" as const, motif_annulation: "Paiement annulé par le client" }
          : { paiement_statut: "en_attente" as const };
  const { error } = await sb
    .from("commandes")
    .update(maj)
    .eq("suivi_token", token)
    .eq("statut", "nouvelle")
    .neq("paiement_statut", "reussi");
  return { ok: !error };
}

/** Note en piments après livraison, via le lien de suivi (une seule note par commande). */
export async function noterCommande(token: string, note: number) {
  if (!jeton.safeParse(token).success || !Number.isInteger(note) || note < 1 || note > 5) return { ok: false };
  const sb = createAdminClient();
  const { data: c } = await sb
    .from("commandes")
    .select("id, user_id, client_nom, quartier, statut")
    .eq("suivi_token", token)
    .single();
  if (!c || c.statut !== "livree") return { ok: false };
  const { error } = await sb.from("avis").upsert(
    {
      commande_id: c.id,
      user_id: c.user_id,
      auteur_nom: c.client_nom.split(" ")[0],
      quartier: c.quartier,
      note,
      texte: null,
      publie: false,
    },
    { onConflict: "commande_id" },
  );
  return { ok: !error };
}
