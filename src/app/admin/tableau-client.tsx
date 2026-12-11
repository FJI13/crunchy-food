"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, BellRingingIcon, CheckIcon, MopedIcon, StorefrontIcon, XIcon } from "@phosphor-icons/react";
import { avancer } from "@/components/admin/actions-commande";
import { DialogueRefus } from "@/components/admin/refus";
import { useCommandesAdmin } from "@/components/admin/veille-commandes";
import { useTic } from "@/components/admin/use-tic";
import { duree, estPayee, lieu, minutesDepuis, numeroCommande, resumeArticles, type CommandeAdmin } from "@/lib/equipe/commandes";
import { formatFCFA } from "@/lib/utils";

/** Les chiffres du tableau de bord se mettent à jour toutes les 30 s, sans transition (maquette). */
export function Rafraichir() {
  const router = useRouter();
  const version = useCommandesAdmin((s) => s.version);
  useEffect(() => {
    const i = setInterval(() => router.refresh(), 30_000);
    return () => clearInterval(i);
  }, [router]);
  // Une commande change (temps réel) : les chiffres suivent.
  useEffect(() => {
    if (version > 1) router.refresh();
  }, [version, router]);
  return null;
}

/** Commandes payées en attente d'acceptation, avec Accepter / Refuser. */
export function EnAttente() {
  const commandes = useCommandesAdmin((s) => s.commandes);
  const etat = useCommandesAdmin((s) => s.etat);
  const [aRefuser, setARefuser] = useState<CommandeAdmin | null>(null);
  const [envoi, setEnvoi] = useState<string | null>(null);
  const maintenant = useTic();
  const attente = commandes.filter((c) => c.statut === "nouvelle" && estPayee(c));
  const n = attente.length;

  return (
    <section className="flex flex-col gap-3 rounded-card border-2 border-brun bg-blanc p-4 shadow-hard-sm">
      <div className="flex flex-wrap items-center gap-2.5">
        <BellRingingIcon size={24} weight="fill" className="text-orange" aria-hidden />
        <h2 className="m-0 flex-1 font-label text-24 font-bold">
          {etat === "chargement" ? "Commandes en attente" : `${n} commande${n > 1 ? "s" : ""} en attente d'acceptation`}
        </h2>
        <Link
          href="/admin/commandes"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-control border-2 border-brun bg-blanc px-3.5 font-label text-16 font-bold text-brun no-underline"
        >
          Vue cuisine
          <ArrowRightIcon size={16} weight="bold" aria-hidden />
        </Link>
      </div>
      {etat !== "chargement" && !n && (
        <p className="m-0 text-16 text-brun-80">Aucune commande en attente. Les nouvelles arrivent ici avec un signal sonore.</p>
      )}
      {attente.map((c) => {
        const ModeIcone = c.mode === "retrait" ? StorefrontIcon : MopedIcon;
        return (
          <div
            key={c.id}
            className="grid grid-cols-1 items-center gap-2.5 rounded-control border-2 border-creme-fonce p-2.5 min-[900px]:grid-cols-[110px_minmax(140px,1fr)_minmax(0,2fr)_auto_auto]"
          >
            <Link href={`/admin/commandes?commande=${c.numero}`} className="flex flex-col text-brun no-underline">
              <span className="font-label text-18 font-bold underline">{numeroCommande(c.numero)}</span>
              <span className="text-14 text-brun-80">il y a {duree(minutesDepuis(c, maintenant))}</span>
            </Link>
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-label text-16 font-bold">{c.client_nom}</span>
              <span className="flex items-center gap-1.5 text-14">
                <ModeIcone size={14} weight="bold" aria-hidden />
                <span className="truncate">{lieu(c)}</span>
              </span>
            </span>
            <span className="truncate text-14" title={resumeArticles(c)}>
              {resumeArticles(c)}
            </span>
            <span className="font-label text-16 font-bold whitespace-nowrap">{formatFCFA(c.total)}</span>
            <span className="flex gap-2">
              <button
                type="button"
                disabled={envoi === c.id}
                onClick={async () => {
                  setEnvoi(c.id);
                  await avancer(c, "acceptee");
                  setEnvoi(null);
                }}
                aria-label={`Accepter ${numeroCommande(c.numero)}`}
                className="cf-press-sm inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-control border-2 border-brun bg-jaune px-3.5 font-label text-16 font-bold text-brun disabled:opacity-50"
              >
                <CheckIcon size={16} weight="bold" aria-hidden />
                Accepter
              </button>
              <button
                type="button"
                onClick={() => setARefuser(c)}
                aria-label={`Refuser ${numeroCommande(c.numero)}`}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-control border-2 border-brun bg-blanc px-3.5 font-label text-16 font-bold text-brun"
              >
                <XIcon size={16} weight="bold" aria-hidden />
                Refuser
              </button>
            </span>
          </div>
        );
      })}
      <DialogueRefus commande={aRefuser} onFermer={() => setARefuser(null)} />
    </section>
  );
}
