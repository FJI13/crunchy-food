import type { Metadata } from "next";
import Image from "next/image";
import { DownloadSimpleIcon } from "@phosphor-icons/react/ssr";
import { PageAdmin } from "@/components/admin/page-admin";
import { exigerPage } from "@/lib/equipe/session";
import { getCarte } from "@/lib/data/carte";
import { createClient } from "@/lib/supabase/server";
import { MOYENS, type Moyen } from "@/lib/commande/schema";
import { bornes } from "@/lib/equipe/periodes";
import { formatFCFA } from "@/lib/utils";
import { ChoixPeriode } from "./choix-periode";

export const metadata: Metadata = { title: "Rapports" };

type Rapport = {
  ca: number;
  nb: number;
  annulees: number;
  livraison: number;
  remises: number;
  jours: { jour: string; ca: number; nb: number }[];
  top: { produit_id: string | null; nom: string; quantite: number; ca: number }[];
  moyens: { moyen: Moyen; nb: number; ca: number }[];
};

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const jourFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", timeZone: "UTC" });
const d = (iso: string) => new Date(iso + "T00:00:00Z");

/** Heure courante, lue après la session (page dynamique). */
function maintenant() {
  return Date.now();
}

export default async function PageRapports({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await exigerPage("rapports");
  const sp = await searchParams;
  const un = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const b = bornes(un("periode"), un("debut"), un("fin"), maintenant());
  const [{ data, error }, carte] = await Promise.all([
    (await createClient()).rpc("rapport_ventes", { p_debut: b.debut, p_fin: b.fin }),
    getCarte(),
  ]);
  const r = data as Rapport | null;
  const titre = `Du ${dateFmt.format(d(b.debut))} au ${dateFmt.format(d(b.fin))}`;

  if (error || !r) {
    return (
      <PageAdmin page="rapports">
        <ChoixPeriode {...b} />
        <div role="alert" className="rounded-card border-2 border-erreur bg-blanc p-6 font-label text-18 font-bold">
          Impossible de calculer le rapport. Réessayez.
        </div>
      </PageAdmin>
    );
  }

  const max = Math.max(1, ...r.jours.map((j) => j.ca));
  const images = new Map(carte.produits.map((p) => [p.id, p.image]));
  const kpis = [
    ["Chiffre d'affaires", formatFCFA(r.ca)],
    ["Commandes", String(r.nb)],
    ["Panier moyen", r.nb ? formatFCFA(Math.round(r.ca / r.nb)) : "—"],
    ["Livraisons", r.nb ? `${Math.round((r.livraison / r.nb) * 100)} %` : "—"],
    ["Remises accordées", formatFCFA(r.remises)],
    ["Refusées ou annulées", String(r.annulees)],
  ];
  // Au-delà de 31 jours, une barre par jour devient illisible : on garde les étiquettes d'une semaine sur deux.
  const etiquette = (i: number) => r.jours.length <= 14 || i % Math.ceil(r.jours.length / 10) === 0;
  const exportUrl = `/admin/rapports/export?debut=${b.debut}&fin=${b.fin}`;

  return (
    <PageAdmin page="rapports">
      <div className="flex flex-wrap items-end gap-3">
        <ChoixPeriode {...b} />
        <a
          href={exportUrl}
          download
          className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-control border-2 border-brun bg-blanc px-4 font-label text-16 font-bold text-brun no-underline shadow-hard-sm"
        >
          <DownloadSimpleIcon size={18} weight="bold" aria-hidden />
          Exporter en CSV
        </a>
      </div>
      <h2 className="m-0 font-label text-24 font-bold">{titre}</h2>

      <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-3 min-[1300px]:grid-cols-6">
        {kpis.map(([l, v]) => (
          <div key={l} className="flex flex-col gap-1 rounded-card border-2 border-brun bg-blanc px-3.5 py-3 shadow-hard-sm">
            <span className="text-14 text-brun-80">{l}</span>
            <span className="font-label text-24 leading-[1.1] font-bold">{v}</span>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-3 rounded-card border-2 border-brun bg-blanc p-4">
        <h3 className="m-0 font-label text-24 font-bold">Ventes par jour</h3>
        <div
          role="img"
          aria-label={`Ventes par jour : ${r.jours.filter((j) => j.ca).map((j) => `${jourFmt.format(d(j.jour))} ${formatFCFA(j.ca)}`).join(", ") || "aucune vente"}`}
          className="flex h-[220px] items-end gap-[3px] overflow-hidden"
        >
          {r.jours.map((j, i) => (
            <div key={j.jour} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${jourFmt.format(d(j.jour))} : ${formatFCFA(j.ca)} (${j.nb})`}>
              <div className="w-full max-w-10 rounded-t-[4px] border-2 border-b-0 border-brun bg-orange" style={{ height: `${(j.ca / max) * 100}%`, minHeight: j.ca ? 4 : 0, borderWidth: j.ca ? undefined : 0 }} />
              <span className="h-5 text-[12px] whitespace-nowrap text-brun-80">{etiquette(i) ? jourFmt.format(d(j.jour)) : ""}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 min-[1100px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4">
          <h3 className="m-0 font-label text-24 font-bold">Meilleures ventes</h3>
          {!r.top.length && <p className="m-0 text-16 text-brun-80">Aucune vente sur cette période.</p>}
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {r.top.map((p, i) => {
              const img = p.produit_id ? images.get(p.produit_id) : null;
              return (
                <li key={p.produit_id ?? p.nom} className="grid grid-cols-[28px_44px_minmax(0,1fr)_auto] items-center gap-2.5">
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
        <section className="flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4">
          <h3 className="m-0 font-label text-24 font-bold">Moyens de paiement</h3>
          {!r.moyens.length && <p className="m-0 text-16 text-brun-80">Aucun paiement sur cette période.</p>}
          {r.moyens.map((m) => (
            <div key={m.moyen} className="grid grid-cols-[minmax(110px,1fr)_minmax(0,1.2fr)_auto] items-center gap-2.5 text-16">
              <span className="truncate">{MOYENS[m.moyen].nom}</span>
              <span className="h-3.5 overflow-hidden rounded-pill border-2 border-brun bg-creme">
                <span className="block h-full bg-orange" style={{ width: `${Math.round((m.ca / Math.max(1, r.ca)) * 100)}%` }} />
              </span>
              <span className="text-right font-label font-bold whitespace-nowrap">
                {formatFCFA(m.ca)} <span className="font-body font-normal text-brun-80">({m.nb})</span>
              </span>
            </div>
          ))}
        </section>
      </div>
    </PageAdmin>
  );
}
