"use client";

import { useState, useTransition } from "react";
import { PaperPlaneRightIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ChefAvatar } from "@/components/ui/brand";
import { heureLisible, statutHoraires } from "@/lib/carte/horaires";
import type { Horaire } from "@/lib/carte/types";
import { messageSchema, type ChampMessage } from "@/lib/contact/schema";
import { useMaintenant } from "@/lib/use-maintenant";
import { cn } from "@/lib/utils";
import { envoyerMessage } from "./actions";

/* Statut en direct et horaires (heure d'Abidjan) ---------------------------- */

const GROUPES = [
  { libelle: "Lundi au jeudi", jours: [1, 2, 3, 4] },
  { libelle: "Vendredi et samedi", jours: [5, 6] },
  { libelle: "Dimanche", jours: [0] },
];

export function HorairesDirect({ horaires, fermetureTemporaire }: { horaires: Horaire[]; fermetureTemporaire: boolean }) {
  const maintenant = useMaintenant();
  const statut = maintenant ? statutHoraires(horaires, fermetureTemporaire, maintenant) : null;
  const jour = maintenant?.getUTCDay();

  return (
    <>
      <div
        role="status"
        className={cn(
          "flex min-h-[59px] items-center gap-3 rounded-card border-2 border-brun px-[18px] py-3.5",
          statut && !statut.ouvert ? "bg-brun text-creme" : "bg-jaune text-brun",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "size-3.5 shrink-0 rounded-full border-2",
            statut ? (statut.ouvert ? "border-brun bg-succes" : "border-creme bg-erreur") : "border-brun bg-brun-80",
          )}
        />
        <span className="font-label text-[20px] font-bold">{statut ? statut.libelle : "Horaires d'ouverture"}</span>
      </div>
      <div className="rounded-card border-2 border-brun bg-blanc px-[18px] py-1.5">
        {GROUPES.map((g, i) => {
          const h = horaires.find((x) => x.jour === g.jours[0]);
          const auj = jour !== undefined && g.jours.includes(jour);
          return (
            <div
              key={g.libelle}
              className={cn("flex justify-between gap-3 py-3 text-17", i < GROUPES.length - 1 && "border-b-2 border-dotted border-brun")}
            >
              <span className={cn("flex items-center gap-2", auj && "font-bold")}>
                {g.libelle}
                {auj && (
                  <span className="rounded-control border-2 border-brun bg-jaune px-2 py-px font-label text-[13px] font-bold">Aujourd&apos;hui</span>
                )}
              </span>
              <span className="font-label font-bold whitespace-nowrap">
                {h && !h.ferme ? `${heureLisible(h.ouverture)} à ${heureLisible(h.fermeture)}` : "Fermé"}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* Formulaire --------------------------------------------------------------- */

const champCls = (erreur?: string) =>
  cn("box-border rounded-control border-2 bg-blanc px-3.5 text-brun", erreur ? "border-erreur" : "border-brun");

function Erreur({ id, texte }: { id: string; texte?: string }) {
  if (!texte) return null;
  return (
    <span id={id} className="flex items-center gap-1.5 text-[15px] text-erreur">
      <WarningCircleIcon weight="bold" aria-hidden />
      {texte}
    </span>
  );
}

const VIDE = { nom: "", telephone: "", message: "" };
const ORDRE: ChampMessage[] = ["nom", "telephone", "message"];

export function FormulaireContact() {
  const [valeurs, setValeurs] = useState(VIDE);
  const [erreurs, setErreurs] = useState<Partial<Record<ChampMessage, string>>>({});
  const [erreurServeur, setErreurServeur] = useState("");
  const [envoye, setEnvoye] = useState<{ nom: string; telephone: string } | null>(null);
  const [envoi, demarrer] = useTransition();

  const changer = (k: ChampMessage) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    setValeurs((s) => ({ ...s, [k]: v }));
    setErreurs((s) => ({ ...s, [k]: undefined }));
  };

  const montrer = (e: Partial<Record<ChampMessage, string>>) => {
    setErreurs(e);
    const premier = ORDRE.find((k) => e[k]);
    const el = premier && document.querySelector<HTMLElement>(`[data-field="${premier}"]`);
    if (el) {
      const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior: reduit ? "auto" : "smooth" });
      el.focus({ preventScroll: true });
    }
  };

  const envoyer = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setErreurServeur("");
    const piege = String(new FormData(ev.currentTarget).get("site") ?? "");
    const verif = messageSchema.safeParse(valeurs);
    if (!verif.success) {
      const e: Partial<Record<ChampMessage, string>> = {};
      for (const i of verif.error.issues) e[i.path[0] as ChampMessage] ??= i.message;
      return montrer(e);
    }
    setErreurs({});
    demarrer(async () => {
      const res = await envoyerMessage(verif.data, piege);
      if (res.ok) setEnvoye({ nom: verif.data.nom, telephone: verif.data.telephone });
      else {
        setErreurServeur(res.message);
        if (res.champs) montrer(res.champs);
      }
    });
  };

  if (envoye)
    return (
      <div role="status" className="flex flex-col items-start gap-3.5">
        <div className="size-24 overflow-hidden rounded-full border-[3px] border-brun bg-jaune">
          <ChefAvatar size={90} />
        </div>
        <h2 className="m-0 font-display text-[48px] leading-[.95] font-normal">Message reçu.</h2>
        <p className="m-0 text-17 leading-normal">
          Merci {envoye.nom}. On vous répond sous 24 h au {envoye.telephone}.
        </p>
        <Button
          variant="ghost"
          onClick={() => {
            setValeurs(VIDE);
            setEnvoye(null);
          }}
        >
          Écrire un autre message
        </Button>
      </div>
    );

  return (
    <form noValidate onSubmit={envoyer} aria-labelledby="ecrivez" className="flex flex-col gap-4">
      <h2 id="ecrivez" className="m-0 font-label text-[28px] font-bold">
        Écrivez-nous
      </h2>
      {/* Piège à robots : invisible pour les personnes, ignoré par les lecteurs d'écran. */}
      <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px opacity-0" />
      <div className="flex flex-col gap-1.5">
        <label className="contents">
          <span className="font-label text-16 font-bold">Nom</span>
          <input
            data-field="nom"
            value={valeurs.nom}
            onChange={changer("nom")}
            autoComplete="name"
            maxLength={80}
            aria-invalid={!!erreurs.nom || undefined}
            aria-describedby={erreurs.nom ? "err-nom" : undefined}
            className={cn(champCls(erreurs.nom), "min-h-[52px] font-body text-16")}
          />
        </label>
        <Erreur id="err-nom" texte={erreurs.nom} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="contents">
          <span className="font-label text-16 font-bold">Téléphone</span>
          <input
            data-field="telephone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+225 07 08 12 34 56"
            value={valeurs.telephone}
            onChange={changer("telephone")}
            maxLength={20}
            aria-invalid={!!erreurs.telephone || undefined}
            aria-describedby={erreurs.telephone ? "err-telephone" : undefined}
            className={cn(champCls(erreurs.telephone), "min-h-[52px] font-label text-18 font-bold")}
          />
        </label>
        <Erreur id="err-telephone" texte={erreurs.telephone} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="contents">
          <span className="font-label text-16 font-bold">Message</span>
          <textarea
            data-field="message"
            rows={5}
            value={valeurs.message}
            onChange={changer("message")}
            maxLength={2000}
            placeholder="Une question sur une commande, un événement, une remarque…"
            aria-invalid={!!erreurs.message || undefined}
            aria-describedby={erreurs.message ? "err-message" : undefined}
            className={cn(champCls(erreurs.message), "resize-y py-3 font-body text-16 leading-normal")}
          />
        </label>
        <Erreur id="err-message" texte={erreurs.message} />
      </div>
      {erreurServeur && (
        <p role="alert" className="m-0 flex items-center gap-2 rounded-control border-2 border-erreur bg-blanc px-3 py-2.5 text-16 text-erreur">
          <WarningCircleIcon size={20} weight="bold" className="shrink-0" aria-hidden />
          {erreurServeur}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth icon={PaperPlaneRightIcon} disabled={envoi}>
        {envoi ? "Envoi…" : "Envoyer"}
      </Button>
      <span className="text-[15px] text-brun-80">Pour une commande en cours, appelez-nous : c&apos;est plus rapide.</span>
    </form>
  );
}
