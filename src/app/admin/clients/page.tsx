import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { ClientsClient } from "./clients-client";

export const metadata: Metadata = { title: "Clients" };

export default async function PageClients() {
  await exigerPage("clients");
  const { data, error } = await (await createClient()).rpc("clients_admin");
  if (error) {
    return (
      <PageAdmin page="clients">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger les clients. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  return (
    <PageAdmin page="clients" sousTitre={`${data.length} compte${data.length > 1 ? "s" : ""} client · historique de commandes.`}>
      <ClientsClient clients={data} />
    </PageAdmin>
  );
}
