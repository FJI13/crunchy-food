"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";
import { erreursParChamp, produitSchema } from "@/lib/equipe/catalogue";

type Resultat = { ok: true; id?: string; url?: string } | { ok: false; message: string; champs?: Record<string, string> };

const DIRECTION = ["admin", "gerant"] as const;
const REFUS = "Réservé au gérant et à l'administrateur.";
const OUPS = "Enregistrement impossible. Réessayez.";
const idProduit = z.string().regex(/^[a-z0-9-]{2,50}$/);

function erreurSql(error: { code?: string; message: string }): Resultat {
  return { ok: false, message: ["P0001", "P0002", "42501"].includes(error.code ?? "") ? error.message : OUPS };
}

/** Disponible / épuisé : la cuisine le peut aussi (fonction changer_disponibilite). Effet immédiat sur le site. */
export async function changerDisponibilite(produit: string, disponible: boolean): Promise<Resultat> {
  if (!idProduit.safeParse(produit).success || typeof disponible !== "boolean") return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole(["admin", "gerant", "cuisine"]))) return { ok: false, message: "Action réservée à l'équipe." };
  const { error } = await (await createClient()).rpc("changer_disponibilite", { p_produit: produit, p_disponible: disponible });
  if (error) return erreurSql(error);
  updateTag("carte");
  return { ok: true };
}

export async function enregistrerProduit(donnees: unknown): Promise<Resultat> {
  const v = produitSchema.safeParse(donnees);
  if (!v.success) return { ok: false, message: "Vérifiez les champs en rouge.", champs: erreursParChamp(v.error) };
  if (!(await membreAvecRole([...DIRECTION]))) return { ok: false, message: REFUS };
  const p = v.data;
  // Photo : fichier du site (« burger.jpg ») ou image envoyée dans le stockage Supabase.
  if (p.photo && !/^[a-z0-9-]+\.(jpe?g|png|webp)$/.test(p.photo) && !p.photo.startsWith(urlStockage())) {
    return { ok: false, message: "Photo invalide.", champs: { photo: "Envoyez la photo depuis ce formulaire." } };
  }
  const { data, error } = await (await createClient()).rpc("enregistrer_produit", {
    p_produit: {
      id: p.id,
      categorie_id: p.categorie_id,
      nom: p.nom,
      description: p.description,
      prix: p.prix,
      prix_barre: p.prix_barre,
      piquant: p.piquant,
      allergenes: p.allergenes,
      sticker: p.sticker,
      photo: p.photo,
      disponible: p.disponible,
    },
    p_tailles: p.tailles,
    p_viandes: p.viandes,
    p_nouveau: p.nouveau,
  });
  if (error) return erreurSql(error);
  updateTag("carte");
  return { ok: true, id: data ?? p.id };
}

/** « Supprimer » = retirer de la carte (archivé) : les anciennes commandes gardent leur référence. */
export async function archiverProduit(produit: string): Promise<Resultat> {
  if (!idProduit.safeParse(produit).success) return { ok: false, message: "Demande invalide." };
  if (!(await membreAvecRole([...DIRECTION]))) return { ok: false, message: REFUS };
  const sb = await createClient();
  const { count } = await sb.from("promotions").select("id", { count: "exact", head: true }).eq("produit_id", produit).eq("active", true);
  if (count) return { ok: false, message: "Ce produit a une promotion active : désactivez-la d'abord." };
  const { error, data } = await sb.from("produits").update({ actif: false }).eq("id", produit).select("id");
  if (error || !data?.length) return { ok: false, message: OUPS };
  updateTag("carte");
  return { ok: true };
}

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
type TypeImage = keyof typeof TYPES;

/** Type réel déduit des octets d'en-tête (magic bytes), pas du type annoncé par le client. */
function typeReel(octets: Uint8Array): TypeImage | null {
  if (octets.length >= 3 && octets[0] === 0xff && octets[1] === 0xd8 && octets[2] === 0xff) return "image/jpeg";
  if (octets.length >= 8 && octets[0] === 0x89 && octets[1] === 0x50 && octets[2] === 0x4e && octets[3] === 0x47 && octets[4] === 0x0d && octets[5] === 0x0a && octets[6] === 0x1a && octets[7] === 0x0a)
    return "image/png";
  // RIFF....WEBP
  if (octets.length >= 12 && octets[0] === 0x52 && octets[1] === 0x49 && octets[2] === 0x46 && octets[3] === 0x46 && octets[8] === 0x57 && octets[9] === 0x45 && octets[10] === 0x42 && octets[11] === 0x50)
    return "image/webp";
  return null;
}

function urlStockage() {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/produits/`;
}

/** Envoie la photo dans le stockage (5 Mo max, JPG / PNG / WebP) et renvoie son adresse publique. */
export async function televerserPhoto(formulaire: FormData): Promise<Resultat> {
  if (!(await membreAvecRole([...DIRECTION]))) return { ok: false, message: REFUS };
  const fichier = formulaire.get("photo");
  if (!(fichier instanceof File) || !fichier.size) return { ok: false, message: "Choisissez une image." };
  if (fichier.size > 5 * 1024 * 1024) return { ok: false, message: "Image trop lourde : 5 Mo maximum." };
  // Type déterminé par les octets d'en-tête, jamais par fichier.type (fourni par le client).
  const octets = new Uint8Array(await fichier.slice(0, 12).arrayBuffer());
  const type = typeReel(octets);
  if (!type) return { ok: false, message: "Format accepté : JPG, PNG ou WebP." };
  const chemin = `${crypto.randomUUID()}.${TYPES[type]}`;
  const { error } = await createAdminClient()
    .storage.from("produits")
    .upload(chemin, fichier, { contentType: type, cacheControl: "31536000", upsert: false });
  if (error) return { ok: false, message: "Envoi de la photo impossible. Réessayez." };
  return { ok: true, url: urlStockage() + chemin };
}
