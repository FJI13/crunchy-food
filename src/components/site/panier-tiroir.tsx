"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  CaretDownIcon,
  CheckCircleIcon,
  ClockIcon,
  HandbagSimpleIcon,
  InfoIcon,
  LockSimpleIcon,
  MapPinIcon,
  MopedIcon,
  StorefrontIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/display";
import { QuantityStepper } from "@/components/ui/forms";
import { ChefAvatar } from "@/components/ui/brand";
import { cn, formatFCFA } from "@/lib/utils";
import { usePanier, useUi } from "@/stores/panier";
import { useCarte, useTotaux } from "./carte-provider";
import { FermerTiroir, Tiroir } from "./tiroir";
import { ImageProduit } from "./image-produit";

const delai = (z: { delai_min: number; delai_max: number }) => `${z.delai_min} à ${z.delai_max} min`;

function CodePromo() {
  const code = usePanier((s) => s.code);
  const setCode = usePanier((s) => s.setCode);
  const { resultatPromo } = useTotaux();
  const [saisie, setSaisie] = useState(code ?? "");
  const id = useId();

  const appliquer = () => {
    const c = saisie.trim().toUpperCase();
    if (c) setCode(c);
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-label text-16 font-bold">
        Code promo
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          placeholder="CRUNCH10"
          value={saisie}
          onChange={(e) => {
            setSaisie(e.target.value.toUpperCase());
            if (resultatPromo.etat === "inconnu") setCode(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && appliquer()}
          autoComplete="off"
          aria-invalid={resultatPromo.etat === "inconnu" || undefined}
          className="box-border min-h-12 min-w-0 flex-1 rounded-control border-2 border-brun bg-blanc px-3.5 font-label text-17 font-bold tracking-[.04em] text-brun uppercase"
        />
        <Button variant="secondary" onClick={appliquer}>
          Appliquer
        </Button>
      </div>
      {resultatPromo.etat === "applique" && (
        <div className="flex items-center gap-2.5 text-16 text-succes">
          <CheckCircleIcon size={20} weight="fill" aria-hidden />
          <span className="flex-1">
            <strong className="font-label">{resultatPromo.code}</strong> appliqué · {resultatPromo.description}
          </span>
          <button
            type="button"
            onClick={() => {
              setCode(null);
              setSaisie("");
            }}
            aria-label="Retirer le code"
            className="flex size-11 cursor-pointer items-center justify-center border-0 bg-transparent text-brun"
          >
            <XIcon size={18} weight="bold" aria-hidden />
          </button>
        </div>
      )}
      {resultatPromo.etat === "inconnu" && (
        <span role="alert" className="flex items-center gap-2 text-16 text-erreur">
          <WarningCircleIcon size={18} weight="bold" aria-hidden />
          {resultatPromo.message}
        </span>
      )}
    </div>
  );
}

function AnnulerRetrait() {
  const retire = usePanier((s) => s.retire);
  const annuler = usePanier((s) => s.annulerRetrait);
  const oublier = usePanier((s) => s.oublierRetrait);
  const carte = useCarte();

  useEffect(() => {
    if (!retire) return;
    const t = setTimeout(oublier, 5000);
    return () => clearTimeout(t);
  }, [retire, oublier]);

  if (!retire) return null;
  const nom = carte.produits.find((p) => p.id === retire.ligne.produitId)?.nom ?? "Article";
  return (
    <div role="status" className="flex items-center gap-3 rounded-control bg-brun py-1.5 pr-1.5 pl-3.5 text-16 text-creme">
      <span className="min-w-0 flex-1">« {nom} » retiré du panier.</span>
      <Button icon={ArrowCounterClockwiseIcon} onClick={annuler}>
        Annuler
      </Button>
    </div>
  );
}

export function PanierTiroir() {
  const carte = useCarte();
  const router = useRouter();
  const ouvert = useUi((s) => s.panierOuvert);
  const fermer = useUi((s) => s.fermerPanier);
  const changerQuantite = usePanier((s) => s.changerQuantite);
  const setMode = usePanier((s) => s.setMode);
  const setZone = usePanier((s) => s.setZone);
  const t = useTotaux();
  const zonesActives = carte.zones.filter((z) => z.active);
  const liv = t.mode === "livraison";
  const minimum = carte.restaurant.minimum_livraison;

  const commander = () => {
    if (t.sousMinimum || !t.nombre) return;
    fermer();
    router.push("/commande");
  };

  return (
    <Tiroir ouvert={ouvert} onFermer={fermer} titre="Votre panier" largeur={480}>
      <div className="flex shrink-0 items-center gap-3 border-b-2 border-brun bg-creme py-3.5 pr-4 pl-5">
        <h2 className="m-0 flex-1 font-display text-[44px] leading-none font-normal">Votre panier</h2>
        <span className="font-label text-16 font-bold">
          {t.nombre} article{t.nombre > 1 ? "s" : ""}
        </span>
        <FermerTiroir
          aria-label="Fermer le panier"
          className="cf-press-sm flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun"
        >
          <XIcon size={22} weight="bold" aria-hidden />
        </FermerTiroir>
      </div>

      {t.nombre === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 overflow-y-auto p-8 text-center">
          <AnnulerRetrait />
          <div className="relative size-[150px]">
            <div className="size-[150px] overflow-hidden rounded-full border-4 border-brun bg-jaune shadow-hard">
              <ChefAvatar size={142} />
            </div>
            <div className="absolute -bottom-2 -left-[18px] flex size-[68px] -rotate-10 items-center justify-center rounded-xl border-2 border-brun bg-blanc shadow-hard-sm">
              <HandbagSimpleIcon size={36} weight="bold" aria-hidden />
            </div>
          </div>
          <h3 className="m-0 font-display text-[44px] leading-[.95] font-normal text-balance">
            Votre panier attend son premier burger.
          </h3>
          <p className="m-0 text-16 leading-normal text-brun-80">
            Livraison dès {formatFCFA(minimum)} de commande, offerte dès {formatFCFA(carte.restaurant.livraison_offerte_des)}.
          </p>
          <Button
            size="lg"
            iconRight={ArrowRightIcon}
            onClick={() => {
              fermer();
              router.push("/carte");
            }}
          >
            Voir la carte
          </Button>
        </div>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto overscroll-contain px-4 pt-4 pb-6 [&>*]:shrink-0">
            <div
              role="radiogroup"
              aria-label="Mode de commande"
              className="grid grid-cols-2 overflow-hidden rounded-control border-2 border-brun bg-blanc"
            >
              {(
                [
                  ["livraison", "Livraison", MopedIcon],
                  ["retrait", "Retrait", StorefrontIcon],
                ] as const
              ).map(([m, l, Ic], i) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={t.mode === m}
                  onClick={() => setMode(m)}
                  className={cn(
                    "flex min-h-[52px] cursor-pointer items-center justify-center gap-2 border-0 font-label text-18 font-bold text-brun",
                    t.mode === m ? "bg-jaune" : "bg-blanc",
                    i === 1 && "border-l-2 border-brun",
                  )}
                >
                  <Ic size={20} weight="bold" aria-hidden />
                  {l}
                </button>
              ))}
            </div>

            {liv && t.zone ? (
              <>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-16 font-bold">Commune de livraison</span>
                  <span className="relative block">
                    <select
                      value={t.zone.id}
                      onChange={(e) => setZone(e.target.value)}
                      className="min-h-[52px] w-full appearance-none rounded-control border-2 border-brun bg-blanc pr-11 pl-3.5 font-body text-16 text-brun shadow-hard-sm"
                    >
                      {zonesActives.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.nom} · {formatFCFA(z.frais)}
                        </option>
                      ))}
                    </select>
                    <CaretDownIcon
                      size={18}
                      weight="bold"
                      aria-hidden
                      className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
                    />
                  </span>
                  <span className="flex items-center gap-1.5 text-[15px] text-brun-80">
                    <ClockIcon weight="bold" aria-hidden />
                    Livré en {delai(t.zone)} à {t.zone.nom}.
                  </span>
                </label>
                <div className="flex flex-col gap-2 rounded-control border-2 border-brun bg-blanc px-3.5 py-3">
                  <span className="flex items-center gap-2 font-label text-16 font-bold">
                    {t.livraisonOfferte ? (
                      <CheckCircleIcon size={18} weight="fill" aria-hidden />
                    ) : (
                      <MopedIcon size={18} weight="bold" aria-hidden />
                    )}
                    {t.livraisonOfferte
                      ? "Livraison offerte"
                      : `Encore ${formatFCFA(t.resteLivraisonOfferte)} pour la livraison offerte`}
                  </span>
                  <div className="h-3.5 overflow-hidden rounded-control border-2 border-brun bg-creme-fonce">
                    <div
                      className="box-border h-full border-r-2 border-brun bg-jaune transition-[width] duration-300 ease-out"
                      style={{
                        width: `${Math.min(100, Math.round((t.sousTotal / carte.restaurant.livraison_offerte_des) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-start gap-3 rounded-control border-2 border-brun bg-blanc px-3.5 py-3 text-16 leading-[1.45]">
                <MapPinIcon size={22} weight="bold" aria-hidden className="mt-0.5 shrink-0" />
                <span>
                  <strong className="font-label">{carte.restaurant.adresse.split(",").slice(0, 2).join(",")}</strong>
                  <br />
                  Prêt en {carte.restaurant.temps_preparation_minutes} min. Aucun frais.
                </span>
              </div>
            )}

            <ul className="m-0 flex list-none flex-col p-0">
              {t.details.map((l) => (
                <li
                  key={l.uid}
                  className="grid grid-cols-[76px_minmax(0,1fr)] gap-3.5 border-b-2 border-dotted border-brun py-3.5"
                >
                  <span className="relative block size-[76px] overflow-hidden rounded-xl border-2 border-brun bg-creme-fonce">
                    <ImageProduit produit={l.produit} fill sizes="76px" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="font-label text-18 leading-[1.15] font-bold">{l.produit.nom}</span>
                    {l.options && <span className="text-[15px] leading-[1.4] text-brun-80">{l.options}</span>}
                    <div className="mt-0.5 flex items-center justify-between gap-2.5">
                      <QuantityStepper
                        value={l.quantite}
                        min={0}
                        onChange={(n) => changerQuantite(l.uid, n)}
                        itemLabel={l.produit.nom}
                      />
                      <Price amount={l.total} size={20} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <AnnulerRetrait />
            <CodePromo />

            <dl className="m-0 flex flex-col gap-2 border-t-2 border-brun pt-3.5 text-17">
              <div className="flex justify-between gap-3">
                <dt>Sous-total</dt>
                <dd className="m-0 font-label font-bold">{formatFCFA(t.sousTotal)}</dd>
              </div>
              {t.remise > 0 && (
                <div className="flex justify-between gap-3 text-succes">
                  <dt>Réduction {t.code}</dt>
                  <dd className="m-0 font-label font-bold">-{formatFCFA(t.remise)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt>{liv && t.zone ? `Livraison · ${t.zone.nom}` : "Retrait au restaurant"}</dt>
                <dd className="m-0 font-label font-bold">{t.frais ? formatFCFA(t.frais) : "Offerte"}</dd>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <dt className="font-label text-[20px] font-bold">Total</dt>
                <dd className="m-0 font-label text-[48px] leading-none font-bold">{formatFCFA(t.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="flex shrink-0 flex-col gap-2 border-t-2 border-brun bg-blanc px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
            {t.sousMinimum && (
              <span className="flex items-center gap-2 text-16 text-erreur">
                <InfoIcon weight="bold" aria-hidden />
                Encore {formatFCFA(t.resteMinimum)} pour atteindre le minimum de livraison.
              </span>
            )}
            <Button size="lg" fullWidth disabled={t.sousMinimum} icon={LockSimpleIcon} onClick={commander}>
              Commander · {formatFCFA(t.total)}
            </Button>
            {liv && (
              <span className="text-center text-[15px] text-brun-80">
                Commande minimum en livraison : {formatFCFA(minimum)}.
              </span>
            )}
          </div>
        </>
      )}
    </Tiroir>
  );
}
