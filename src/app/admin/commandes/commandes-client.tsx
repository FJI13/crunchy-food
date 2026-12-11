"use client";

import { useEffect, useMemo, useState } from "react";
import { useTic } from "@/components/admin/use-tic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRightIcon,
  ClockIcon,
  ColumnsIcon,
  ListIcon,
  MopedIcon,
  ReceiptIcon,
  StorefrontIcon,
  TimerIcon,
  UserIcon,
  WarningIcon,
  WifiSlashIcon,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { DetailCommande } from "@/components/admin/detail-commande";
import { DialogueRefus } from "@/components/admin/refus";
import { avancer } from "@/components/admin/actions-commande";
import { useCommandesAdmin } from "@/components/admin/veille-commandes";
import { createClient } from "@/lib/supabase/client";
import { MOYENS, type Moyen } from "@/lib/commande/schema";
import {
  COLONNES,
  COLONNES_LIBELLES,
  duree,
  estPayee,
  etapeSuivante,
  heure,
  lieu,
  minutesDepuis,
  numeroCommande,
  peutDeposer,
  quand,
  resumeArticles,
  RETARD_MINUTES,
  SELECTION_COMMANDE,
  STATUTS,
  type Colonne,
  type CommandeAdmin,
  type Statut,
} from "@/lib/equipe/commandes";
import { cn, formatFCFA } from "@/lib/utils";

type Props = { direction: boolean; zones: { id: string; nom: string }[] };

export function CommandesClient({ direction, zones }: Props) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const vue = params.get("vue") === "liste" ? "liste" : "cuisine";
  const numero = Number(params.get("commande")) || null;
  const [aRefuser, setARefuser] = useState<CommandeAdmin | null>(null);

  const changerUrl = (maj: Record<string, string | null>) => {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(maj)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    const q = p.toString();
    router.replace(q ? `${chemin}?${q}` : chemin, { scroll: false });
  };
  const ouvrir = (n: number) => changerUrl({ commande: String(n) });

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Affichage" className="flex overflow-hidden rounded-control border-2 border-brun bg-blanc">
          {(
            [
              ["cuisine", "Cuisine", ColumnsIcon],
              ["liste", "Liste", ListIcon],
            ] as const
          ).map(([v, l, Glyphe], i) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={vue === v}
              onClick={() => changerUrl({ vue: v === "liste" ? "liste" : null })}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2 border-0 px-4 font-label text-16 font-bold text-brun",
                i === 1 && "border-l-2 border-brun",
                vue === v ? "bg-jaune" : "bg-blanc",
              )}
            >
              <Glyphe size={18} weight="bold" aria-hidden />
              {l}
            </button>
          ))}
        </div>
        <Compteur />
      </div>

      {vue === "cuisine" ? <VueCuisine ouvrir={ouvrir} /> : <VueListe zones={zones} ouvrir={ouvrir} />}

      <DetailCommande
        numero={numero}
        direction={direction}
        onFermer={() => changerUrl({ commande: null })}
        onRefuser={setARefuser}
      />
      <DialogueRefus commande={aRefuser} onFermer={() => setARefuser(null)} />
    </>
  );
}

function Compteur() {
  const n = useCommandesAdmin((s) => s.commandes.filter((c) => estPayee(c)).length);
  return (
    <span className="ml-auto font-label text-16 font-bold" aria-live="polite">
      {n} commande{n > 1 ? "s" : ""} en cours
    </span>
  );
}

/* Vue cuisine ---------------------------------------------------------------- */

