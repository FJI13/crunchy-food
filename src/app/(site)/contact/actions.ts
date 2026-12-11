"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { messageSchema, telephoneNormalise, type ChampMessage, type ResultatMessage } from "@/lib/contact/schema";

const MAX_PAR_HEURE = 3;

/** Enregistre un message du formulaire de contact (lu par l'équipe dans l'admin). */
export async function envoyerMessage(donnees: unknown, piege?: string): Promise<ResultatMessage> {
  // Champ invisible rempli : robot. On répond comme si tout allait bien.
  if (piege) return { ok: true };

  const analyse = messageSchema.safeParse(donnees);
  if (!analyse.success) {
    const champs: Partial<Record<ChampMessage, string>> = {};
    for (const i of analyse.error.issues) {
      const cle = i.path[0] as ChampMessage;
      if (!champs[cle]) champs[cle] = i.message;
    }
    return { ok: false, message: "Vérifiez les champs en rouge.", champs };
  }
  const m = analyse.data;
  const telephone = telephoneNormalise(m.telephone);
  const sb = createAdminClient();

  const depuis = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await sb
    .from("messages_contact")
    .select("id", { count: "exact", head: true })
    .eq("telephone", telephone)
    .gte("created_at", depuis);
  if ((count ?? 0) >= MAX_PAR_HEURE)
    return { ok: false, message: "Vous nous avez déjà écrit plusieurs fois. Pour une réponse rapide, appelez-nous." };

  const { data: claims } = await (await createClient()).auth.getClaims();
  const { error } = await sb.from("messages_contact").insert({
    nom: m.nom,
    telephone,
    message: m.message,
    user_id: claims?.claims.sub ?? null,
  });
  if (error) {
    console.error("messages_contact", error.code, error.message);
    return { ok: false, message: "Le message n'a pas pu être envoyé. Réessayez dans un instant ou appelez-nous." };
  }
  return { ok: true };
}
