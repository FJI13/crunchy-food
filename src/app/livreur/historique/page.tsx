import { Suspense } from "react";
import type { Metadata } from "next";
import { ChefLoader } from "@/components/ui/brand";
import { Coque } from "@/components/livreur/coque";
import { chargerLivreur } from "@/lib/livreur/donnees";
import { formatFCFA } from "@/lib/utils";
import { JoursHistorique, type Jour } from "./jours";

export const metadata: Metadata = { title: "Historique" };

const jourFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Les 7 derniers jours (Abidjan = UTC+0), du plus récent au plus ancien. Lu après la session. */
function septJours() {
  const auj = Math.floor(Date.now() / 86400000) * 86400000;
  return Array.from({ length: 7 }, (_, i) => new Date(auj - i * 86400000).toISOString().slice(0, 10));
}

async function Historique() {
  const { sb, coque, membre } = await chargerLivreur();
  const jours = septJours();
  const { data } = await sb
    .from("commandes")
    .select("numero, total, especes_recues, updated_at, zone:zones_livraison(nom)")
    .eq("livreur_id", membre.id)
    .eq("statut", "livree")
    .gte("updated_at", jours[6] + "T00:00:00Z")
    .order("updated_at", { ascending: false });
  const courses = data ?? [];
  const parJour: Jour[] = jours.map((j, i) => {
    const liste = courses.filter((c) => c.updated_at.slice(0, 10) === j);
    const libelle = i === 0 ? "Aujourd'hui" : i === 1 ? "Hier" : jourFmt.format(new Date(j + "T00:00:00Z"));
    return {
      jour: j,
      libelle: libelle.charAt(0).toUpperCase() + libelle.slice(1),
      especes: liste.reduce((n, c) => n + (c.especes_recues ? c.total : 0), 0),
      courses: liste.map((c) => ({
        numero: c.numero,
        zone: (c.zone as { nom: string } | null)?.nom ?? "Retrait",
        paiement: c.especes_recues ? `Espèces ${formatFCFA(c.total)}` : "Payé en ligne",
      })),
    };
  });
  const total = courses.length;
  const especes = parJour.reduce((n, j) => n + j.especes, 0);

  return (
    <Coque {...coque} nbCourses={0}>
      <main id="contenu" className="flex flex-col gap-4 px-4 py-4">
        <h1 className="m-0 font-display text-42 leading-none font-normal">7 derniers jours</h1>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1 rounded-card border-2 border-brun bg-blanc p-3">
            <span className="text-16">Courses</span>
            <span className="font-label text-32 leading-none font-bold">{total}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-card border-2 border-brun bg-jaune p-3">
            <span className="text-16">Espèces encaissées</span>
            <span className="font-label text-24 leading-none font-bold">{formatFCFA(especes)}</span>
          </div>
        </div>
        <JoursHistorique jours={parJour} />
      </main>
    </Coque>
  );
}

export default function PageHistorique() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <ChefLoader message="Chargement de l'historique…" />
        </div>
      }
    >
      <Historique />
    </Suspense>
  );
}