function VueCuisine({ ouvrir }: { ouvrir: (n: number) => void }) {
  const etat = useCommandesAdmin((s) => s.etat);
  const commandes = useCommandesAdmin((s) => s.commandes);
  const livreurs = useCommandesAdmin((s) => s.livreurs);
  const maintenant = useTic();
  const [survol, setSurvol] = useState<Colonne | null>(null);
  const [glisse, setGlisse] = useState<CommandeAdmin | null>(null);

  // La cuisine ne voit que les commandes payées (ou en espèces) ; les autres restent dans la liste.
  const visibles = commandes.filter(estPayee);

  if (etat === "chargement") return <Squelette />;
  if (etat === "erreur") return <Erreur />;
  if (!visibles.length) return <Vide texte="Aucune commande en cours. Les nouvelles commandes arrivent ici avec un signal sonore." />;

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 min-[760px]:-mx-6 min-[760px]:px-6">
      <div className="grid min-w-[1190px] grid-cols-5 gap-3.5">
        {COLONNES.map((col) => {
          const cartes = visibles.filter((c) => c.statut === col);
          const accepte = glisse ? peutDeposer(glisse, col) : false;
          return (
            <section
              key={col}
              aria-label={COLONNES_LIBELLES[col]}
              onDragOver={(e) => {
                if (!accepte) return;
                e.preventDefault();
                setSurvol(col);
              }}
              onDragLeave={() => setSurvol((s) => (s === col ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setSurvol(null);
                if (glisse && accepte) void avancer(glisse, col);
                setGlisse(null);
              }}
              className={cn(
                "flex min-h-[320px] flex-col gap-2.5 rounded-card border-2 p-2.5",
                survol === col ? "border-brun bg-jaune/40" : accepte ? "border-dashed border-brun bg-creme-fonce" : "border-creme-fonce bg-creme-fonce/60",
              )}
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <h2 className="m-0 font-label text-18 font-bold">{COLONNES_LIBELLES[col]}</h2>
                <span className="flex h-[26px] min-w-[26px] items-center justify-center rounded-pill bg-brun px-2 font-label text-14 font-bold text-creme">
                  {cartes.length}
                </span>
              </div>
              {!cartes.length && (
                <div className="rounded-control border-2 border-dashed border-brun-80/40 px-3 py-5 text-center text-14 text-brun-80">
                  Aucune commande.
                </div>
              )}
              {cartes.map((c) => (
                <CarteCommande
                  key={c.id}
                  c={c}
                  maintenant={maintenant}
                  livreur={livreurs.find((l) => l.id === c.livreur_id)?.nom}
                  ouvrir={ouvrir}
                  onGlisse={setGlisse}
                />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function CarteCommande({
  c,
  maintenant,
  livreur,
  ouvrir,
  onGlisse,
}: {
  c: CommandeAdmin;
  maintenant: number;
  livreur?: string;
  ouvrir: (n: number) => void;
  onGlisse: (c: CommandeAdmin | null) => void;
}) {
  const [envoi, setEnvoi] = useState(false);
  const minutes = minutesDepuis(c, maintenant);
  const programmee = c.programmee_pour && Date.parse(c.programmee_pour) > maintenant;
  const retard = !programmee && minutes > RETARD_MINUTES;
  const suivante = etapeSuivante(c);
  const ModeIcone = c.mode === "retrait" ? StorefrontIcon : MopedIcon;
  const sansLivreur = c.mode === "livraison" && !c.livreur_id && c.statut !== "nouvelle";

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", c.id);
        onGlisse(c);
      }}
      onDragEnd={() => onGlisse(null)}
      onClick={() => ouvrir(c.numero)}
      className="flex cursor-grab flex-col gap-2 rounded-control border-2 border-brun bg-blanc p-2.5 shadow-hard-sm active:cursor-grabbing"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={(e) => (e.stopPropagation(), ouvrir(c.numero))}
          className="cursor-pointer border-0 bg-transparent p-0 font-label text-18 font-bold text-brun underline-offset-2 hover:underline"
        >
          {numeroCommande(c.numero)}
        </button>
        <span className="text-14 text-brun-80">{heure(c.created_at)}</span>
        {programmee ? (
          <span className="ml-auto inline-flex items-center gap-1 rounded-control bg-jaune px-1.5 py-0.5 font-label text-14 font-bold">
            <ClockIcon size={14} weight="bold" aria-hidden />
            {heure(c.programmee_pour!)}
            <span className="sr-only"> (commande programmée)</span>
          </span>
        ) : (
          <span
            title="Depuis la commande"
            className={cn(
              "ml-auto inline-flex items-center gap-1 rounded-control px-1.5 py-0.5 font-label text-14 font-bold",
              retard ? "bg-erreur text-blanc" : "bg-creme-fonce text-brun",
            )}
          >
            <TimerIcon size={14} weight="bold" aria-hidden />
            {duree(minutes)}
            {retard && <span className="sr-only"> (en retard)</span>}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5 text-14">
        <ModeIcone size={16} weight="bold" className="shrink-0" aria-hidden />
        <span className="truncate">{lieu(c)}</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1 p-0 text-14">
        {c.lignes.map((l, i) => (
          <li key={i} className="flex flex-col">
            <strong className="font-label text-16">
              {l.quantite} × {l.nom}
            </strong>
            {l.options_texte && <span className="text-brun-80">{l.options_texte}</span>}
          </li>
        ))}
      </ul>
      {sansLivreur && (
        <span className="inline-flex items-center gap-1.5 self-start rounded-control bg-jaune px-1.5 py-0.5 font-label text-14 font-bold">
          <WarningIcon size={14} weight="bold" aria-hidden />
          Sans livreur
        </span>
      )}
      {c.mode === "livraison" && c.livreur_id && (
        <span className="inline-flex items-center gap-1.5 text-14">
          <UserIcon size={14} weight="bold" aria-hidden />
          {livreur ?? "Livreur"}
        </span>
      )}
      <div className="flex items-center justify-between gap-2 border-t-2 border-creme-fonce pt-2">
        <span className="font-label text-16 font-bold">{formatFCFA(c.total)}</span>
        {suivante && (
          <button
            type="button"
            disabled={envoi}
            onClick={async (e) => {
              e.stopPropagation();
              setEnvoi(true);
              await avancer(c);
              setEnvoi(false);
            }}
            aria-label={`${suivante.libelle} ${numeroCommande(c.numero)}`}
            className="cf-press-sm inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-control border-2 border-brun bg-jaune px-2.5 font-label text-14 font-bold text-brun disabled:opacity-50"
          >
            {suivante.libelle}
            <ArrowRightIcon size={14} weight="bold" aria-hidden />
          </button>
        )}
      </div>
    </article>
  );
}

/* Vue liste ------------------------------------------------------------------ */

const FILTRES_VIDES = { statut: "", date: "", zone: "", paiement: "" };

function VueListe({ zones, ouvrir }: { zones: { id: string; nom: string }[]; ouvrir: (n: number) => void }) {
  const version = useCommandesAdmin((s) => s.version);
  const [toutes, setToutes] = useState<CommandeAdmin[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const [f, setF] = useState(FILTRES_VIDES);
  const maintenant = useTic();

  useEffect(() => {
    let actif = true;
    createClient()
      .from("commandes")
      .select(SELECTION_COMMANDE)
      .order("created_at", { ascending: false })
      .limit(300)
      .then(({ data, error }) => {
        if (!actif) return;
        setErreur(!!error);
        if (data) setToutes(data as unknown as CommandeAdmin[]);
      });
    return () => {
      actif = false;
    };
  }, [version]);

  const liste = useMemo(() => {
    const debutJour = Math.floor(maintenant / 86400000) * 86400000; // Abidjan = UTC+0
      return (toutes ?? []).filter(
      (c) =>
        (!f.statut || c.statut === f.statut) &&
        (!f.date || (f.date === "jour" ? Date.parse(c.created_at) >= debutJour : Date.parse(c.created_at) < debutJour)) &&
        (!f.zone || (f.zone === "retrait" ? c.mode === "retrait" : c.mode === "livraison" && c.zone?.nom === zones.find((z) => z.id === f.zone)?.nom)) &&
        (!f.paiement || c.paiement_moyen === f.paiement),
    );
  }, [toutes, f, zones, maintenant]);

  if (erreur && !toutes) return <Erreur />;
  if (!toutes) return <Squelette />;

  const filtre = Object.values(f).some(Boolean);
  const choix = "h-11 rounded-control border-2 border-brun bg-blanc px-2.5 font-body text-16 text-brun";

  return (
    <>
      <div className="flex flex-wrap gap-2.5">
        <select aria-label="Statut" value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })} className={choix}>
          <option value="">Tous les statuts</option>
          {(Object.keys(STATUTS) as Statut[]).map((s) => (
            <option key={s} value={s}>
              {STATUTS[s].libelle}
            </option>
          ))}
        </select>
        <select aria-label="Date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={choix}>
          <option value="">Toutes les dates</option>
          <option value="jour">Aujourd&apos;hui</option>
          <option value="avant">Hier et avant</option>
        </select>
        <select aria-label="Commune" value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })} className={choix}>
          <option value="">Toutes les communes</option>
          <option value="retrait">Retrait au comptoir</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nom}
            </option>
          ))}
        </select>
        <select aria-label="Paiement" value={f.paiement} onChange={(e) => setF({ ...f, paiement: e.target.value })} className={choix}>
          <option value="">Tous les paiements</option>
          {(Object.keys(MOYENS) as Moyen[]).map((m) => (
            <option key={m} value={m}>
              {MOYENS[m].nom}
            </option>
          ))}
        </select>
        {filtre && (
          <Button variant="ghost" size="sm" onClick={() => setF(FILTRES_VIDES)} className="h-11">
            Effacer les filtres
          </Button>
        )}
      </div>

      {!toutes.length ? (
        <Vide texte="Aucune commande pour l'instant." />
      ) : (
        <div className="relative overflow-x-auto rounded-card border-2 border-brun bg-blanc">
          <table className="w-full min-w-[860px] border-collapse text-left text-16">
            <thead>
              <tr className="border-b-2 border-brun bg-creme-fonce font-label text-14">
                {["N°", "Date", "Client", "Commune", "Articles", "Total", "Paiement", "Statut"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2.5 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liste.map((c) => (
                <tr key={c.id} onClick={() => ouvrir(c.numero)} className="cursor-pointer border-b-2 border-creme-fonce hover:bg-creme">
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={(e) => (e.stopPropagation(), ouvrir(c.numero))}
                      className="cursor-pointer border-0 bg-transparent p-0 font-label text-16 font-bold whitespace-nowrap text-brun underline"
                    >
                      {numeroCommande(c.numero)}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{quand(c.created_at, maintenant)}</td>
                  <td className="px-3 py-2.5">{c.client_nom}</td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      {c.mode === "retrait" ? <StorefrontIcon size={16} weight="bold" aria-hidden /> : <MopedIcon size={16} weight="bold" aria-hidden />}
                      {c.mode === "retrait" ? "Retrait" : c.zone?.nom}
                    </span>
                  </td>
                  <td className="max-w-[260px] truncate px-3 py-2.5" title={resumeArticles(c)}>
                    {resumeArticles(c)}
                  </td>
                  <td className="px-3 py-2.5 font-label font-bold whitespace-nowrap">{formatFCFA(c.total)}</td>
                  <td className="px-3 py-2.5">{MOYENS[c.paiement_moyen].nom}</td>
                  <td className="px-3 py-2.5">
                    <Badge tone={STATUTS[c.statut].ton}>{STATUTS[c.statut].libelle}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!liste.length && (
            <p className="m-0 flex flex-wrap items-center gap-2 p-4 text-16">
              Aucune commande ne correspond à ces filtres.
              <Button variant="ghost" size="sm" onClick={() => setF(FILTRES_VIDES)}>
                Effacer les filtres
              </Button>
            </p>
          )}
        </div>
      )}
    </>
  );
}

/* États ---------------------------------------------------------------------- */

export function Squelette() {
  return (
    <div aria-busy="true" aria-label="Chargement" className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 rounded-card bg-creme-fonce" />
      ))}
    </div>
  );
}

export function Vide({ texte }: { texte: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-brun bg-blanc px-6 py-10 text-center">
      <ReceiptIcon size={56} weight="bold" aria-hidden />
      <span className="font-label text-24 font-bold">Rien à afficher pour l&apos;instant</span>
      <span className="max-w-[460px] text-16">{texte}</span>
    </div>
  );
}

export function Erreur() {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4 rounded-card border-2 border-erreur bg-blanc p-6">
      <WifiSlashIcon size={40} weight="bold" className="text-erreur" aria-hidden />
      <span className="flex flex-[1_1_320px] flex-col gap-1">
        <span className="font-label text-18 font-bold">Impossible de charger les commandes</span>
        <span className="text-16">Vérifiez la connexion internet. Les données se rechargent toutes seules.</span>
      </span>
      <Button onClick={() => useCommandesAdmin.getState().charger()}>Réessayer</Button>
    </div>
  );
}
