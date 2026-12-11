import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { ProduitsClient, type ProduitAdmin } from "./produits-client";

export const metadata: Metadata = { title: "Produits" };

export default async function PageProduits() {
  const membre = await exigerPage("produits");
  const sb = await createClient();
  const [produits, options, categories] = await Promise.all([
    sb
      .from("produits")
      .select("id, categorie_id, nom, description, prix, prix_barre, piquant, allergenes, sticker, photo, disponible, ordre")
      .eq("actif", true)
      .order("ordre"),
    sb.from("produit_options").select("produit_id, groupe, position, nom, prix_sup").order("position"),
    sb.from("categories").select("id, nom, ordre, accepte_sauces, accepte_supplements").order("ordre"),
  ]);
  if (produits.error || categories.error) {
    return (
      <PageAdmin page="produits">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger la carte. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  const ordreCat = new Map(categories.data.map((c) => [c.id, c.ordre]));
  const liste: ProduitAdmin[] = produits.data
    .map((p) => ({
      ...p,
      tailles: (options.data ?? []).filter((o) => o.produit_id === p.id && o.groupe === "taille").map((o) => ({ nom: o.nom, prix_sup: o.prix_sup })),
      viandes: (options.data ?? []).filter((o) => o.produit_id === p.id && o.groupe === "viande").map((o) => o.nom),
    }))
    .sort((a, b) => (ordreCat.get(a.categorie_id) ?? 0) - (ordreCat.get(b.categorie_id) ?? 0) || a.ordre - b.ordre);

  return (
    <PageAdmin page="produits">
      <ProduitsClient
        produits={liste}
        categories={categories.data}
        peutModifier={membre.role === "admin" || membre.role === "gerant"}
      />
    </PageAdmin>
  );
}
