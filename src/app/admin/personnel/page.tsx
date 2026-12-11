import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { PersonnelClient } from "./personnel-client";

export const metadata: Metadata = { title: "Personnel" };

export default async function PagePersonnel() {
  const moi = await exigerPage("personnel");
  const { data, error } = await (await createClient()).rpc("equipe_admin");
  if (error) {
    return (
      <PageAdmin page="personnel">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger l&apos;équipe. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  return (
    <PageAdmin page="personnel">
      <PersonnelClient equipe={data} moi={moi.id} />
    </PageAdmin>
  );
}
