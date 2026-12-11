import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { CategoriesClient } from "./categories-client";

export const metadata: Metadata = { title: "Catégories" };

export default async function PageCategories() {
  await exigerPage("categories");
  const sb = await createClient();
  const [categories, produits, sauces, supplements] = await Promise.all([
    sb.from("categories").select("id, nom, accroche, photo, ordre, accepte_sauces, accepte_supplements").order("ordre"),
    sb.from("produits").select("categorie_id").eq("actif", true),
    sb.from("sauces").select("id, nom, prix, disponible").order("ordre"),
    sb.from("supplements").select("id, nom, prix, disponible").order("ordre"),
  ]);
  if (categories.error) {
    return (
      <PageAdmin page="categories">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger les catégories. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  const nb = new Map<string, number>();
  for (const p of produits.data ?? []) nb.set(p.categorie_id, (nb.get(p.categorie_id) ?? 0) + 1);
  return (
    <PageAdmin page="categories">
      <CategoriesClient
        categories={categories.data.map((c) => ({ ...c, produits: nb.get(c.id) ?? 0 }))}
        sauces={sauces.data ?? []}
        supplements={supplements.data ?? []}
      />
    </PageAdmin>
  );
}
