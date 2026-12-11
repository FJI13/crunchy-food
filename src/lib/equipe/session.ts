import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { accueilDuRole, PAGES_ADMIN, peutVoir, type PageAdmin, type RoleEquipe } from "./droits";

export type MembreEquipe = {
  id: string;
  role: RoleEquipe;
  prenom: string | null;
  nom: string | null;
};

/**
 * Membre de l'équipe connecté (actif, rôle autre que client), ou null.
 * Lit les cookies : à appeler sous <Suspense>. Mis en commun pour la requête (cache React).
 */
export const getEquipe = cache(async (): Promise<MembreEquipe | null> => (await getAcces()).membre);

/** Session et membre de l'équipe : distingue « pas connecté » de « connecté mais client ». */
const getAcces = cache(async (): Promise<{ connecte: boolean; membre: MembreEquipe | null }> => {
  const sb = await createClient();
  const { data: claims } = await sb.auth.getClaims();
  const id = claims?.claims.sub;
  if (!id) return { connecte: false, membre: null };
  const { data } = await sb.from("profils").select("role, prenom, nom, actif").eq("id", id).maybeSingle();
  if (!data || !data.actif || data.role === "client") return { connecte: true, membre: null };
  return { connecte: true, membre: { id, role: data.role, prenom: data.prenom, nom: data.nom } };
});

/**
 * Membre de l'équipe ou redirection : vers la connexion si personne n'est connecté,
 * vers l'espace client si le compte connecté n'est pas un compte de l'équipe
 * (la connexion renverrait sinon vers l'administration : boucle).
 */
export async function exigerEquipe(suite: string): Promise<MembreEquipe> {
  const { connecte, membre } = await getAcces();
  if (membre) return membre;
  redirect(connecte ? "/compte" : `/connexion?suite=${encodeURIComponent(suite)}`);
}

/**
 * Garde d'une page d'administration : redirige vers la connexion si personne n'est connecté,
 * vers la page d'accueil du rôle si la page n'est pas autorisée. À appeler dans CHAQUE page
 * (un gabarit ne protège pas les pages qu'il enveloppe : elles s'exécutent en parallèle).
 */
export async function exigerPage(page: PageAdmin): Promise<MembreEquipe> {
  const membre = await exigerEquipe(PAGES_ADMIN[page].chemin);
  if (!peutVoir(membre.role, page)) redirect(accueilDuRole(membre.role));
  return membre;
}

/** Garde de l'espace livreur : connexion par PIN si personne n'est connecté, sinon l'espace du rôle. */
export async function exigerLivreur(): Promise<MembreEquipe> {
  const { connecte, membre } = await getAcces();
  if (!connecte) redirect("/livreur/connexion");
  if (!membre) redirect("/compte");
  if (membre.role !== "livreur") redirect(accueilDuRole(membre.role));
  return membre;
}

/** Garde d'une action serveur : renvoie le membre si son rôle est autorisé, sinon null. */
export async function membreAvecRole(roles: RoleEquipe[]): Promise<MembreEquipe | null> {
  const membre = await getEquipe();
  return membre && roles.includes(membre.role) ? membre : null;
}

