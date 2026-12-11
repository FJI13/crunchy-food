"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { membreAvecRole } from "@/lib/equipe/session";
import { motDePasseProvisoire } from "@/lib/equipe/mot-de-passe";
import { telephoneValide } from "@/lib/commande/schema";
import { telephoneNormalise } from "@/lib/compte/schema";

type Resultat<T = object> = ({ ok: true } & T) | { ok: false; message: string; champs?: Record<string, string> };

const REFUS = { ok: false as const, message: "Réservé à l'administrateur." };
const OUPS = { ok: false as const, message: "Action impossible. Réessayez." };
const ROLES_BUREAU = ["admin", "gerant", "cuisine"] as const;
const id = z.uuid();

const inviteSchema = z.object({
  prenom: z.string().trim().min(1, "Indiquez le prénom.").max(60),
  nom: z.string().trim().min(1, "Indiquez le nom.").max(80),
  email: z.email("Adresse e-mail invalide.").transform((e) => e.toLowerCase()),
  telephone: z.string().refine((t) => !t.trim() || telephoneValide(t), "Numéro invalide : 10 chiffres."),
  role: z.enum(ROLES_BUREAU),
});

/**
 * Crée le compte d'un membre de l'équipe (gérant, cuisine, administrateur) avec un mot de passe provisoire
 * affiché une seule fois. Les livreurs se créent dans Livraison (connexion par PIN).
 */
export async function inviterMembre(donnees: unknown): Promise<Resultat<{ motDePasse: string }>> {
  const v = inviteSchema.safeParse(donnees);
  if (!v.success) {
    const champs: Record<string, string> = {};
    for (const i of v.error.issues) champs[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Vérifiez les champs en rouge.", champs };
  }
  if (!(await membreAvecRole(["admin"]))) return REFUS;
  const sb = createAdminClient();
  const telephone = v.data.telephone.trim() ? telephoneNormalise(v.data.telephone) : null;
  const [mail, tel] = await Promise.all([
    sb.from("profils").select("id").eq("email", v.data.email).limit(1),
    telephone ? sb.from("profils").select("id").eq("telephone", telephone).limit(1) : Promise.resolve({ data: [] }),
  ]);
  if (mail.data?.length) return { ok: false, message: "Adresse déjà utilisée.", champs: { email: "Cette adresse a déjà un compte." } };
  if (tel.data?.length) return { ok: false, message: "Numéro déjà utilisé.", champs: { telephone: "Ce numéro a déjà un compte." } };

  const motDePasse = motDePasseProvisoire();
  const { data, error } = await sb.auth.admin.createUser({
    email: v.data.email,
    password: motDePasse,
    email_confirm: true,
    user_metadata: { prenom: v.data.prenom, nom: v.data.nom, telephone: telephone ?? "" },
  });
  if (error || !data.user) return { ok: false, message: "Création du compte impossible. Réessayez." };
  const { error: e2 } = await sb.from("profils").update({ role: v.data.role }).eq("id", data.user.id);
  if (e2) {
    await sb.auth.admin.deleteUser(data.user.id);
    return OUPS;
  }
  return { ok: true, motDePasse };
}

/** Contrôles communs : pas soi-même, pas un client, et toujours au moins un administrateur actif. */
async function cible(membre: string, moi: string, retireUnAdmin: boolean) {
  if (membre === moi) return "Vous ne pouvez pas modifier votre propre compte ici.";
  const sb = createAdminClient();
  const { data } = await sb.from("profils").select("role, actif").eq("id", membre).maybeSingle();
  if (!data || data.role === "client") return "Membre introuvable.";
  if (retireUnAdmin && data.role === "admin") {
    const { count } = await sb.from("profils").select("id", { count: "exact", head: true }).eq("role", "admin").eq("actif", true);
    if ((count ?? 0) <= 1) return "Il faut garder au moins un administrateur actif.";
  }
  return data.role;
}

export async function changerRole(membre: string, role: string): Promise<Resultat> {
  const r = z.enum(ROLES_BUREAU).safeParse(role);
  if (!id.safeParse(membre).success || !r.success) return { ok: false, message: "Demande invalide." };
  const moi = await membreAvecRole(["admin"]);
  if (!moi) return REFUS;
  const actuel = await cible(membre, moi.id, r.data !== "admin");
  if (actuel === "livreur") return { ok: false, message: "Un livreur garde son rôle : créez un compte séparé pour l'équipe." };
  if (!["admin", "gerant", "cuisine"].includes(actuel)) return { ok: false, message: actuel };
  const { error } = await createAdminClient().from("profils").update({ role: r.data }).eq("id", membre);
  return error ? OUPS : { ok: true };
}

export async function activerMembre(membre: string, actif: boolean): Promise<Resultat> {
  if (!id.safeParse(membre).success || typeof actif !== "boolean") return { ok: false, message: "Demande invalide." };
  const moi = await membreAvecRole(["admin"]);
  if (!moi) return REFUS;
  const actuel = await cible(membre, moi.id, !actif);
  if (!["admin", "gerant", "cuisine", "livreur"].includes(actuel)) return { ok: false, message: actuel };
  const sb = createAdminClient();
  const { error } = await sb.from("profils").update({ actif }).eq("id", membre);
  if (error) return OUPS;
  await sb.auth.admin.updateUserById(membre, { ban_duration: actif ? "none" : "876000h" });
  if (!actif && actuel === "livreur") await sb.from("livreurs").update({ statut: "hors_service" }).eq("id", membre);
  return { ok: true };
}

/** Mot de passe provisoire pour un membre de bureau (les livreurs changent de PIN dans Livraison). */
export async function reinitialiserMembre(membre: string): Promise<Resultat<{ motDePasse: string }>> {
  if (!id.safeParse(membre).success) return { ok: false, message: "Demande invalide." };
  const moi = await membreAvecRole(["admin"]);
  if (!moi) return REFUS;
  const actuel = await cible(membre, moi.id, false);
  if (actuel === "livreur") return { ok: false, message: "Pour un livreur, définissez un nouveau PIN dans Livraison." };
  if (!["admin", "gerant", "cuisine"].includes(actuel)) return { ok: false, message: actuel };
  const motDePasse = motDePasseProvisoire();
  const { error } = await createAdminClient().auth.admin.updateUserById(membre, { password: motDePasse });
  return error ? OUPS : { ok: true, motDePasse };
}
