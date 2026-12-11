"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  CircleIcon,
  CookingPotIcon,
  DoorIcon,
  HandPalmIcon,
  MapTrifoldIcon,
  MoneyIcon,
  MopedIcon,
  NavigationArrowIcon,
  PackageIcon,
  PhoneCallIcon,
  PhoneIcon,
  PhoneXIcon,
  WarningIcon,
  WhatsappLogoIcon,
} from "@phosphor-icons/react";
import { Dialog } from "@/components/ui/feedback";
import { billets, especes, etape, ETAPE_SQL, ETAPES, promis, PROBLEMES, type Course, type Motif } from "@/lib/livreur/courses";
import { heure, numeroCommande } from "@/lib/equipe/commandes";
import { cn, formatFCFA } from "@/lib/utils";
import { avancerCourse, signalerProbleme } from "../../actions";

type Vue = "detail" | "encaissement" | "probleme" | "livree";
const ICONES_PROBLEME: Record<Motif, typeof PhoneXIcon> = {
  injoignable: PhoneXIcon,
  adresse_introuvable: MapTrifoldIcon,
  client_absent: DoorIcon,
  refus_client: HandPalmIcon,
};

const gros = "flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-control border-2 border-brun px-4 font-label text-24 font-bold text-brun disabled:cursor-not-allowed disabled:opacity-50";

type Props = { course: Course; telephoneRestaurant: string; dernierProbleme: { motif: string; created_at: string } | null };

