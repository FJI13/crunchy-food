"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { accueilDuRole } from "@/lib/equipe/droits";
import {
  adresseSchema,
  avisSchema,
  champsEnErreur,
  connexionSchema,
  inscriptionSchema,
  motDePasseSchema,
  profilSchema,
  telephoneNormalise,
  type Resultat,
} from "@/lib/compte/schema";

const INVALIDE = "Vérifiez les champs en rouge.";
const OUPS = "Une erreur est survenue. Réessayez dans un instant.";

/** Client lié à l'utilisateur connecté (vérifié par Supabase), sinon null. */
async function utilisateur() {
  const sb = await createClient();
  const { data } = await sb.auth.getClaims();
  const id = data?.claims.sub;
  return id ? { sb, id } : null;
}

async function telephoneDejaPris(telephone: string, saufId?: string) {
  let q = createAdminClient().from("profils").select("id").eq("telephone", telephone);
  if (saufId) q = q.neq("id", saufId);
  const { data } = await q.limit(1);
  return !!data?.length;
}

/* Inscription · connexion · déconnexion ------------------------------------- */

/** Crée le compte côté serveur (inscriptions publiques fermées dans Supabase), puis ouvre la session. */
export async function inscrire(donnees: unknown, piege?: string): Promise<Resultat> {
  if (piege) return { ok: false, message: OUPS };
  const a = inscriptionSchema.safeParse(donnees);
  if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
  const v = a.data;
  const telephone = telephoneNormalise(v.telephone);

  if (await telephoneDejaPris(telephone))
    return { ok: false, message: INVALIDE, champs: { telephone: "Ce numéro a déjà un compte. Connectez-vous." } };

  const { error } = await createAdminClient().auth.admin.createUser({
    email: v.email,
    password: v.motDePasse,
    email_confirm: true,
    user_metadata: { prenom: v.prenom, nom: v.nom, telephone, promos_sms: v.promosSms },
  });
  if (error) {
    if (error.code === "email_exists")
      return { ok: false, message: INVALIDE, champs: { email: "Cette adresse a déjà un compte. Connectez-vous." } };
    if (error.code === "weak_password") return { ok: false, message: INVALIDE, champs: { motDePasse: "Mot de passe trop faible." } };
    console.error("inscription", error.code, error.message);
    return { ok: false, message: OUPS };
  }

  const { error: e2 } = await (await createClient()).auth.signInWithPassword({ email: v.email, password: v.motDePasse });
  if (e2) return { ok: false, message: "Compte créé. Connectez-vous pour continuer." };
  return { ok: true };
}

/** Connexion par téléphone (l'e-mail est retrouvé côté serveur, jamais renvoyé) ou par e-mail. */
export async function connecter(donnees: unknown): Promise<Resultat & { destination?: string }> {
  const a = connexionSchema.safeParse(donnees);
  if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
  const v = a.data;
  const refus: Resultat = { ok: false, message: "Identifiant ou mot de passe incorrect." };

  let email = v.par === "mail" ? v.identifiant : null;
  if (v.par === "tel") {
    const { data } = await createAdminClient()
      .from("profils")
      .select("email")
      .eq("telephone", telephoneNormalise(v.identifiant))
      .maybeSingle();
    email = data?.email ?? null;
  }
  if (!email) return refus;

  const sb = await createClient();
  const { data, error } = await sb.auth.signInWithPassword({ email, password: v.motDePasse });
  if (error || !data.user) return refus;

  const { data: profil } = await sb.from("profils").select("actif, role").eq("id", data.user.id).single();
  if (profil && !profil.actif) {
    await sb.auth.signOut();
    return { ok: false, message: "Ce compte est désactivé. Contactez le restaurant." };
  }
  // Équipe : direction son espace (administration ou livreur) si aucune page n'est demandée.
  return profil && profil.role !== "client" ? { ok: true, destination: accueilDuRole(profil.role) } : { ok: true };
}

export async function deconnecter(): Promise<Resultat> {
  await (await createClient()).auth.signOut();
  return { ok: true };
}

/* Profil --------------------------------------------------------------------- */

export async function enregistrerProfil(donnees: unknown): Promise<Resultat> {
  const u = await utilisateur();
  if (!u) return { ok: false, message: "Session expirée. Reconnectez-vous." };
  const a = profilSchema.safeParse(donnees);
  if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
  const v = a.data;
  const telephone = telephoneNormalise(v.telephone);

  if (await telephoneDejaPris(telephone, u.id))
    return { ok: false, message: INVALIDE, champs: { telephone: "Ce numéro est déjà utilisé par un autre compte." } };

  const admin = createAdminClient();
  const { data: actuel } = await admin.from("profils").select("email, telephone").eq("id", u.id).single();
  if (!actuel) return { ok: false, message: OUPS };

  if (v.email !== actuel.email) {
    const { error } = await admin.auth.admin.updateUserById(u.id, { email: v.email, email_confirm: true });
    if (error) {
      if (error.code === "email_exists")
        return { ok: false, message: INVALIDE, champs: { email: "Cette adresse est déjà utilisée par un autre compte." } };
      console.error("profil e-mail", error.code, error.message);
      return { ok: false, message: OUPS };
    }
  }
  // E-mail et téléphone : protégés contre la modification directe (trigger), écrits ici avec la clé serveur.
  const { error } = await admin
    .from("profils")
    .update({ prenom: v.prenom, nom: v.nom, telephone, promos_sms: v.promosSms })
    .eq("id", u.id);
  if (error) {
    console.error("profil", error.code, error.message);
    return { ok: false, message: OUPS };
  }
  return { ok: true };
}

