import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { ParametresClient } from "./parametres-client";

export const metadata: Metadata = { title: "Paramètres" };

export default async function PageParametres() {
  await exigerPage("parametres");
  const sb = await createClient();
  const [restaurant, horaires] = await Promise.all([
    sb
      .from("restaurant")
      .select("adresse, telephone, whatsapp, email, temps_preparation_minutes, minimum_livraison, livraison_offerte_des, sauces_offertes, fermeture_temporaire, message_fermeture")
      .eq("id", 1)
      .single(),
    sb.from("horaires").select("jour, ouverture, fermeture, ferme").order("jour"),
  ]);
  if (restaurant.error || horaires.error) {
    return (
      <PageAdmin page="parametres">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger les paramètres. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  return (
    <PageAdmin page="parametres">
      <ParametresClient restaurant={restaurant.data} horaires={horaires.data} />
    </PageAdmin>
  );
}
