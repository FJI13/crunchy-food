import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { PromotionsClient } from "./promotions-client";

export const metadata: Metadata = { title: "Promotions" };

export default async function PagePromotions() {
  await exigerPage("promos");
  const sb = await createClient();
  const [promos, usages, produits] = await Promise.all([
    sb
      .from("promotions")
      .select("id, code, titre, condition, type, valeur, minimum, produit_id, debut, fin, jours, une_fois_par_compte, active")
      .order("code", { nullsFirst: false }),
    sb.rpc("usages_promos"),
    sb.from("produits").select("id, nom, prix").eq("actif", true).order("nom"),
  ]);
  if (promos.error) {
    return (
      <PageAdmin page="promos">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger les promotions. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  const nb = new Map((usages.data ?? []).map((u) => [u.code, u.utilisations]));
  return (
    <PageAdmin page="promos">
      <PromotionsClient
        promos={promos.data.map((p) => ({ ...p, utilisations: p.code ? (nb.get(p.code) ?? 0) : null }))}
        produits={produits.data ?? []}
      />
    </PageAdmin>
  );
}