export function CourseClient({ course: c, telephoneRestaurant, dernierProbleme }: Props) {
  const router = useRouter();
  const [vue, setVue] = useState<Vue>(c.statut === "livree" ? "livree" : "detail");
  const [coches, setCoches] = useState<number[]>([]);
  const [confirmer, setConfirmer] = useState(false);
  const [recu, setRecu] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, demarrer] = useTransition();
  const [signale, setSignale] = useState<{ motif: Motif; at: string } | null>(
    dernierProbleme && PROBLEMES.some((p) => p.motif === dernierProbleme.motif) ? { motif: dernierProbleme.motif as Motif, at: dernierProbleme.created_at } : null,
  );
  const [bilan, setBilan] = useState<{ recu: number } | null>(null);

  const e = etape(c);
  const cash = especes(c);
  const prenom = c.client_nom.split(" ")[0];
  const chiffres = c.client_telephone.replace(/\D/g, "");
  const lieu = [c.repere, c.quartier, c.zone?.nom, "Abidjan"].filter(Boolean).join(", ");
  const tousCoches = coches.length === c.lignes.length;
  const montantRecu = Number(recu.replace(/\D/g, "")) || 0;

  const lancer = (vers: "recuperee" | "en_route" | "livree", especesRecues?: number, ensuite?: () => void) =>
    demarrer(async () => {
      setErreur("");
      const r = await avancerCourse(c.id, vers, especesRecues);
      if (!r.ok) return setErreur(r.message);
      ensuite?.();
      router.refresh();
    });

  const etapeSuivante = () => {
    const vers = ETAPE_SQL[e];
    if (!vers) return;
    if (vers === "livree") return setConfirmer(true);
    lancer(vers);
  };

  /* Livrée ---------------------------------------------------------------- */
  if (vue === "livree") {
    const rendu = bilan && cash ? bilan.recu - c.total : 0;
    return (
      <main id="contenu" className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-8 text-center">
        <span className="flex size-24 items-center justify-center rounded-full border-[3px] border-brun bg-succes text-blanc">
          <CheckIcon size={52} weight="bold" aria-hidden />
        </span>
        <h1 className="m-0 font-display text-75 leading-none font-normal">Livrée.</h1>
        <p role="status" className="m-0 text-24 leading-snug">
          {numeroCommande(c.numero)} remise à {prenom}.{" "}
          {cash
            ? `Encaissé : ${formatFCFA(c.total)}${rendu > 0 ? `, monnaie rendue : ${formatFCFA(rendu)}` : ""}.`
            : "Déjà payée en ligne."}
        </p>
        <Link href="/livreur" className={cn(gros, "bg-jaune no-underline")}>
          Course suivante
          <ArrowRightIcon size={24} weight="bold" aria-hidden />
        </Link>
      </main>
    );
  }

  /* Encaissement ------------------------------------------------------------ */
  if (vue === "encaissement") {
    const rendu = montantRecu - c.total;
    return (
      <main id="contenu" className="flex flex-1 flex-col">
        <div className="flex flex-col gap-5 px-4 py-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setVue("detail")} aria-label="Retour" className="flex size-14 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun">
              <ArrowLeftIcon size={24} weight="bold" aria-hidden />
            </button>
            <span className="font-label text-24 font-bold">
              {numeroCommande(c.numero)} · {prenom}
            </span>
          </div>
          <section className="flex flex-col items-center gap-1 rounded-card border-2 border-brun bg-jaune p-5">
            <span className="text-18">Montant à encaisser</span>
            <span className="font-label text-56 leading-none font-bold">{formatFCFA(c.total)}</span>
          </section>
          <div className="flex flex-col gap-2.5">
            <span id="donne" className="font-label text-18 font-bold">
              Le client vous donne
            </span>
            <div role="group" aria-labelledby="donne" className="grid grid-cols-2 gap-2.5">
              {billets(c.total).map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-pressed={montantRecu === b}
                  onClick={() => (setRecu(String(b)), setErreur(""))}
                  className={cn("min-h-16 cursor-pointer rounded-control border-2 border-brun font-label text-24 font-bold text-brun", montantRecu === b ? "bg-jaune" : "bg-blanc")}
                >
                  {b === c.total ? "Compte juste" : formatFCFA(b)}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-17 font-bold">Autre montant (FCFA)</span>
              <input
                inputMode="numeric"
                value={recu}
                onChange={(ev) => (setRecu(ev.target.value.replace(/\D/g, "").slice(0, 7)), setErreur(""))}
                className="h-16 rounded-control border-2 border-brun bg-blanc px-4 font-label text-32 font-bold text-brun"
              />
            </label>
          </div>
          {montantRecu >= c.total && (
            <section role="status" className="flex flex-col items-center gap-1 rounded-card border-2 border-brun bg-blanc p-4">
              <span className="text-18">Rendu de monnaie</span>
              <span className="font-label text-56 leading-none font-bold">{formatFCFA(rendu)}</span>
              <span className="text-17">Le client donne {formatFCFA(montantRecu)}.</span>
            </section>
          )}
          {montantRecu > 0 && montantRecu < c.total && (
            <section role="alert" className="rounded-card border-2 border-erreur bg-blanc p-4 font-label text-24 font-bold text-erreur">
              Il manque {formatFCFA(c.total - montantRecu)}.
            </section>
          )}
          {erreur && (
            <p role="alert" className="m-0 font-label text-18 font-bold text-erreur">
              {erreur}
            </p>
          )}
        </div>
        <div className="sticky bottom-0 mt-auto border-t-2 border-brun bg-creme p-4">
          <button
            type="button"
            disabled={envoi || montantRecu < c.total}
            onClick={() => lancer("livree", montantRecu, () => (setBilan({ recu: montantRecu }), setVue("livree")))}
            className={cn(gros, "bg-jaune")}
          >
            <MoneyIcon size={26} weight="bold" aria-hidden />
            J&apos;ai encaissé {formatFCFA(c.total)}
          </button>
        </div>
      </main>
    );
  }

  /* Problème ---------------------------------------------------------------- */
  if (vue === "probleme") {
    const p = signale ? PROBLEMES.find((x) => x.motif === signale.motif) : null;
    return (
      <main id="contenu" className="flex flex-1 flex-col">
        <div className="flex flex-col gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setVue("detail")} aria-label="Retour" className="flex size-14 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun">
              <ArrowLeftIcon size={24} weight="bold" aria-hidden />
            </button>
            <span className="flex flex-col">
              <span className="font-label text-24 font-bold">Un problème ?</span>
              <span className="text-16">
                {numeroCommande(c.numero)} · {prenom} · {c.zone?.nom}
              </span>
            </span>
          </div>
          {p && signale ? (
            <>
              <section role="status" className="flex flex-col gap-2 rounded-card border-2 border-brun bg-blanc p-4">
                <span className="flex items-center gap-2 font-label text-18 font-bold text-succes">
                  <CheckCircleIcon size={24} weight="fill" aria-hidden />
                  Signalé au restaurant à {heure(signale.at)}
                </span>
                <span className="font-label text-24 font-bold">{p.libelle}</span>
                <span className="text-18 leading-snug">{p.conseil}</span>
              </section>
              <button type="button" onClick={() => setSignale(null)} className={cn(gros, "bg-blanc text-18")}>
                Choisir un autre motif
              </button>
            </>
          ) : (
            PROBLEMES.map((x) => {
              const Glyphe = ICONES_PROBLEME[x.motif];
              return (
                <button
                  key={x.motif}
                  type="button"
                  disabled={envoi}
                  onClick={() =>
                    demarrer(async () => {
                      setErreur("");
                      const r = await signalerProbleme(c.id, x.motif);
                      if (!r.ok) return setErreur(r.message);
                      setSignale({ motif: x.motif, at: new Date().toISOString() });
                    })
                  }
                  className={cn(gros, "justify-start bg-blanc")}
                >
                  <Glyphe size={28} weight="bold" aria-hidden />
                  {x.libelle}
                </button>
              );
            })
          )}
          {erreur && (
            <p role="alert" className="m-0 font-label text-18 font-bold text-erreur">
              {erreur}
            </p>
          )}
        </div>
        <div className="sticky bottom-0 mt-auto border-t-2 border-brun bg-creme p-4">
          <a href={`tel:${telephoneRestaurant.replace(/[^\d+]/g, "")}`} className={cn(gros, "bg-jaune no-underline")}>
            <PhoneCallIcon size={26} weight="fill" aria-hidden />
            Appeler le restaurant
          </a>
        </div>
      </main>
    );
  }

  /* Détail ------------------------------------------------------------------ */
  const action = ETAPES[e].action;
  const IconeAction = e === "a_recuperer" ? PackageIcon : e === "recuperee" ? MopedIcon : CheckCircleIcon;
  const bloque = e === "cuisine" || (e === "a_recuperer" && !tousCoches);

  return (
    <main id="contenu" className="flex flex-1 flex-col">
      <div className="flex flex-col gap-4 px-4 py-4">
        <div className="flex items-center gap-3">
          <Link href="/livreur" aria-label="Retour à la liste" className="flex size-14 shrink-0 items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun">
            <ArrowLeftIcon size={24} weight="bold" aria-hidden />
          </Link>
          <span className="flex flex-1 flex-col">
            <span className="font-label text-24 font-bold">{numeroCommande(c.numero)}</span>
            <span className="text-16">Promis à {heure(promis(c))}</span>
          </span>
          <span className="rounded-control bg-brun px-2.5 py-1 font-label text-16 font-bold text-creme">{ETAPES[e].libelle}</span>
        </div>

        {e === "cuisine" && (
          <div role="status" className="flex items-center gap-2.5 rounded-control border-2 border-brun bg-creme-fonce p-3 text-18">
            <CookingPotIcon size={24} weight="fill" aria-hidden />
            En cuisine : attendez qu&apos;elle soit prête au comptoir.
          </div>
        )}

        <section aria-label="Client" className="flex flex-col gap-3 rounded-card border-2 border-brun bg-blanc p-4">
          <span className="font-label text-32 font-bold">{prenom}</span>
          <div className="grid grid-cols-2 gap-2.5">
            <a href={`tel:+${chiffres}`} className={cn(gros, "min-h-16 bg-jaune text-18 no-underline")}>
              <PhoneIcon size={24} weight="fill" aria-hidden />
              Appeler
            </a>
            <a href={`https://wa.me/${chiffres}`} target="_blank" rel="noopener noreferrer" className={cn(gros, "min-h-16 bg-blanc text-18 no-underline")}>
              <WhatsappLogoIcon size={24} weight="bold" aria-hidden />
              WhatsApp
            </a>
          </div>
        </section>

        <section aria-label="Adresse" className="flex flex-col gap-2 rounded-card border-2 border-brun bg-blanc p-4">
          <span className="font-label text-16 font-bold tracking-label text-brun-80">REPÈRE</span>
          <span className="font-label text-32 leading-tight font-bold">{c.repere || "Aucun repère : appelez le client"}</span>
          <span className="text-18">
            {c.quartier}
            <br />
            <strong className="font-label">{c.zone?.nom}</strong>
          </span>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lieu)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(gros, "min-h-16 bg-blanc text-18 no-underline")}
          >
            <NavigationArrowIcon size={24} weight="bold" aria-hidden />
            Itinéraire
          </a>
        </section>

        <section aria-label="Contenu du sac" className="flex flex-col gap-2 rounded-card border-2 border-brun bg-blanc p-4">
          <span className="font-label text-18 font-bold">{e === "a_recuperer" ? "Vérifiez le sac avant de partir" : "Contenu du sac"}</span>
          {c.lignes.map((l, i) => {
            const coche = coches.includes(i) || (e !== "a_recuperer" && e !== "cuisine");
            return (
              <button
                key={i}
                type="button"
                role="checkbox"
                aria-checked={coche}
                disabled={e !== "a_recuperer"}
                onClick={() => setCoches((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}
                className={cn(
                  "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-control border-2 px-3 py-2 text-left text-brun disabled:cursor-default",
                  coche ? "border-brun bg-creme-fonce" : "border-creme-fonce bg-blanc",
                )}
              >
                {coche ? <CheckCircleIcon size={28} weight="fill" className="shrink-0 text-succes" aria-hidden /> : <CircleIcon size={28} weight="bold" className="shrink-0" aria-hidden />}
                <span className="flex flex-col">
                  <span className="font-label text-18 font-bold">
                    {l.quantite} × {l.nom}
                  </span>
                  {l.options_texte && <span className="text-16">{l.options_texte}</span>}
                </span>
              </button>
            );
          })}
        </section>

        <section aria-label="Paiement" className={cn("flex flex-col gap-1 rounded-card border-2 border-brun p-4", cash ? "bg-jaune" : "bg-creme-fonce")}>
          <span className="font-label text-18 font-bold">{cash ? "Espèces à encaisser" : "Déjà payé"}</span>
          <span className="font-label text-42 leading-none font-bold">{formatFCFA(c.total)}</span>
          <span className="text-16">{cash ? "Le client paie à la remise. Vérifiez la monnaie avant de partir." : "Payé en ligne : n'encaissez rien."}</span>
        </section>

        <button type="button" onClick={() => setVue("probleme")} className={cn(gros, "min-h-14 border-erreur bg-blanc text-18 text-erreur")}>
          <WarningIcon size={22} weight="bold" aria-hidden />
          Signaler un problème
        </button>
        {erreur && (
          <p role="alert" className="m-0 font-label text-18 font-bold text-erreur">
            {erreur}
          </p>
        )}
      </div>

      {action && (
        <div className="sticky bottom-0 mt-auto flex flex-col gap-2 border-t-2 border-brun bg-creme p-4">
          {e === "a_recuperer" && !tousCoches && <span className="text-center text-17">Cochez chaque article pour valider la récupération.</span>}
          <button type="button" disabled={envoi || bloque} onClick={etapeSuivante} className={cn(gros, "bg-jaune")}>
            <IconeAction size={26} weight="bold" aria-hidden />
            {action}
          </button>
        </div>
      )}

      <Dialog
        open={confirmer}
        onOpenChange={setConfirmer}
        title={`${numeroCommande(c.numero)} remise à ${prenom} ?`}
        description={cash ? `Ensuite, vous encaissez ${formatFCFA(c.total)} en espèces.` : "La commande est déjà payée : n'encaissez rien."}
        actions={
          <div className="flex w-full flex-col gap-2.5">
            <button
              type="button"
              disabled={envoi}
              onClick={() => {
                setConfirmer(false);
                if (cash) setVue("encaissement");
                else lancer("livree", undefined, () => setVue("livree"));
              }}
              className={cn(gros, "bg-jaune")}
            >
              <CheckIcon size={24} weight="bold" aria-hidden />
              {cash ? "Oui, encaisser" : "Oui, c'est livré"}
            </button>
            <button type="button" onClick={() => setConfirmer(false)} className={cn(gros, "bg-blanc text-18")}>
              Pas encore
            </button>
          </div>
        }
      />
    </main>
  );
}
