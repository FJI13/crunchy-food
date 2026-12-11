"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CaretDownIcon,
  CaretUpIcon,
  CheckCircleIcon,
  CheckIcon,
  CookingPotIcon,
  CreditCardIcon,
  HourglassMediumIcon,
  HouseIcon,
  MopedIcon,
  PepperIcon,
  PhoneIcon,
  ReceiptIcon,
  ShoppingBagIcon,
  StorefrontIcon,
  ThumbsUpIcon,
  WarningOctagonIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ChefAvatar, ChefLoader } from "@/components/ui/brand";
import { useCarte } from "@/components/site/carte-provider";
import { createClient } from "@/lib/supabase/client";
import { heureDe } from "@/lib/carte/creneaux";
import { MOYENS, type Moyen } from "@/lib/commande/schema";
import { LOGOS_PAIEMENT } from "@/lib/commande/logos";
import { cn, formatFCFA } from "@/lib/utils";
import { usePanier, useUi } from "@/stores/panier";
import type { Selection } from "@/lib/carte/types";
import { noterCommande, simulerPaiement } from "../../actions";

type Statut = "nouvelle" | "acceptee" | "preparation" | "prete" | "livraison" | "livree" | "annulee";
type Suivi = {
  numero: number;
  statut: Statut;
  mode: "livraison" | "retrait";
  zone: string | null;
  zone_delai_min: number | null;
  zone_delai_max: number | null;
  quartier: string | null;
  prenom: string;
  sous_total: number;
  remise: number;
  frais_livraison: number;
  total: number;
  promo_code: string | null;
  paiement_moyen: Moyen;
  paiement_statut: "en_attente" | "reussi" | "echoue" | "rembourse";
  motif_annulation: string | null;
  programmee_pour: string | null;
  created_at: string;
  note: number | null;
  lignes: { produit_id: string | null; nom: string; options: string | null; quantite: number; total: number; selection: Partial<Selection> }[];
  historique: { statut: Statut; at: string }[] | null;
};

const ETAPE: Record<Statut, number> = { nouvelle: 0, acceptee: 1, preparation: 2, prete: 2, livraison: 3, livree: 4, annulee: 0 };
const DUREE_VALIDATION = 120;

const reduit = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Lignes({ s }: { s: Suivi }) {
  return (
    <>
      {s.lignes.map((l, i) => (
        <div key={i} className="flex justify-between gap-3 border-b-2 border-dotted border-brun py-2.5 text-16">
          <span>
            <strong className="font-label">
              {l.quantite} × {l.nom}
            </strong>
            {l.options && (
              <>
                <br />
                <span className="text-[15px] text-brun-80">{l.options}</span>
              </>
            )}
          </span>
          <span className="font-label font-bold whitespace-nowrap">{formatFCFA(l.total)}</span>
        </div>
      ))}
    </>
  );
}

function Carte({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-[18px] rounded-card border-2 border-brun bg-blanc px-6 py-8 text-center shadow-hard-lg", className)}>
      {children}
    </div>
  );
}

function ChefPouce() {
  return (
    <div className="relative size-[120px]">
      <div className="size-[120px] overflow-hidden rounded-full border-4 border-brun bg-jaune">
        <ChefAvatar size={112} />
      </div>
      <span className="absolute -right-3 -bottom-1 flex size-[52px] -rotate-8 items-center justify-center rounded-xl border-2 border-brun bg-blanc text-orange">
        <ThumbsUpIcon size={30} weight="fill" aria-hidden />
      </span>
    </div>
  );
}

