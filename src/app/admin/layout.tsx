import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCarte } from "@/lib/data/carte";
import { createClient } from "@/lib/supabase/server";
import { exigerEquipe } from "@/lib/equipe/session";
import { BarreLaterale } from "@/components/admin/barre-laterale";
import { EnteteAdmin } from "@/components/admin/entete-admin";
import { ToastAdmin } from "@/components/admin/toast-admin";
import { VeilleCommandes } from "@/components/admin/veille-commandes";
import { ChefLoader } from "@/components/ui/brand";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Administration" },
  robots: { index: false, follow: false },
};

/** Administration : barre latérale (248 px dès 1200 px, 76 px en dessous), en-tête collant, contenu. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-creme">
          <ChefLoader message="Ouverture de l'administration…" />
        </div>
      }
    >
      <Gabarit>{children}</Gabarit>
    </Suspense>
  );
}

async function Gabarit({ children }: { children: React.ReactNode }) {
  const membre = await exigerEquipe("/admin");
  if (membre.role === "livreur") redirect("/livreur");
  const direction = membre.role === "admin" || membre.role === "gerant";
  const sb = await createClient();
  // Pastilles du menu : messages non traités et avis écrits en attente de relecture.
  const [{ restaurant, horaires }, messages, avis] = await Promise.all([
    getCarte(),
    direction ? sb.from("messages_contact").select("id", { count: "exact", head: true }).eq("traite", false) : null,
    direction ? sb.from("avis").select("id", { count: "exact", head: true }).eq("publie", false).not("texte", "is", null) : null,
  ]);
  return (
    <div className="grid min-h-dvh grid-cols-[76px_minmax(0,1fr)] bg-creme font-body text-brun min-[1200px]:grid-cols-[248px_minmax(0,1fr)]">
      <BarreLaterale role={membre.role} prenom={membre.prenom} nom={membre.nom} aTraiter={{ messages: messages?.count ?? 0, avis: avis?.count ?? 0 }} />
      <div className="flex min-w-0 flex-col">
        <EnteteAdmin
          peutFermer={direction}
          fermetureTemporaire={restaurant.fermeture_temporaire}
          horaires={horaires}
        />
        <VeilleCommandes />
        {children}
      </div>
      <ToastAdmin />
    </div>
  );
}
