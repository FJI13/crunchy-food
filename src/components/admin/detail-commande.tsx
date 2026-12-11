"use client";

import { useEffect, useState } from "react";
import {
  ArrowRightIcon,
  ClockIcon,
  MapPinIcon,
  MopedIcon,
  PhoneIcon,
  StorefrontIcon,
  WarningIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { Sheet } from "@/components/ui/feedback";
import { Select } from "@/components/ui/forms";
import { createClient } from "@/lib/supabase/client";
import { MOYENS } from "@/lib/commande/schema";
import {
  duree,
  estPayee,
  etapeSuivante,
  heure,
  lieu,
  minutesDepuis,
  numeroCommande,
  PAIEMENT_STATUTS,
  quand,
  SELECTION_COMMANDE,
  STATUTS,
  type CommandeAdmin,
  type Statut,
} from "@/lib/equipe/commandes";
import { formatFCFA } from "@/lib/utils";
import { PROBLEMES } from "@/lib/livreur/courses";
import { avancer, choisirLivreur } from "./actions-commande";
import { useCommandesAdmin } from "./veille-commandes";
import { useTic } from "./use-tic";

type Props = {
  numero: number | null;
  /** Gérant ou administrateur : peut annuler une commande déjà acceptée. */
  direction: boolean;
  onFermer: () => void;
  onRefuser: (c: CommandeAdmin) => void;
};

const telLien = (t: string) => "tel:" + t.replace(/[^\d+]/g, "");

/** Détail d'une commande (panneau à droite) : client, articles, montants, paiement, livreur, historique. */
export function DetailCommande({ numero, direction, onFermer, onRefuser }: Props) {
  const enCours = useCommandesAdmin((s) => (numero ? s.commandes.find((c) => c.numero === numero) : undefined));
  const livreurs = useCommandesAdmin((s) => s.livreurs);
  const version = useCommandesAdmin((s) => s.version);
  const [autre, setAutre] = useState<CommandeAdmin | null>(null);
  const [introuvable, setIntrouvable] = useState(false);
  const [historique, setHistorique] = useState<{ statut: Statut; created_at: string }[]>([]);
  const [reference, setReference] = useState<string | null>(null);
  const [problemes, setProblemes] = useState<{ motif: string; created_at: string }[]>([]);
  const [action, setAction] = useState(false);
  const commande = enCours ?? (autre?.numero === numero ? autre : null);

  // Commande terminée (absente de la vue cuisine) : lue directement.
  useEffect(() => {
    if (!numero || enCours) return;
    let actif = true;
    createClient()
      .from("commandes")
      .select(SELECTION_COMMANDE)
      .eq("numero", numero)
      .maybeSingle()
      .then(({ data }) => {
        if (!actif) return;
        setAutre(data as unknown as CommandeAdmin | null);
        setIntrouvable(!data);
      });
    return () => {
      actif = false;
    };
  }, [numero, enCours, version]);

  const id = commande?.id;
  useEffect(() => {
    if (!id) return;
    let actif = true;
    const sb = createClient();
    Promise.all([
      sb.from("commande_historique").select("statut, created_at").eq("commande_id", id).order("created_at"),
      sb.from("paiements").select("reference").eq("commande_id", id).order("created_at", { ascending: false }).limit(1),
      sb.from("livraison_problemes").select("motif, created_at").eq("commande_id", id).order("created_at"),
    ]).then(([h, p, pb]) => {
      if (!actif) return;
      setHistorique(h.data ?? []);
      setReference(p.data?.[0]?.reference ?? null);
      setProblemes(pb.data ?? []);
    });
    return () => {
      actif = false;
    };
  }, [id, version]);

  const ouvert = numero !== null;
  const titre = commande ? numeroCommande(commande.numero) : numero ? numeroCommande(numero) : "";

  return (
    <Sheet open={ouvert} onOpenChange={(o) => !o && onFermer()} title={titre} className="max-w-[480px]">
      {!commande ? (
        <p className="m-0 text-17">{introuvable ? "Cette commande n'existe pas ou n'est pas visible avec votre rôle." : "Chargement…"}</p>
      ) : (
        <Contenu
          c={commande}
          direction={direction}
          historique={historique}
          problemes={problemes}
          reference={reference}
          livreurs={livreurs}
          action={action}
          setAction={setAction}
          onRefuser={onRefuser}
        />
      )}
    </Sheet>
  );
}

function Contenu({
  c,
  direction,
  historique,
  problemes,
  reference,
  livreurs,
  action,
  setAction,
  onRefuser,
}: {
  c: CommandeAdmin;
  direction: boolean;
  historique: { statut: Statut; created_at: string }[];
  problemes: { motif: string; created_at: string }[];
  reference: string | null;
  livreurs: ReturnType<typeof useCommandesAdmin.getState>["livreurs"];
  action: boolean;
  setAction: (v: boolean) => void;
  onRefuser: (c: CommandeAdmin) => void;
}) {
  const st = STATUTS[c.statut];
  const suivante = etapeSuivante(c);
  const payee = estPayee(c);
  const termine = c.statut === "livree" || c.statut === "annulee";
  const peutAttribuer = c.mode === "livraison" && ["nouvelle", "acceptee", "preparation", "prete"].includes(c.statut);
  const peutRefuser = c.statut === "nouvelle" || (direction && !termine);
  const ModeIcone = c.mode === "retrait" ? StorefrontIcon : MopedIcon;
  const maintenant = useTic();

  const lancer = async () => {
    setAction(true);
    await avancer(c);
    setAction(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <Badge tone={st.ton}>{st.libelle}</Badge>
        <span className="text-16 text-brun-80">
          {quand(c.created_at, maintenant)} · depuis {duree(minutesDepuis(c, maintenant))}
        </span>
      </div>

      {c.programmee_pour && (
        <div className="flex items-center gap-2 rounded-control border-2 border-brun bg-jaune px-3 py-2 font-label text-16 font-bold">
          <ClockIcon size={18} weight="bold" aria-hidden />
          Programmée pour {quand(c.programmee_pour, maintenant)}
        </div>
      )}
      {c.statut === "annulee" && c.motif_annulation && (
        <div className="rounded-control border-2 border-erreur bg-blanc px-3 py-2 text-16">
          <strong className="font-label">Annulée :</strong> {c.motif_annulation}
        </div>
      )}
      {problemes.map((p, i) => (
        <div key={i} role="alert" className="flex items-center gap-2 rounded-control border-2 border-erreur bg-blanc px-3 py-2 text-16">
          <WarningIcon size={18} weight="bold" className="shrink-0 text-erreur" aria-hidden />
          <span>
            <strong className="font-label">Livreur, {heure(p.created_at)} :</strong> {PROBLEMES.find((x) => x.motif === p.motif)?.libelle ?? "Autre problème"}
          </span>
        </div>
      ))}
      {!payee && !termine && (
        <div className="flex items-center gap-2 rounded-control border-2 border-brun bg-creme-fonce px-3 py-2 text-16">
          <WarningIcon size={18} weight="bold" aria-hidden />
          Paiement {PAIEMENT_STATUTS[c.paiement_statut].toLowerCase()} : la commande ne peut pas encore partir en cuisine.
        </div>
      )}

      <section aria-label="Client" className="flex flex-col gap-1.5 rounded-card border-2 border-brun bg-blanc p-4">
        <span className="font-label text-14 font-bold tracking-label text-brun-80">CLIENT</span>
        <span className="font-label text-18 font-bold">{c.client_nom}</span>
        <a href={telLien(c.client_telephone)} className="inline-flex min-h-11 items-center gap-2 self-start font-label text-17 font-bold text-brun">
          <PhoneIcon size={18} weight="bold" aria-hidden />
          {c.client_telephone}
        </a>
        <span className="flex items-center gap-2 text-16">
          <ModeIcone size={18} weight="bold" aria-hidden />
          {lieu(c)}
        </span>
        {c.repere && (
          <span className="flex items-start gap-2 text-16">
            <MapPinIcon size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden />
            Repère : {c.repere}
          </span>
        )}
      </section>

      <section aria-label="Articles" className="flex flex-col gap-2 rounded-card border-2 border-brun bg-blanc p-4">
        {c.lignes.map((l, i) => (
          <div key={i} className="flex justify-between gap-3 text-16">
            <span className="flex flex-col">
              <strong className="font-label text-17">
                {l.quantite} × {l.nom}
              </strong>
              {l.options_texte && <span className="text-14 text-brun-80">{l.options_texte}</span>}
            </span>
            <span className="font-label font-bold whitespace-nowrap">{formatFCFA(l.total)}</span>
          </div>
        ))}
        <div className="mt-1 flex justify-between border-t-2 border-creme-fonce pt-2 text-16">
          <span>Sous-total</span>
          <span>{formatFCFA(c.sous_total)}</span>
        </div>
        {c.remise > 0 && (
          <div className="flex justify-between text-16">
            <span>Réduction{c.promo_code ? ` (${c.promo_code})` : ""}</span>
            <span>− {formatFCFA(c.remise)}</span>
          </div>
        )}
        <div className="flex justify-between text-16">
          <span>Livraison</span>
          <span>{c.mode === "retrait" ? "Retrait" : c.frais_livraison ? formatFCFA(c.frais_livraison) : "Offerte"}</span>
        </div>
        <div className="flex justify-between font-label text-24 font-bold">
          <span>Total</span>
          <span>{formatFCFA(c.total)}</span>
        </div>
      </section>

      <section aria-label="Paiement" className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-card border-2 border-brun bg-blanc p-4 text-16">
        <span className="text-brun-80">Paiement</span>
        <span className="font-label font-bold">{MOYENS[c.paiement_moyen].nom}</span>
        <span className="text-brun-80">Référence</span>
        <span className="break-all">{reference ?? (c.paiement_moyen === "especes" ? "À encaisser" : "Paiement simulé")}</span>
        <span className="text-brun-80">État</span>
        <span>{PAIEMENT_STATUTS[c.paiement_statut]}</span>
        {c.especes_recues != null && (
          <>
            <span className="text-brun-80">Espèces reçues</span>
            <span>{formatFCFA(c.especes_recues)}</span>
          </>
        )}
      </section>

      {peutAttribuer ? (
        <Select
          label="Livreur"
          value={c.livreur_id ?? ""}
          onChange={(e) => choisirLivreur(c, e.target.value || null)}
          options={[
            { value: "", label: livreurs.length ? "Choisir un livreur" : "Aucun livreur enregistré" },
            ...livreurs.map((l) => ({
              value: l.id,
              label: `${l.nom} · ${l.statut === "disponible" ? "disponible" : l.statut === "en_course" ? "en course" : "hors service"}${l.courses ? ` (${l.courses} en cours)` : ""}`,
            })),
          ]}
        />
      ) : (
        c.livreur_id && (
          <p className="m-0 text-16">
            Livreur : <strong className="font-label">{livreurs.find((l) => l.id === c.livreur_id)?.nom ?? "—"}</strong>
          </p>
        )
      )}

      <section aria-label="Historique" className="flex flex-col gap-1.5">
        <span className="font-label text-14 font-bold tracking-label text-brun-80">HISTORIQUE</span>
        <ol className="m-0 flex list-none flex-col gap-1 p-0">
          {historique.map((h, i) => (
            <li key={i} className="flex justify-between gap-3 text-16">
              <span>{STATUTS[h.statut].libelle}</span>
              <span className="text-brun-80">{heure(h.created_at)}</span>
            </li>
          ))}
        </ol>
      </section>

      {!termine && (
        <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-col gap-2.5 border-t-2 border-brun bg-creme px-6 py-4">
          {suivante && (
            <Button fullWidth iconRight={ArrowRightIcon} onClick={lancer} disabled={action || (c.statut === "nouvelle" && !payee)}>
              {suivante.libelle}
            </Button>
          )}
          {peutRefuser && (
            <Button variant="ghost" fullWidth icon={XIcon} onClick={() => onRefuser(c)} disabled={action}>
              {c.statut === "nouvelle" ? "Refuser" : "Annuler la commande"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