export function SuiviClient({ token, simulation }: { token: string; simulation: boolean }) {
  const carte = useCarte();
  const router = useRouter();
  const vider = usePanier((s) => s.vider);
  const ajouter = usePanier((s) => s.ajouter);
  const setMode = usePanier((s) => s.setMode);
  const ouvrirPanier = useUi((s) => s.ouvrirPanier);
  const [s, setS] = useState<Suivi | null | undefined>(undefined);
  const [confirmationVue, setConfirmationVue] = useState(false);
  const [delaiDepasse, setDelaiDepasse] = useState(false);
  const [reste, setReste] = useState(DUREE_VALIDATION);
  const [aide, setAide] = useState(false);
  const [detail, setDetail] = useState(false);
  const [note, setNote] = useState<number | null>(null);
  const [, demarrer] = useTransition();
  const sablier = useRef<HTMLSpanElement>(null);
  const halo = useRef<HTMLSpanElement>(null);
  const trajet = useRef<SVGPathElement>(null);
  const scooter = useRef<SVGGElement>(null);

  const charger = useCallback(async () => {
    const { data, error } = await createClient().rpc("suivi_commande", { p_token: token });
    if (error) return setS(null);
    setS((data as Suivi | null) ?? null);
  }, [token]);

  const payee = !!s && (s.paiement_statut === "reussi" || s.paiement_moyen === "especes");
  const ecran: "attente" | "reussi" | "echoue" | "annule" | "suivi" | "livree" | null = !s
    ? null
    : s.statut === "annulee" && s.motif_annulation === "Paiement annulé par le client"
      ? "annule"
      : s.statut === "livree"
        ? "livree"
        : s.paiement_statut === "echoue" || (delaiDepasse && !payee)
          ? "echoue"
          : !payee
            ? "attente"
            : s.statut === "nouvelle" && !confirmationVue
              ? "reussi"
              : "suivi";

  // Premier chargement puis actualisation : 3 s pendant la validation du paiement, 15 s ensuite.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial depuis Supabase
    void charger();
  }, [charger]);
  useEffect(() => {
    if (ecran === "annule" || ecran === "livree" || ecran === null) return;
    const id = setInterval(charger, ecran === "attente" ? 3000 : 15000);
    return () => clearInterval(id);
  }, [ecran, charger]);

  // Compte à rebours de validation (2:00), échec automatique à 0.
  useEffect(() => {
    if (ecran !== "attente") return;
    const id = setInterval(() => setReste((r) => (r <= 1 ? (setDelaiDepasse(true), 0) : r - 1)), 1000);
    return () => clearInterval(id);
  }, [ecran]);

  // Le panier est vidé une seule fois, quand le paiement est acquis.
  useEffect(() => {
    if (!payee) return;
    const cle = "cf-panier-vide-pour";
    try {
      if (localStorage.getItem(cle) === token) return;
      localStorage.setItem(cle, token);
    } catch {}
    vider();
  }, [payee, token, vider]);

  // Animations : sablier, halo de l'étape en cours, position du livreur.
  useEffect(() => {
    if (reduit()) return;
    const anims: Animation[] = [];
    if (ecran === "attente" && sablier.current)
      anims.push(
        sablier.current.animate([{ transform: "rotate(0)" }, { transform: "rotate(0)", offset: 0.7 }, { transform: "rotate(180deg)" }], {
          duration: 1400,
          iterations: Infinity,
          easing: "cubic-bezier(.65,0,.35,1)",
        }),
      );
    if (ecran === "suivi" && halo.current)
      anims.push(
        halo.current.animate([{ boxShadow: "0 0 0 0 rgba(255,184,0,.9)" }, { boxShadow: "0 0 0 12px rgba(255,184,0,0)" }], {
          duration: 1400,
          iterations: Infinity,
        }),
      );
    return () => anims.forEach((a) => a.cancel());
  }, [ecran, s?.statut]);
  useEffect(() => {
    if (!trajet.current || !scooter.current || !s) return;
    const L = trajet.current.getTotalLength();
    const pt = trajet.current.getPointAtLength(L * (ETAPE[s.statut] >= 3 ? 0.62 : 0));
    scooter.current.setAttribute("transform", `translate(${pt.x},${pt.y})`);
  }, [s, ecran]);

  if (s === undefined) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <ChefLoader message="Le chef retrouve votre commande…" />
      </main>
    );
  }
  if (s === null) {
    return (
      <main className="mx-auto flex max-w-[620px] flex-col items-center gap-5 px-4 py-16 text-center text-brun">
        <h1 className="m-0 font-display text-56 leading-[.95] font-normal">Commande introuvable.</h1>
        <p className="m-0 text-17">Ce lien de suivi n&apos;est pas valide. Vérifiez le SMS reçu ou appelez-nous.</p>
        <Button asChild size="lg">
          <Link href="/carte">Voir la carte</Link>
        </Button>
      </main>
    );
  }

  const moyen = MOYENS[s.paiement_moyen].nom;
  const ref = `CF-${s.numero}`;
  const liv = s.mode === "livraison";
  const base = new Date(s.programmee_pour ?? s.created_at).getTime();
  const trajetMin = liv && s.zone_delai_min && s.zone_delai_max ? Math.round((s.zone_delai_min + s.zone_delai_max) / 2) : 0;
  const arrivee = new Date(base + (carte.restaurant.temps_preparation_minutes + trajetMin) * 60_000);
  const etape = ETAPE[s.statut];
  const quandEtape = (st: Statut[]) => {
    const h = s.historique?.find((x) => st.includes(x.statut));
    return h ? heureDe(new Date(h.at)) : "";
  };
  const etapes: [string, Statut[], typeof ReceiptIcon][] = [
    ["Reçue", ["nouvelle"], ReceiptIcon],
    ["Acceptée", ["acceptee"], CheckIcon],
    ["En préparation", ["preparation", "prete"], CookingPotIcon],
    [liv ? "En livraison" : "Prête au comptoir", ["livraison"], liv ? MopedIcon : StorefrontIcon],
    [liv ? "Livrée" : "Récupérée", ["livree"], HouseIcon],
  ];
  const paye = s.paiement_moyen === "especes" ? `À payer en espèces au livreur : ${formatFCFA(s.total)}.` : `Payé ${formatFCFA(s.total)} par ${moyen}.`;
  const quand = s.programmee_pour
    ? `Programmée pour ${heureDe(new Date(s.programmee_pour))}.`
    : liv
      ? `Livraison prévue vers ${heureDe(arrivee)}.`
      : `Prête vers ${heureDe(arrivee)}.`;
  const tel = carte.restaurant.telephone.replace(/\s/g, "");

  const simuler = (issue: "reussi" | "echoue" | "annule" | "relance") =>
    demarrer(async () => {
      await simulerPaiement(token, issue);
      if (issue === "relance") {
        setDelaiDepasse(false);
        setReste(DUREE_VALIDATION);
      }
      await charger();
    });

  const recommander = () => {
    for (const l of s.lignes) {
      if (!l.produit_id || !carte.produits.some((p) => p.id === l.produit_id && p.actif)) continue;
      ajouter(
        l.produit_id,
        { taille: l.selection.taille ?? 0, viande: l.selection.viande ?? 0, sauces: l.selection.sauces ?? [], supplements: l.selection.supplements ?? [] },
        l.quantite,
      );
    }
    setMode(s.mode);
    router.push("/carte");
    ouvrirPanier();
  };

  // --- Écrans de paiement ----------------------------------------------------
  if (ecran === "attente" || ecran === "reussi" || ecran === "echoue" || ecran === "annule") {
    return (
      <main className="mx-auto box-border flex max-w-[620px] flex-col gap-5 px-4 pt-6 pb-12 text-brun min-[760px]:px-8 min-[760px]:pt-14 min-[760px]:pb-24">
        <Carte>
          <span className="font-label text-16 font-bold text-brun-80">
            Commande {ref} · {moyen}
          </span>

          {ecran === "attente" && (
            <>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex size-24 items-center justify-center rounded-card border-2 border-brun bg-jaune">
                  <span ref={sablier} className="inline-flex">
                    <HourglassMediumIcon size={56} weight="bold" aria-hidden />
                  </span>
                </div>
                {LOGOS_PAIEMENT[s.paiement_moyen].length > 0 && (
                  <div className="flex h-16 items-center gap-3 rounded-card border-2 border-brun bg-blanc px-4">
                    {LOGOS_PAIEMENT[s.paiement_moyen].map((l) => (
                      // eslint-disable-next-line @next/next/no-img-element -- logos vectoriels de petite taille
                      <img key={l.src} src={l.src} alt={l.alt} width={l.largeur} height={l.hauteur} className={l.carre ? "block h-12 w-auto" : "block h-10 w-auto"} />
                    ))}
                  </div>
                )}
              </div>
              <h1 className="m-0 font-display text-[52px] leading-[.95] font-normal text-balance">
                {s.paiement_moyen === "carte"
                  ? `Validez le paiement de ${formatFCFA(s.total)} sur la page de votre banque.`
                  : `Validez le paiement de ${formatFCFA(s.total)} sur votre téléphone ${moyen}.`}
              </h1>
              <p className="m-0 text-17 leading-normal">
                Une demande de paiement a été envoyée. Saisissez votre code secret pour confirmer.
              </p>
              <div role="timer" aria-live="off" className="font-label text-[64px] leading-none font-bold">
                {Math.floor(reste / 60)}:{String(reste % 60).padStart(2, "0")}
              </div>
              <button
                type="button"
                onClick={() => setAide((a) => !a)}
                aria-expanded={aide}
                className="min-h-11 cursor-pointer border-0 bg-transparent font-label text-18 font-bold text-brun underline decoration-jaune decoration-4"
              >
                Je n&apos;ai rien reçu
              </button>
              {aide && (
                <div className="box-border flex w-full flex-col gap-3 rounded-control border-2 border-brun bg-creme p-3.5 text-left text-16 leading-[1.45]">
                  <span>
                    Vérifiez que le numéro saisi est bien votre numéro {moyen} et qu&apos;il a du réseau. Vous pouvez renvoyer la demande ou
                    changer de moyen de paiement.
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    <Button icon={ArrowClockwiseIcon} onClick={() => simuler("relance")}>
                      Renvoyer la demande
                    </Button>
                    <Button variant="ghost" onClick={() => router.push("/commande")}>
                      Changer de moyen
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}

          {ecran === "reussi" && (
            <>
              <ChefPouce />
              <h1 className="m-0 font-display text-56 leading-[.95] font-normal">Commande {ref} confirmée.</h1>
              <p className="m-0 text-17 leading-normal">
                {paye} On s&apos;y met. {quand}
              </p>
              <div className="w-full border-t-2 border-dotted border-brun text-left">
                <Lignes s={s} />
                {s.remise > 0 && (
                  <div className="flex justify-between border-b-2 border-dotted border-brun py-2.5 text-16 text-succes">
                    <span>Réduction {s.promo_code}</span>
                    <span className="font-label font-bold">-{formatFCFA(s.remise)}</span>
                  </div>
                )}
                {liv && (
                  <div className="flex justify-between border-b-2 border-dotted border-brun py-2.5 text-16">
                    <span>Livraison · {s.zone}</span>
                    <span className="font-label font-bold">{s.frais_livraison ? formatFCFA(s.frais_livraison) : "Offerte"}</span>
                  </div>
                )}
                <div className="flex justify-between py-3 font-label text-[22px] font-bold">
                  <span>{s.paiement_moyen === "especes" ? "Total à payer" : "Total payé"}</span>
                  <span>{formatFCFA(s.total)}</span>
                </div>
              </div>
              <Button size="lg" fullWidth iconRight={ArrowRightIcon} onClick={() => setConfirmationVue(true)}>
                Suivre ma commande
              </Button>
            </>
          )}

          {ecran === "echoue" && (
            <>
              <div className="flex size-24 items-center justify-center rounded-card border-[3px] border-erreur bg-blanc text-erreur">
                <WarningOctagonIcon size={56} weight="bold" aria-hidden />
              </div>
              <h1 className="m-0 font-display text-[52px] leading-[.95] font-normal">Paiement refusé par {moyen}.</h1>
              <p className="m-0 font-label text-[22px] font-bold text-erreur">
                {delaiDepasse && s.paiement_statut !== "echoue" ? "Délai de validation dépassé." : "Solde insuffisant ou validation refusée."}
              </p>
              <p className="m-0 flex items-center gap-2 rounded-control border-2 border-brun bg-creme px-3.5 py-2.5 text-17">
                <CheckCircleIcon size={22} weight="fill" aria-hidden className="text-succes" />
                Aucun montant n&apos;a été débité.
              </p>
              <div className="flex w-full flex-col gap-2.5">
                <Button size="lg" fullWidth icon={ArrowClockwiseIcon} onClick={() => simuler("relance")}>
                  Réessayer
                </Button>
                <Button variant="ghost" size="lg" fullWidth icon={CreditCardIcon} onClick={() => router.push("/commande")}>
                  Changer de moyen de paiement
                </Button>
              </div>
            </>
          )}

          {ecran === "annule" && (
            <>
              <div className="flex size-24 items-center justify-center rounded-card border-2 border-brun bg-creme-fonce">
                <ShoppingBagIcon size={56} weight="bold" aria-hidden />
              </div>
              <h1 className="m-0 font-display text-[52px] leading-[.95] font-normal">Paiement annulé, votre panier est conservé.</h1>
              <p className="m-0 text-17 leading-normal">Rien n&apos;a été débité. Vous pouvez reprendre quand vous voulez.</p>
              <div className="flex w-full flex-col gap-2.5">
                <Button
                  size="lg"
                  fullWidth
                  icon={ArrowLeftIcon}
                  onClick={() => {
                    router.push("/carte");
                    ouvrirPanier();
                  }}
                >
                  Revenir au panier
                </Button>
                <Button variant="ghost" size="lg" fullWidth onClick={() => router.push("/commande")}>
                  Payer autrement
                </Button>
              </div>
            </>
          )}
        </Carte>

        {simulation && ecran === "attente" && (
          <div className="flex flex-wrap items-center gap-2 rounded-control border-2 border-dashed border-brun-80 px-3 py-2.5 text-[15px] text-brun-80">
            <span className="font-label font-bold">Développement · simuler la réponse :</span>
            {(
              [
                ["reussi", "Réussi"],
                ["echoue", "Solde insuffisant"],
                ["annule", "Annulé"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => simuler(k)}
                className="min-h-11 cursor-pointer rounded-control border-2 border-brun bg-blanc px-3 font-label text-[15px] font-bold text-brun"
              >
                {l}
              </button>
            ))}
          </div>
        )}
      </main>
    );
  }

  // --- Livrée ----------------------------------------------------------------
  if (ecran === "livree") {
    const noteAffichee = note ?? s.note ?? 0;
    const livreeA = quandEtape(["livree"]);
    return (
      <main className="mx-auto box-border grid max-w-site items-center gap-8 px-4 pt-5 pb-8 text-brun min-[760px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] min-[760px]:px-8 min-[760px]:pt-10 min-[760px]:pb-24">
        <div className="flex flex-col gap-[18px]">
          <ChefPouce />
          <h1 className="m-0 font-display text-[clamp(72px,9vw,120px)] leading-[.88] font-normal">Bon appétit !</h1>
          <p className="m-0 text-17">
            Commande {ref} {liv ? "livrée" : "récupérée"}
            {livreeA ? ` à ${livreeA}` : ""}.
          </p>
          <div className="flex flex-col gap-3 rounded-card border-2 border-brun bg-blanc p-[18px] shadow-hard">
            <span className="font-label text-[20px] font-bold">Ça a bien craqué ?</span>
            <div role="radiogroup" aria-label="Note sur 5" className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={noteAffichee === n}
                  aria-label={`${n} sur 5`}
                  onClick={() => {
                    setNote(n);
                    demarrer(async () => {
                      await noterCommande(token, n);
                    });
                  }}
                  className={cn(
                    "flex size-12 cursor-pointer items-center justify-center border-0 bg-transparent p-0",
                    n <= noteAffichee ? "text-orange" : "text-brun-80",
                  )}
                >
                  <PepperIcon size={36} weight={n <= noteAffichee ? "fill" : "bold"} aria-hidden />
                </button>
              ))}
            </div>
            <span className="text-16 text-brun-80" role="status">
              {noteAffichee
                ? `Merci ! Note enregistrée : ${noteAffichee} piment${noteAffichee > 1 ? "s" : ""} sur 5.`
                : "Notez de 1 à 5 piments."}
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" icon={ArrowCounterClockwiseIcon} onClick={recommander}>
              Recommander la même chose
            </Button>
          </div>
        </div>
        <Image
          src="/photos/gens-amis-rire.jpg"
          alt="Des amis rient autour d'un repas"
          width={900}
          height={1040}
          sizes="(max-width: 759px) 100vw, 40vw"
          className="cf-croquee box-border block h-[260px] w-full rounded-card border-2 border-brun object-cover shadow-hard min-[760px]:h-[520px]"
        />
      </main>
    );
  }

  // --- Suivi -----------------------------------------------------------------
  return (
    <main className="mx-auto box-border flex max-w-site flex-col gap-6 px-4 pt-5 pb-8 text-brun min-[760px]:px-8 min-[760px]:pt-10 min-[760px]:pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-16 font-bold text-brun-80">
            Commande {ref} · {liv ? `${s.quartier}, ${s.zone}` : "Retrait au restaurant"}
          </span>
          <span className="font-label text-[20px] font-bold">{liv ? "Arrivée estimée" : "Prête vers"}</span>
          <span className="font-label text-[clamp(64px,9vw,120px)] leading-[.9] font-bold">{heureDe(arrivee)}</span>
          <span className="text-17">
            {etape >= 3 ? (liv ? "Votre livreur est en route." : "Votre commande vous attend au comptoir.") : "La cuisine prépare votre commande."}
          </span>
        </div>
        <a
          href={`tel:${tel}`}
          className="cf-press-sm inline-flex min-h-[52px] items-center gap-2 rounded-control border-2 border-brun bg-blanc px-[18px] font-label text-18 font-bold text-brun no-underline"
        >
          <PhoneIcon weight="bold" aria-hidden />
          Contacter le restaurant
        </a>
      </div>

      <ol aria-label="Étapes de la commande" className="m-0 grid list-none gap-3 p-0 min-[760px]:grid-cols-5 min-[760px]:gap-4">
        {etapes.map(([label, statuts, Ic], i) => {
          const fait = i < etape;
          const cour = i === etape;
          const Glyph = fait ? CheckIcon : Ic;
          return (
            <li key={label} aria-current={cour ? "step" : undefined} className="relative flex items-center gap-3 min-[760px]:flex-col min-[760px]:items-start">
              <span
                ref={cour ? halo : undefined}
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-brun",
                  fait ? "bg-brun text-creme" : cour ? "bg-jaune text-brun shadow-hard-sm" : "bg-blanc text-brun",
                )}
              >
                <Glyph size={22} weight="bold" aria-hidden />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className={cn("font-label text-18 font-bold", i > etape && "opacity-60")}>{label}</span>
                <span className="text-[15px] text-brun-80">{i <= etape ? quandEtape(statuts) : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="h-2.5 overflow-hidden rounded-control border-2 border-brun bg-creme-fonce">
        <div
          className="box-border h-full border-r-2 border-brun bg-jaune transition-[width] duration-300"
          style={{ width: `${Math.round((etape / 4) * 100)}%` }}
        />
      </div>

      <div className="grid items-start gap-6 min-[760px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-card border-2 border-brun bg-creme-fonce shadow-hard">
          <svg viewBox="140 100 480 260" role="img" aria-label="Trajet du livreur entre le restaurant et votre adresse" className="block h-auto w-full">
            <path d="M -20 372 C 60 340 120 392 190 360 C 240 338 290 350 320 372 C 360 400 430 392 480 362 C 540 328 620 350 720 336" fill="none" stroke="#3A1D0D" strokeWidth={38} strokeLinecap="round" />
            <path d="M 335 378 C 348 338 332 304 348 276" fill="none" stroke="#3A1D0D" strokeWidth={20} strokeLinecap="round" />
            <path d="M -20 372 C 60 340 120 392 190 360 C 240 338 290 350 320 372 C 360 400 430 392 480 362 C 540 328 620 350 720 336" fill="none" stroke="#FFFFFF" strokeWidth={34} strokeLinecap="round" />
            <path d="M 335 378 C 348 338 332 304 348 276" fill="none" stroke="#FFFFFF" strokeWidth={16} strokeLinecap="round" />
            <path ref={trajet} d="M 370 225 C 400 170 470 165 520 235" fill="none" stroke="#3A1D0D" strokeWidth={4} strokeDasharray="1 9" strokeLinecap="round" />
            <circle cx={370} cy={225} r={16} fill="#E85D04" stroke="#3A1D0D" strokeWidth={3} />
            <text x={370} y={262} textAnchor="middle" paintOrder="stroke" stroke="#F3E6CF" strokeWidth={5} fill="#3A1D0D" className="font-label text-16 font-bold">
              Crunchy Food
            </text>
            {liv && (
              <>
                <circle cx={520} cy={235} r={14} fill="#FFFFFF" stroke="#3A1D0D" strokeWidth={3} />
                <circle cx={520} cy={235} r={5} fill="#3A1D0D" />
                <text x={520} y={272} textAnchor="middle" paintOrder="stroke" stroke="#F3E6CF" strokeWidth={5} fill="#3A1D0D" className="font-label text-16 font-bold">
                  Vous · {s.quartier}
                </text>
                <g ref={scooter} transform="translate(370,225)">
                  <circle r={22} fill="#FFB800" stroke="#3A1D0D" strokeWidth={3} />
                  <foreignObject x={-12} y={-12} width={24} height={24}>
                    <MopedIcon size={24} weight="bold" color="#3A1D0D" aria-hidden />
                  </foreignObject>
                </g>
              </>
            )}
          </svg>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5 rounded-card border-2 border-brun bg-blanc p-4 text-16 leading-[1.45]">
            {etape >= 3 && liv ? (
              <>
                <MopedIcon size={26} weight="bold" aria-hidden className="shrink-0" />
                Votre livreur est en route. Il vous appelle à l&apos;arrivée.
              </>
            ) : (
              <>
                <CookingPotIcon size={26} weight="bold" aria-hidden className="shrink-0" />
                {liv ? "Votre livreur apparaîtra ici dès que la commande quitte la cuisine." : "Nous vous prévenons dès que c'est prêt."}
              </>
            )}
          </div>
          <div className="overflow-hidden rounded-card border-2 border-brun bg-blanc">
            <button
              type="button"
              onClick={() => setDetail((d) => !d)}
              aria-expanded={detail}
              className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-4 font-label text-18 font-bold text-brun"
            >
              <span>Détail de la commande · {formatFCFA(s.total)}</span>
              {detail ? <CaretUpIcon weight="bold" aria-hidden /> : <CaretDownIcon weight="bold" aria-hidden />}
            </button>
            {detail && (
              <div className="px-4 pb-3 [&>div:first-child]:border-t-2">
                <Lignes s={s} />
                <div className="border-t-2 border-brun pt-2 text-16">{paye}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
