import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { PaiementsClient, type Transaction } from "./paiements-client";

export const metadata: Metadata = { title: "Paiements" };

export default async function PagePaiements() {
  await exigerPage("paiements");
  const sb = await createClient();
  const [commandes, paiements] = await Promise.all([
    sb
      .from("commandes")
      .select("id, numero, client_nom, client_telephone, total, paiement_moyen, paiement_statut, statut, motif_annulation, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(500),
    sb.from("paiements").select("commande_id, reference, fournisseur, statut, created_at").order("created_at", { ascending: false }),
  ]);
  if (commandes.error) {
    return (
      <PageAdmin page="paiements">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger les paiements. Vérifiez la connexion internet et rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  // Une transaction par commande ; la référence vient de l'agrégateur (Lot F), sinon paiement simulé.
  const transactions: Transaction[] = commandes.data.map((c) => {
    const p = paiements.data?.find((x) => x.commande_id === c.id);
    return { ...c, reference: p?.reference ?? null, fournisseur: p?.fournisseur ?? null };
  });
  return (
    <PageAdmin page="paiements">
      <PaiementsClient transactions={transactions} />
    </PageAdmin>
  );
}
