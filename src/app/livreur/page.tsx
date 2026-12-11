import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircleIcon, ClockIcon, CookingPotIcon, MopedIcon, PackageIcon, PauseCircleIcon, StorefrontIcon } from "@phosphor-icons/react/ssr";
import { ChefLoader } from "@/components/ui/brand";
import { Coque } from "@/components/livreur/coque";
import { chargerLivreur } from "@/lib/livreur/donnees";
import { especes, etape, ETAPES, promis, SELECTION_COURSE, type Course, type Etape } from "@/lib/livreur/courses";
import { heure, numeroCommande } from "@/lib/equipe/commandes";
import { cn, formatFCFA } from "@/lib/utils";

export const metadata: Metadata = { title: "Mes livraisons" };

const ICONES: Record<Etape, typeof MopedIcon> = {
  cuisine: CookingPotIcon,
  a_recuperer: StorefrontIcon,
  recuperee: PackageIcon,
  en_route: MopedIcon,
  livree: CheckCircleIcon,
};

/** Minuit à Abidjan (UTC+0), lu après la session. */
function debutDuJour() {
  return new Date(Math.floor(Date.now() / 86400000) * 86400000).toISOString();
}

async function Liste() {
  const { sb, coque, membre } = await chargerLivreur();
  // Ses courses seulement (un livreur peut aussi avoir commandé en tant que client).
  const { data } = await sb
    .from("commandes")
    .select(SELECTION_COURSE)
    .eq("livreur_id", membre.id)
    .neq("statut", "annulee")
    .or(`statut.neq.livree,updated_at.gte.${debutDuJour()}`)
    .order("created_at");
  const courses = (data ?? []) as unknown as Course[];
  const actives = courses.filter((c) => c.statut !== "livree").sort((a, b) => promis(a).localeCompare(promis(b)));
  const livrees = courses.filter((c) => c.statut === "livree").sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const encaisse = livrees.reduce((n, c) => n + (c.especes_recues ? c.total : 0), 0);

  return (
    <Coque {...coque} choixDispo nbCourses={actives.length}>
      <main id="contenu" className="flex flex-col gap-4 px-4 py-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1 rounded-card border-2 border-brun bg-blanc p-3">
            <span className="text-16">Livrées aujourd&apos;hui</span>
            <span className="font-label text-32 leading-none font-bold">{livrees.length}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-card border-2 border-brun bg-jaune p-3">
            <span className="text-16">Espèces encaissées</span>
            <span className="font-label text-24 leading-none font-bold">{formatFCFA(encaisse)}</span>
            <span className="text-14">à remettre au restaurant</span>
          </div>
        </div>

        {!coque.disponible && (
          <div role="status" className="flex items-start gap-2.5 rounded-control border-2 border-brun bg-creme-fonce p-3 text-17">
            <PauseCircleIcon size={24} weight="fill" className="shrink-0" aria-hidden />
            En pause : le restaurant ne vous attribue plus de nouvelle course. Terminez celles en cours.
          </div>
        )}

        <h1 className="m-0 font-display text-42 leading-none font-normal">Mes livraisons · {actives.length}</h1>
        {!actives.length && (
          <div className="rounded-card border-2 border-dashed border-brun bg-blanc p-5 text-center text-18">
            Aucune course pour l&apos;instant. Restez disponible : la prochaine arrive avec une sonnerie.
          </div>
        )}
        {actives.map((c, i) => {
          const e = etape(c);
          const Glyphe = ICONES[e];
          return (
            <Link
              key={c.id}
              href={`/livreur/course/${c.numero}`}
              prefetch={false}
              className="flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4 text-brun no-underline shadow-hard-sm"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-label text-24 font-bold">{numeroCommande(c.numero)}</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-control px-2.5 py-1 font-label text-16 font-bold",
                    e === "a_recuperer" || e === "cuisine" ? "bg-creme-fonce text-brun" : "bg-brun text-creme",
                  )}
                >
                  <Glyphe size={18} weight="fill" aria-hidden />
                  {ETAPES[e].libelle}
                </span>
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-label text-24 font-bold">{c.zone?.nom ?? "Retrait"}</span>
                {c.quartier && <span className="text-18">{c.quartier}</span>}
                <span className="flex flex-wrap items-center gap-1.5 text-17">
                  <ClockIcon size={18} weight="bold" aria-hidden />
                  Promis à <strong className="font-label">{heure(promis(c))}</strong>
                  {i === 0 && actives.length > 1 && (
                    <span className="rounded-control bg-erreur px-2 py-0.5 font-label text-14 font-bold text-blanc">Le plus urgent</span>
                  )}
                </span>
              </span>
              <span className={cn("flex items-center justify-between rounded-control px-3 py-2", especes(c) ? "bg-jaune" : "bg-creme-fonce")}>
                <span className="font-label text-17 font-bold">{especes(c) ? "Espèces à encaisser" : "Déjà payé"}</span>
                <span className="font-label text-24 font-bold">{formatFCFA(c.total)}</span>
              </span>
            </Link>
          );
        })}

        {livrees.length > 0 && (
          <>
            <h2 className="m-0 mt-2 font-label text-24 font-bold">Livrées pendant ce service</h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {livrees.map((c) => (
                <li key={c.id} className="flex items-center gap-2.5 rounded-control border-2 border-creme-fonce bg-blanc px-3 py-2.5 text-17">
                  <CheckCircleIcon size={22} weight="fill" className="shrink-0 text-succes" aria-hidden />
                  <span className="flex-1">
                    <strong className="font-label">{numeroCommande(c.numero)}</strong> · {c.zone?.nom ?? "Retrait"}
                  </span>
                  <span className="text-16">{heure(c.updated_at)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </Coque>
  );
}

export default function PageLivreur() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <ChefLoader message="Chargement de vos courses…" />
        </div>
      }
    >
      <Liste />
    </Suspense>
  );
}
