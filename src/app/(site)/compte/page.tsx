import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HAUTEUR_ENTETE } from "@/components/site/constantes";
import { ChefLoader } from "@/components/ui/brand";
import { createClient } from "@/lib/supabase/server";
import { CompteClient, type DonneesCompte, type Onglet } from "./compte-client";

export const metadata: Metadata = {
  title: "Mon compte",
  robots: { index: false, follow: false },
};

const ONGLETS: Onglet[] = ["profil", "adresses", "commandes", "favoris", "avis"];

async function Contenu({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sb = await createClient();
  const { data: claims } = await sb.auth.getClaims();
  const id = claims?.claims.sub;
  if (!id) redirect("/connexion?suite=/compte");

  const [profil, adresses, commandes, favoris, avis] = await Promise.all([
    sb.from("profils").select("prenom, nom, telephone, email, promos_sms, created_at").eq("id", id).single(),
    sb.from("adresses").select("id, libelle, zone_id, quartier, repere, par_defaut").eq("user_id", id).order("created_at"),
    sb
      .from("commandes")
      .select("id, numero, statut, total, created_at, suivi_token, commande_lignes(nom, produit_id, quantite, selection)")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(30),
    sb.from("favoris").select("produit_id").eq("user_id", id).order("created_at", { ascending: false }),
    sb.from("avis").select("commande_id, texte").eq("user_id", id),
  ]);
  if (!profil.data) redirect("/connexion?suite=/compte");

  const donnees: DonneesCompte = {
    profil: profil.data,
    adresses: adresses.data ?? [],
    commandes: (commandes.data ?? []).map(({ commande_lignes, ...c }) => ({ ...c, lignes: commande_lignes })),
    favoris: (favoris.data ?? []).map((f) => f.produit_id),
    avisDonnes: (avis.data ?? []).filter((a) => a.texte).map((a) => a.commande_id as string),
  };
  const o = (await searchParams).onglet;
  const onglet = ONGLETS.find((x) => x === o) ?? "profil";
  return <CompteClient donnees={donnees} ongletInitial={onglet} />;
}

export default function Compte({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main id="contenu" className={`bg-creme text-brun ${HAUTEUR_ENTETE}`}>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <ChefLoader message="Le chef ouvre votre compte…" />
          </div>
        }
      >
        <Contenu searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
