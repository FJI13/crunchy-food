"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { membreAvecRole } from "@/lib/equipe/session";
import { motDePasseProvisoire } from "@/lib/equipe/mot-de-passe";

type Resultat<T = object> = ({ ok: true } & T) | { ok: false; message: string };

const DIRECTION = ["admin", "gerant"] as const;
const REFUS = { ok: false as const, message: "Réservé au gérant et à l'administrateur." };
const id = z.uuid();

async function estClient(client: string) {
  const { data } = await createAdminClient().from("profils").select("role").eq("id", client).maybeSingle();
  return data?.role === "client";
}

export type FicheClient = {
  adresses: { libelle: string; zone: string | null; quartier: string; repere: string | null; par_defaut: boolean }[];
  commandes: { numero: number; statut: string; total: number; created_at: string; paiement_moyen: string }[];
};

/** Adresses et dernières commandes d'un client (lues avec la clé secrète après la garde de rôle). */
export async function ficheClient(client: string): Promise<Resultat<{ fiche: FicheClient }>> {
  if (!id.safeParse(client).success) return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole([...DIRECTION]))) return REFUS;
  if (!(await estClient(client))) return { ok: false, message: "Client introuvable." };
  const sb = createAdminClient();
  const [adresses, commandes] = await Promise.all([
    sb.from("adresses").select("libelle, quartier, repere, par_defaut, zone:zones_livraison(nom)").eq("user_id", client).order("par_defaut", { ascending: false }),
    sb.from("commandes").select("numero, statut, total, created_at, paiement_moyen").eq("user_id", client).order("created_at", { ascending: false }).limit(20),
  ]);
  if (adresses.error || commandes.error) return { ok: false, message: "Lecture impossible. Réessayez." };
  return {
    ok: true,
    fiche: {
      adresses: adresses.data.map(({ zone, ...a }) => ({ ...a, zone: (zone as { nom: string } | null)?.nom ?? null })),
      commandes: commandes.data,
    },
  };
}

/**
 * Mot de passe oublié sans SMS ni e-mail : un mot de passe provisoire, affiché UNE fois à l'équipe,
 * à dicter au client par téléphone. Le client le change ensuite dans « Mon compte ».
 */
export async function reinitialiserMotDePasse(client: string): Promise<Resultat<{ motDePasse: string }>> {
  if (!id.safeParse(client).success) return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole([...DIRECTION]))) return REFUS;
  if (!(await estClient(client))) return { ok: false, message: "Client introuvable." };
  const motDePasse = motDePasseProvisoire();
  const { error } = await createAdminClient().auth.admin.updateUserById(client, { password: motDePasse });
  if (error) return { ok: false, message: "Réinitialisation impossible. Réessayez." };
  return { ok: true, motDePasse };
}

/** Désactive (ou réactive) un compte client : il ne peut plus se connecter. */
export async function activerClient(client: string, actif: boolean): Promise<Resultat> {
  if (!id.safeParse(client).success || typeof actif !== "boolean") return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole([...DIRECTION]))) return REFUS;
  if (!(await estClient(client))) return { ok: false, message: "Client introuvable." };
  const sb = createAdminClient();
  const { error } = await sb.from("profils").update({ actif }).eq("id", client);
  if (error) return { ok: false, message: "Enregistrement impossible. Réessayez." };
  // Bannissement côté Auth : la session en cours n'est plus renouvelée.
  await sb.auth.admin.updateUserById(client, { ban_duration: actif ? "none" : "876000h" });
  return { ok: true };
}
