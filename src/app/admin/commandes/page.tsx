import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { getCarte } from "@/lib/data/carte";
import { CommandesClient } from "./commandes-client";

export const metadata: Metadata = { title: "Commandes" };

export default async function PageCommandes() {
  const membre = await exigerPage("commandes");
  const { zones } = await getCarte();
  return (
    <PageAdmin page="commandes">
      <CommandesClient
        direction={membre.role === "admin" || membre.role === "gerant"}
        zones={zones.map((z) => ({ id: z.id, nom: z.nom }))}
      />
    </PageAdmin>
  );
}
