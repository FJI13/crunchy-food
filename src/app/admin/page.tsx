import type { Metadata } from "next";
import Image from "next/image";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "@phosphor-icons/react/ssr";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { getCarte } from "@/lib/data/carte";
import { createClient } from "@/lib/supabase/server";
import { MOYENS, type Moyen } from "@/lib/commande/schema";
import { formatFCFA } from "@/lib/utils";
import { EnAttente, Rafraichir } from "./tableau-client";

export const metadata: Metadata = { title: "Tableau de bord" };

type Chiffres = { ca: number; nb: number; annulees: number };
type Tableau = {
  jour: string;
  aujourdhui: Chiffres;
  hier: Chiffres;
  semaine: { jour: string; ca: number; ca_prec: number }[];
  top: { produit_id: string | null; nom: string; quantite: number; ca: number }[];
  paiements: { moyen: Moyen; nb: number }[];
  zones: { nom: string; nb: number }[];
};

const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const dateFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Abidjan" });
const pourcent = (x: number) => `${x.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

/** Évolution vs hier : texte, sens (pour la flèche) et si c'est une bonne nouvelle. */
function ecart(auj: number, hier: number, mode: "pourcent" | "nombre" | "points", plusEstBien = true) {
  const d = mode === "pourcent" ? (hier ? ((auj - hier) / hier) * 100 : auj ? 100 : 0) : auj - hier;
  const signe = d > 0 ? "+" : d < 0 ? "−" : "";
  const val = Math.abs(d).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  const texte = mode === "pourcent" ? `${signe}${val} %` : mode === "points" ? `${signe}${val} pt` : `${signe}${val}`;
  return { texte, sens: Math.sign(d), bien: d === 0 || d > 0 === plusEstBien };
}

export default async function TableauDeBord() {
  await exigerPage("dashboard");
  const [{ data, error }, carte] = await Promise.all([(await createClient()).rpc("tableau_de_bord"), getCarte()]);
  const t = data as Tableau | null;
  const titre = t ? dateFmt.format(new Date(t.jour)) : "";

  if (error || !t) {
    return (
      <PageAdmin page="dashboard">
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de charger les chiffres. Ils se rechargent dans 30 secondes.
        </div>
        <Rafraichir />
      </PageAdmin>
    );
  }

  const a = t.aujourdhui;
  const h = t.hier;
  const panier = (c: Chiffres) => (c.nb ? Math.round(c.ca / c.nb) : 0);
  const taux = (c: Chiffres) => (c.nb + c.annulees ? (c.annulees / (c.nb + c.annulees)) * 100 : 0);
  const kpis = [
    { l: "Chiffre d'affaires du jour", v: formatFCFA(a.ca), e: ecart(a.ca, h.ca, "pourcent") },
    { l: "Commandes", v: String(a.nb), e: ecart(a.nb, h.nb, "nombre") },
    { l: "Panier moyen", v: formatFCFA(panier(a)), e: ecart(panier(a), panier(h), "pourcent") },
    { l: "Taux d'annulation", v: pourcent(taux(a)), e: ecart(taux(a), taux(h), "points", false) },
  ];

  const maxSemaine = Math.max(1, ...t.semaine.flatMap((s) => [s.ca, s.ca_prec]));
  const nbPaiements = t.paiements.reduce((n, p) => n + p.nb, 0);
  const maxZone = Math.max(1, ...t.zones.map((z) => z.nb));
  const images = new Map(carte.produits.map((p) => [p.id, p.image]));

  return (
    <PageAdmin page="dashboard" sousTitre={`${titre.charAt(0).toUpperCase()}${titre.slice(1)} · données en direct`}>
      <Rafraichir />
      <div className="grid grid-cols-1 gap-4 min-[600px]:grid-cols-2 min-[1200px]:grid-cols-4">
        {kpis.map((k) => {
          const Fleche = k.e.sens > 0 ? ArrowUpRightIcon : k.e.sens < 0 ? ArrowDownRightIcon : MinusIcon;
          return (
            <div key={k.l} className="flex flex-col gap-1.5 rounded-card border-2 border-brun bg-blanc px-4 py-3.5 shadow-hard-sm">
              <span className="text-14 text-brun-80">{k.l}</span>
              <span className="font-label text-32 leading-[1.05] font-bold">{k.v}</span>
              <span className="flex flex-wrap items-center gap-1.5 text-14">
                <span className={`inline-flex items-center gap-1 font-label font-bold ${k.e.bien ? "text-succes" : "text-erreur"}`}>
                  <Fleche size={14} weight="bold" aria-hidden />
                  {k.e.texte}
                </span>
                <span className="text-brun-80">vs hier à la même heure</span>
              </span>
            </div>
          );
        })}
      </div>

      <EnAttente />

      <div className="grid grid-cols-1 gap-4 min-[1200px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-3 rounded-card border-2 border-brun bg-blanc p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 font-label text-24 font-bold">Ventes de la semaine</h2>
            <span className="flex items-center gap-3 text-14 text-brun-80">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] bg-orange" aria-hidden />
                Cette semaine
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] bg-creme-fonce" aria-hidden />
                Semaine dernière
              </span>
            </span>
          </div>
          <div role="img" aria-label={`Ventes par jour : ${t.semaine.map((s, i) => `${JOURS[i]} ${formatFCFA(s.ca)}`).join(", ")}`} className="grid h-[220px] grid-cols-7 items-end gap-2">
            {t.semaine.map((s, i) => (
              <div key={s.jour} className="flex h-full flex-col items-center justify-end gap-1">
                <span className="font-label text-14 font-bold">{s.ca ? Math.round(s.ca / 1000) : ""}</span>
                <div className="flex h-full w-full items-end justify-center gap-1">
                  <div className="w-[38%] rounded-t-[4px] bg-creme-fonce" style={{ height: `${(s.ca_prec / maxSemaine) * 100}%` }} />
                  <div className="w-[38%] rounded-t-[4px] border-2 border-b-0 border-brun bg-orange" style={{ height: `${(s.ca / maxSemaine) * 100}%`, minHeight: s.ca ? 4 : 0 }} />
                </div>
                <span className="text-14 text-brun-80">{JOURS[i]}</span>
              </div>
            ))}
          </div>
          <span className="text-14 text-brun-80">Montants en milliers de FCFA.</span>
        </section>

        <section className="flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4">
          <h2 className="m-0 font-label text-24 font-bold">Top 5 du jour</h2>
          {!t.top.length && <p className="m-0 text-16 text-brun-80">Pas encore de vente aujourd&apos;hui.</p>}
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {t.top.map((p, i) => {
              const img = p.produit_id ? images.get(p.produit_id) : null;
              return (
                <li key={p.produit_id ?? p.nom} className="grid grid-cols-[24px_44px_minmax(0,1fr)_auto] items-center gap-2.5">
                  <span className="font-label text-18 font-bold">{i + 1}</span>
                  <span className="relative size-11 overflow-hidden rounded-control border-2 border-brun bg-creme-fonce">
                    {img && <Image src={img} alt="" fill sizes="44px" className="object-cover" />}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-label text-16 font-bold">{p.nom}</span>
                    <span className="text-14 text-brun-80">{p.quantite} vendu{p.quantite > 1 ? "s" : ""}</span>
                  </span>
                  <span className="font-label text-16 font-bold whitespace-nowrap">{formatFCFA(p.ca)}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 min-[900px]:grid-cols-2">
        <Barres
          titre="Moyens de paiement"
          vide="Aucun paiement aujourd'hui."
          lignes={t.paiements.map((p) => ({ nom: MOYENS[p.moyen].nom, valeur: pourcent((p.nb / nbPaiements) * 100), part: p.nb / nbPaiements }))}
        />
        <Barres
          titre="Commandes par commune"
          vide="Aucune commande aujourd'hui."
          lignes={t.zones.map((z) => ({ nom: z.nom, valeur: String(z.nb), part: z.nb / maxZone }))}
        />
      </div>
    </PageAdmin>
  );
}

function Barres({ titre, vide, lignes }: { titre: string; vide: string; lignes: { nom: string; valeur: string; part: number }[] }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4">
      <h2 className="m-0 font-label text-24 font-bold">{titre}</h2>
      {!lignes.length && <p className="m-0 text-16 text-brun-80">{vide}</p>}
      {lignes.map((l) => (
        <div key={l.nom} className="grid grid-cols-[minmax(110px,170px)_minmax(0,1fr)_auto] items-center gap-2.5 text-16">
          <span className="truncate">{l.nom}</span>
          <span className="h-3.5 overflow-hidden rounded-pill border-2 border-brun bg-creme">
            <span className="block h-full bg-orange" style={{ width: `${Math.round(l.part * 100)}%` }} />
          </span>
          <span className="min-w-12 text-right font-label font-bold">{l.valeur}</span>
        </div>
      ))}
    </section>
  );
}
