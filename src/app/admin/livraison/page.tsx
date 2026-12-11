import type { Metadata } from "next";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { LivraisonClient, type LivreurAdmin } from "./livraison-client";

export const metadata: Metadata = { title: "Livraison" };

/** Minuit à Abidjan (UTC+0). Appelé après la lecture de la session : page dynamique. */
function debutDuJour() {
  return new Date(Math.floor(Date.now() / 86400000) * 86400000).toISOString();
}

export default async function PageLivraison() {
  await exigerPage("livraison");
  const sb = await createClient();
  // Livreurs désactivés et compteurs d'essais PIN : lus avec la clé secrète, après la garde de rôle.
  const adm = createAdminClient();
  const [zones, profils, statuts, acces, courses] = await Promise.all([
    sb.from("zones_livraison").select("id, nom, frais, delai_min, delai_max, active, ordre").order("ordre"),
    adm.from("profils").select("id, prenom, nom, telephone, actif").eq("role", "livreur").order("prenom"),
    adm.from("livreurs").select("id, statut"),
    adm.from("acces_livreurs").select("id, essais_restants, derniere_connexion"),
    adm.from("commandes").select("livreur_id, statut").not("livreur_id", "is", null).gte("created_at", debutDuJour()),
  ]);
  if (zones.error || profils.error) {
    return (
      <PageAdmin page="livraison">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger la livraison. Rechargez la page.
        </div>
      </PageAdmin>
    );
  }
  const livreurs: LivreurAdmin[] = profils.data.map((p) => {
    const a = acces.data?.find((x) => x.id === p.id);
    const sesCourses = (courses.data ?? []).filter((c) => c.livreur_id === p.id);
    return {
      ...p,
      statut: statuts.data?.find((x) => x.id === p.id)?.statut ?? "hors_service",
      essais: a?.essais_restants ?? 3,
      derniere_connexion: a?.derniere_connexion ?? null,
      livrees: sesCourses.filter((c) => c.statut === "livree").length,
      enCours: sesCourses.filter((c) => !["livree", "annulee"].includes(c.statut)).length,
    };
  });
  return (
    <PageAdmin page="livraison" sousTitre={`${zones.data.length} communes · frais, délais et livreurs.`}>
      <LivraisonClient zones={zones.data} livreurs={livreurs} />
    </PageAdmin>
  );
}
