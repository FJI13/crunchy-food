import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createClient } from "@/lib/supabase/server";
import { MessagesClient } from "./messages-client";

export const metadata: Metadata = { title: "Messages" };

export default async function PageMessages() {
  await exigerPage("messages");
  const { data, error } = await (await createClient())
    .from("messages_contact")
    .select("id, nom, telephone, message, traite, created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    return (
      <PageAdmin page="messages">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger les messages. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  return (
    <PageAdmin page="messages">
      <MessagesClient messages={data} />
    </PageAdmin>
  );
}
