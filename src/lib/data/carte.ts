import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import type { Carte, Produit } from "@/lib/carte/types";

// Produits sans photo qui ont une illustration dans public/illus/.
const ILLUSTRATIONS = new Set(["alloco", "beignets", "bouye", "eau", "onion-rings", "soda"]);

function imageDe(id: string, photo: string | null) {
  // Photo envoyée depuis l'administration (adresse complète) ou fichier du site (public/photos/).
  if (photo) return photo.startsWith("https://") ? photo : `/photos/${photo}`;
  return ILLUSTRATIONS.has(id) ? `/illus/${id}.svg` : null;
}

function verifier<T>(res: { data: T | null; error: { message: string } | null }, quoi: string): T {
  if (res.error || res.data == null) throw new Error(`Lecture impossible (${quoi}) : ${res.error?.message ?? "vide"}`);
  return res.data;
}

/**
 * Toute la carte publique en une fois : partagée par le gabarit, la carte, le panier et la commande.
 * Mise en cache, invalidée par revalidateTag("carte") depuis l'admin.
 */
export async function getCarte(): Promise<Carte> {
  "use cache";
  cacheTag("carte");
  cacheLife("minutes");

  const sb = createPublicClient();
  const [restaurant, horaires, zones, categories, produits, options, sauces, supplements, promotions] = await Promise.all([
    sb.from("restaurant").select("*").eq("id", 1).single(),
    sb.from("horaires").select("*").order("jour"),
    sb.from("zones_livraison").select("*").order("ordre"),
    sb.from("categories").select("*").order("ordre"),
    sb.from("produits").select("*").order("ordre"),
    sb.from("produit_options").select("*").order("position"),
    sb.from("sauces").select("*").order("ordre"),
    sb.from("supplements").select("*").order("ordre"),
    sb.from("promotions").select("*"),
  ]);

  const opts = verifier(options, "options");
  const ordreCat = new Map(verifier(categories, "catégories").map((c, i) => [c.id, i]));
  const liste: Produit[] = verifier(produits, "produits")
    .map((p) => ({
      ...p,
      tailles: opts.filter((o) => o.produit_id === p.id && o.groupe === "taille").map(({ nom, prix_sup }) => ({ nom, prix_sup })),
      viandes: opts.filter((o) => o.produit_id === p.id && o.groupe === "viande").map((o) => o.nom),
      image: imageDe(p.id, p.photo),
    }))
    .sort((a, b) => (ordreCat.get(a.categorie_id) ?? 0) - (ordreCat.get(b.categorie_id) ?? 0) || a.ordre - b.ordre);

  return {
    restaurant: verifier(restaurant, "restaurant"),
    horaires: verifier(horaires, "horaires"),
    zones: verifier(zones, "zones"),
    categories: verifier(categories, "catégories"),
    produits: liste,
    sauces: verifier(sauces, "sauces"),
    supplements: verifier(supplements, "suppléments"),
    promotions: verifier(promotions, "promotions"),
  };
}

/** Avis publiés, les plus récents d'abord. */
export async function getAvis(limite = 6) {
  "use cache";
  cacheTag("avis");
  cacheLife("hours");

  const sb = createPublicClient();
  return verifier(
    await sb
      .from("avis")
      .select("id, auteur_nom, quartier, plat, note, texte, created_at")
      .order("created_at", { ascending: false })
      .limit(limite),
    "avis",
  );
}
