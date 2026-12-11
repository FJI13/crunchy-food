import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { AvisClient } from "./avis-client";

export const metadata: Metadata = { title: "Avis" };

export default async function PageAvis() {
  await exigerPage("avis");
  const { data, error } = await (await createClient())
    .from("avis")
    .select("id, auteur_nom, quartier, plat, note, texte, publie, created_at, commande:commandes(numero)")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    return (
      <PageAdmin page="avis">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger les avis. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  return (
    <PageAdmin page="avis">
      <AvisClient avis={data.map(({ commande, ...a }) => ({ ...a, numero: (commande as { numero: number } | null)?.numero ?? null }))} />
    </PageAdmin>
  );
}