export async function changerMotDePasse(donnees: unknown): Promise<Resultat> {
  const u = await utilisateur();
  if (!u) return { ok: false, message: "Session expirée. Reconnectez-vous." };
  const a = motDePasseSchema.safeParse(donnees);
  if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
  const { error } = await u.sb.auth.updateUser({ password: a.data.nouveau });
  if (error) {
    if (error.code === "same_password") return { ok: false, message: INVALIDE, champs: { nouveau: "C'est déjà votre mot de passe actuel." } };
    console.error("mot de passe", error.code, error.message);
    return { ok: false, message: OUPS };
  }
  return { ok: true };
}

/* Adresses (RLS : uniquement les siennes) ----------------------------------- */

export async function enregistrerAdresse(donnees: unknown): Promise<Resultat> {
  const u = await utilisateur();
  if (!u) return { ok: false, message: "Session expirée. Reconnectez-vous." };
  const a = adresseSchema.safeParse(donnees);
  if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
  const v = a.data;
  const champs = { libelle: v.libelle, zone_id: v.zoneId, quartier: v.quartier, repere: v.repere };

  if (v.id) {
    const { error } = await u.sb.from("adresses").update(champs).eq("id", v.id).eq("user_id", u.id);
    if (error) return { ok: false, message: OUPS };
    return { ok: true };
  }
  const { count } = await u.sb.from("adresses").select("id", { count: "exact", head: true }).eq("user_id", u.id);
  if ((count ?? 0) >= 10) return { ok: false, message: "10 adresses au maximum. Supprimez-en une pour en ajouter." };
  const { error } = await u.sb.from("adresses").insert({ ...champs, user_id: u.id, par_defaut: !count });
  if (error) {
    console.error("adresse", error.code, error.message);
    return { ok: false, message: OUPS };
  }
  return { ok: true };
}

export async function adresseParDefaut(id: string): Promise<Resultat> {
  const u = await utilisateur();
  if (!u || !z.uuid().safeParse(id).success) return { ok: false, message: OUPS };
  await u.sb.from("adresses").update({ par_defaut: false }).eq("user_id", u.id).eq("par_defaut", true);
  const { error } = await u.sb.from("adresses").update({ par_defaut: true }).eq("id", id).eq("user_id", u.id);
  return error ? { ok: false, message: OUPS } : { ok: true };
}

export async function supprimerAdresse(id: string): Promise<Resultat> {
  const u = await utilisateur();
  if (!u || !z.uuid().safeParse(id).success) return { ok: false, message: OUPS };
  const { data: suppr, error } = await u.sb.from("adresses").delete().eq("id", id).eq("user_id", u.id).select("par_defaut").single();
  if (error) return { ok: false, message: OUPS };
  if (suppr?.par_defaut) {
    const { data: autre } = await u.sb.from("adresses").select("id").eq("user_id", u.id).order("created_at").limit(1).maybeSingle();
    if (autre) await u.sb.from("adresses").update({ par_defaut: true }).eq("id", autre.id);
  }
  return { ok: true };
}

/* Favoris -------------------------------------------------------------------- */

export async function basculerFavori(produitId: string): Promise<{ ok: boolean; favori: boolean; connecte: boolean }> {
  const u = await utilisateur();
  if (!u) return { ok: false, favori: false, connecte: false };
  if (!z.string().min(1).max(80).safeParse(produitId).success) return { ok: false, favori: false, connecte: true };
  const { data: existe } = await u.sb.from("favoris").select("produit_id").eq("user_id", u.id).eq("produit_id", produitId).maybeSingle();
  const { error } = existe
    ? await u.sb.from("favoris").delete().eq("user_id", u.id).eq("produit_id", produitId)
    : await u.sb.from("favoris").insert({ user_id: u.id, produit_id: produitId });
  return { ok: !error, favori: error ? !!existe : !existe, connecte: true };
}

/* Avis ----------------------------------------------------------------------- */

/** Avis sur une commande livrée du client. Publié après relecture (publie = false). */
export async function publierAvis(donnees: unknown): Promise<Resultat> {
  const u = await utilisateur();
  if (!u) return { ok: false, message: "Session expirée. Reconnectez-vous." };
  const a = avisSchema.safeParse(donnees);
  if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
  const v = a.data;

  // Lecture avec la RLS : la commande doit appartenir au client.
  const { data: c } = await u.sb.from("commandes").select("id, statut, quartier, client_nom").eq("id", v.commandeId).eq("user_id", u.id).maybeSingle();
  if (!c || c.statut !== "livree") return { ok: false, message: "Seules vos commandes livrées peuvent recevoir un avis." };
  const { data: profil } = await u.sb.from("profils").select("prenom").eq("id", u.id).single();

  const { error } = await createAdminClient()
    .from("avis")
    .upsert(
      {
        commande_id: c.id,
        user_id: u.id,
        auteur_nom: profil?.prenom || c.client_nom.split(" ")[0],
        quartier: c.quartier,
        plat: v.plat,
        note: v.note,
        texte: v.texte,
        publie: false,
      },
      { onConflict: "commande_id" },
    );
  if (error) {
    console.error("avis", error.code, error.message);
    return { ok: false, message: OUPS };
  }
  return { ok: true };
}
