import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getCarte } from "@/lib/data/carte";
import { exigerLivreur } from "@/lib/equipe/session";

/** Livreur connecté (garde de rôle), son statut et le téléphone du restaurant, pour la coque des écrans. */
export async function chargerLivreur() {
  const membre = await exigerLivreur();
  const sb = await createClient();
  const [{ data: statut }, { restaurant }] = await Promise.all([
    sb.from("livreurs").select("statut").eq("id", membre.id).maybeSingle(),
    getCarte(),
  ]);
  const prenom = membre.prenom ?? "Livreur";
  const initiales = ((membre.prenom?.[0] ?? "") + (membre.nom?.[0] ?? "")).toUpperCase() || "L";
  return {
    sb,
    membre,
    coque: { prenom, initiales, disponible: statut?.statut !== "hors_service", telephoneRestaurant: restaurant.telephone },
  };
}
