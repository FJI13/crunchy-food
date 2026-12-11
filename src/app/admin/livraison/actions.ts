"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";
import { emailLivreur, motDePasseLivreur, PIN, PIN_INTERDITS } from "@/lib/equipe/livreurs";
import { telephoneValide } from "@/lib/commande/schema";
import { telephoneNormalise } from "@/lib/compte/schema";

type Resultat = { ok: true } | { ok: false; message: string; champs?: Record<string, string> };

const DIRECTION = ["admin", "gerant"] as const;
const REFUS: Resultat = { ok: false, message: "Réservé au gérant et à l'administrateur." };
const OUPS: Resultat = { ok: false, message: "Enregistrement impossible. Réessayez." };

const pinSchema = z
  .string()
  .regex(PIN, "Le PIN fait 4 chiffres.")
  .refine((p) => !PIN_INTERDITS.has(p), "PIN trop facile à deviner : évitez 1234, 0000…");

/* Zones ---------------------------------------------------------------------- */

const zoneSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{1,60}$/),
    frais: z.number().int().min(0, "Frais invalides.").max(20_000, "Frais trop élevés."),
    delai_min: z.number().int().min(5, "5 min minimum.").max(180),
    delai_max: z.number().int().min(5).max(240),
    active: z.boolean(),
  })
  .refine((z) => z.delai_max >= z.delai_min, { path: ["delai_max"], message: "Le délai maximum doit suivre le minimum." });

export async function majZone(donnees: unknown): Promise<Resultat> {
  const v = zoneSchema.safeParse(donnees);
  if (!v.success) return { ok: false, message: v.error.issues[0]?.message ?? "Valeurs invalides." };
  if (!(await membreAvecRole([...DIRECTION]))) return REFUS;
  const { id, ...champs } = v.data;
  const { data, error } = await (await createClient()).from("zones_livraison").update(champs).eq("id", id).select("id");
  if (error || !data?.length) return OUPS;
  updateTag("carte");
  return { ok: true };
}

/* Livreurs ------------------------------------------------------------------- */

const livreurSchema = z.object({
  prenom: z.string().trim().min(1, "Indiquez le prénom.").max(60),
  nom: z.string().trim().min(1, "Indiquez le nom.").max(80),
  telephone: z.string().refine(telephoneValide, "Numéro invalide : 10 chiffres, par exemple 07 48 21 90 13."),
  pin: pinSchema,
});

/** Crée le compte d'un livreur (téléphone + PIN). Le mot de passe réel est dérivé du PIN côté serveur. */
export async function creerLivreur(donnees: unknown): Promise<Resultat> {
  const v = livreurSchema.safeParse(donnees);
  if (!v.success) {
    const champs: Record<string, string> = {};
    for (const i of v.error.issues) champs[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Vérifiez les champs en rouge.", champs };
  }
  if (!(await membreAvecRole([...DIRECTION]))) return REFUS;
  const telephone = telephoneNormalise(v.data.telephone);
  const sb = createAdminClient();
  const { data: pris } = await sb.from("profils").select("id").eq("telephone", telephone).limit(1);
  if (pris?.length) return { ok: false, message: "Numéro déjà utilisé.", champs: { telephone: "Ce numéro a déjà un compte." } };

  const { data: cree, error } = await sb.auth.admin.createUser({
    email: emailLivreur(telephone),
    password: randomBytes(24).toString("base64url"),
    email_confirm: true,
    user_metadata: { prenom: v.data.prenom, nom: v.data.nom, telephone },
  });
  if (error || !cree.user) return { ok: false, message: "Création du compte impossible. Réessayez." };
  const id = cree.user.id;
  const etapes = await Promise.all([
    sb.auth.admin.updateUserById(id, { password: motDePasseLivreur(id, v.data.pin) }),
    sb.from("profils").update({ role: "livreur" }).eq("id", id),
  ]);
  const suite = await sb.from("livreurs").insert({ id, statut: "hors_service" });
  const acces = await sb.from("acces_livreurs").insert({ id, essais_restants: 3, pin_defini_at: new Date().toISOString() });
  if (etapes.some((e) => e.error) || suite.error || acces.error) {
    await sb.auth.admin.deleteUser(id);
    return { ok: false, message: "Création du compte impossible. Réessayez." };
  }
  return { ok: true };
}

const idSchema = z.uuid();

async function estLivreur(id: string) {
  const { data } = await createAdminClient().from("profils").select("role").eq("id", id).maybeSingle();
  return data?.role === "livreur";
}

/** Nouveau PIN (oublié ou compte bloqué après 3 essais) : remet les essais à 3. */
export async function definirPin(livreur: string, pin: string): Promise<Resultat> {
  const p = pinSchema.safeParse(pin);
  if (!idSchema.safeParse(livreur).success) return { ok: false, message: "Demande invalide." };
  if (!p.success) return { ok: false, message: p.error.issues[0].message, champs: { pin: p.error.issues[0].message } };
  if (!(await membreAvecRole([...DIRECTION]))) return REFUS;
  if (!(await estLivreur(livreur))) return { ok: false, message: "Livreur introuvable." };
  const sb = createAdminClient();
  const { error } = await sb.auth.admin.updateUserById(livreur, { password: motDePasseLivreur(livreur, p.data) });
  if (error) return OUPS;
  await sb.from("acces_livreurs").upsert({ id: livreur, essais_restants: 3, pin_defini_at: new Date().toISOString() });
  return { ok: true };
}

export async function changerStatutLivreur(livreur: string, statut: string): Promise<Resultat> {
  const s = z.enum(["disponible", "en_course", "hors_service"]).safeParse(statut);
  if (!idSchema.safeParse(livreur).success || !s.success) return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole([...DIRECTION]))) return REFUS;
  const { data, error } = await (await createClient()).from("livreurs").update({ statut: s.data }).eq("id", livreur).select("id");
  if (error || !data?.length) return OUPS;
  return { ok: true };
}

/** Désactive (ou réactive) le compte d'un livreur : il ne peut plus se connecter ni recevoir de course. */
export async function activerLivreur(livreur: string, actif: boolean): Promise<Resultat> {
  if (!idSchema.safeParse(livreur).success || typeof actif !== "boolean") return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole([...DIRECTION]))) return REFUS;
  if (!(await estLivreur(livreur))) return { ok: false, message: "Livreur introuvable." };
  const sb = createAdminClient();
  if (!actif) {
    const { count } = await sb
      .from("commandes")
      .select("id", { count: "exact", head: true })
      .eq("livreur_id", livreur)
      .in("statut", ["livraison"]);
    if (count) return { ok: false, message: "Ce livreur a une course en cours : attendez la fin de la livraison." };
  }
  const { error } = await sb.from("profils").update({ actif }).eq("id", livreur);
  if (error) return OUPS;
  // Bannissement côté Auth : la session en cours n'est plus renouvelée.
  await sb.auth.admin.updateUserById(livreur, { ban_duration: actif ? "none" : "876000h" });
  if (!actif) await sb.from("livreurs").update({ statut: "hors_service" }).eq("id", livreur);
  return { ok: true };
}
