"use client";

import { useRef, useState } from "react";
import {
  ArrowBendDownRightIcon,
  CheckSquareIcon,
  CircleIcon,
  HeartIcon,
  PepperIcon,
  PlusIcon,
  ProhibitIcon,
  RadioButtonIcon,
  SquareIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Price, Sticker } from "@/components/ui/display";
import { QuantityStepper } from "@/components/ui/forms";
import { cn, formatFCFA } from "@/lib/utils";
import { volerVersPanier } from "@/lib/anim";
import { prixLigne } from "@/lib/carte/prix";
import { ALTERNATIVES, SUGGESTIONS, TON_STICKER } from "@/lib/carte/config";
import { SELECTION_VIDE, type Produit, type Selection } from "@/lib/carte/types";
import { usePanier, useUi } from "@/stores/panier";
import { useCarte } from "./carte-provider";
import { FermerTiroir, Tiroir } from "./tiroir";
import { ImageProduit } from "./image-produit";
import { useSession } from "./session";
import { basculerFavori } from "@/app/(site)/compte/actions";

const PIMENT = ["Pas pimenté", "Léger", "Relevé", "Très piquant"];

/** Ajoute au panier avec l'animation de vol et le toast. */
export function useAjouter() {
  const ajouter = usePanier((s) => s.ajouter);
  const toast = useUi((s) => s.afficherToast);
  return (p: Produit, selection: Selection = SELECTION_VIDE, quantite = 1, source?: Element | null) => {
    ajouter(p.id, selection, quantite);
    volerVersPanier(source);
    toast(quantite > 1 ? `${quantite} × ${p.nom} ajoutés` : `${p.nom} ajouté`);
  };
}

type Option = { cle: string; label: string; prix: string; actif: boolean; choisir: () => void };

function Groupe({
  titre,
  obligatoire,
  aide,
  type,
  options,
}: {
  titre: string;
  obligatoire: boolean;
  aide: string;
  type: "radio" | "checkbox";
  options: Option[];
}) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0" role={type === "radio" ? "radiogroup" : "group"}>
      <legend className="mb-2 w-full p-0">
        <span className="flex items-center justify-between gap-3">
          <span className="font-label text-[22px] font-bold">{titre}</span>
          <span
            className={cn(
              "rounded-control border-2 border-brun px-2 py-0.5 font-label text-14 font-bold",
              obligatoire ? "bg-jaune" : "bg-blanc",
            )}
          >
            {obligatoire ? "Obligatoire" : "Facultatif"}
          </span>
        </span>
        <span className="mt-1 block text-[15px] text-brun-80">{aide}</span>
      </legend>
      {options.map((o) => {
        const Ic = type === "radio" ? (o.actif ? RadioButtonIcon : CircleIcon) : o.actif ? CheckSquareIcon : SquareIcon;
        return (
          <button
            key={o.cle}
            type="button"
            role={type}
            aria-checked={o.actif}
            onClick={o.choisir}
            className={cn(
              "box-border grid min-h-[52px] w-full cursor-pointer grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 rounded-control border-2 border-brun px-3.5 py-2 text-left font-body text-16 text-brun",
              o.actif ? "bg-jaune shadow-hard-sm" : "bg-blanc",
            )}
          >
            <Ic size={22} weight={o.actif ? "fill" : "bold"} aria-hidden />
            <span>{o.label}</span>
            <span className="font-label text-16 font-bold whitespace-nowrap">{o.prix}</span>
          </button>
        );
      })}
    </fieldset>
  );
}

function Contenu({ produit: p }: { produit: Produit }) {
  const carte = useCarte();
  const ouvrirFiche = useUi((s) => s.ouvrirFiche);
  const fermer = useUi((s) => s.fermerFiche);
  const ajouter = useAjouter();
  const [sel, setSel] = useState<Selection>(SELECTION_VIDE);
  const [qte, setQte] = useState(1);
  const favori = useSession((s) => s.favoris.includes(p.id));
  const connecte = useSession((s) => s.etat === "connecte");
  const toast = useUi((s) => s.afficherToast);
  const basculerFavoriFiche = async () => {
    if (!connecte) return toast("Connectez-vous pour garder vos favoris");
    const { setFavori } = useSession.getState();
    setFavori(p.id, !favori);
    const res = await basculerFavori(p.id);
    setFavori(p.id, res.ok ? res.favori : favori);
    toast(!res.ok ? "Favori non enregistré, réessayez" : res.favori ? `${p.nom} ajouté aux favoris` : `${p.nom} retiré des favoris`);
  };
  const photo = useRef<HTMLDivElement>(null);

  const cat = carte.categories.find((c) => c.id === p.categorie_id);
  const parId = (id: string) => carte.produits.find((x) => x.id === id);
  const epuise = !p.disponible;
  const alt = epuise && ALTERNATIVES[p.id] ? parId(ALTERNATIVES[p.id]) : undefined;
  const sticker = epuise ? "Épuisé" : p.sticker;
  const { unit } = prixLigne(carte, p, sel);
  const basculer = (cle: "sauces" | "supplements", id: string) =>
    setSel((s) => ({ ...s, [cle]: s[cle].includes(id) ? s[cle].filter((x) => x !== id) : [...s[cle], id] }));

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div
          ref={photo}
          className={cn(
            "cf-croquee relative h-[260px] overflow-hidden border-b-2 border-brun min-[760px]:h-[320px]",
            p.photo ? "bg-jaune" : "bg-creme-fonce",
          )}
        >
          <ImageProduit produit={p} fill sizes="560px" priority className={cn(epuise && "grayscale")} />
        </div>
        <FermerTiroir
          aria-label="Fermer la fiche"
          className="cf-press-sm absolute top-4 right-4 flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun"
        >
          <XIcon size={22} weight="bold" aria-hidden />
        </FermerTiroir>
        <button
          type="button"
          onClick={basculerFavoriFiche}
          aria-pressed={favori}
          aria-label={favori ? "Retirer des favoris" : "Ajouter aux favoris"}
          className={cn(
            "cf-press-sm absolute top-4 left-4 flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc",
            favori ? "text-orange" : "text-brun",
          )}
        >
          <HeartIcon size={24} weight={favori ? "fill" : "bold"} aria-hidden />
        </button>

        <div className="flex flex-col gap-[22px] px-5 pt-6 pb-8">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-label text-16 font-bold text-brun-80">{cat?.nom}</span>
              {sticker && (
                <Sticker tone={TON_STICKER[sticker] ?? "orange"} tilt={-4} size="sm">
                  {sticker}
                </Sticker>
              )}
            </div>
            <h2 className="m-0 font-display text-56 leading-[.9] font-normal">{p.nom}</h2>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <Price amount={p.prix} was={p.prix_barre ?? undefined} size={32} className="text-orange" />
              <span className="text-[15px] text-brun-80">prix de base</span>
            </div>
          </div>
          <p className="m-0 text-17 leading-body">{p.description || "Bouteille fraîche, servie fermée."}</p>

          <dl className="m-0 rounded-control border-2 border-brun bg-blanc text-16 leading-[1.45]">
            <div className="grid grid-cols-[116px_minmax(0,1fr)] items-center">
              <dt className="px-3.5 py-2.5 font-label font-bold">Piment</dt>
              <dd className="m-0 flex items-center gap-2 px-3.5 py-2.5">
                <span className="flex gap-[3px]" aria-hidden>
                  {[0, 1, 2].map((k) => (
                    <PepperIcon
                      key={k}
                      size={22}
                      weight={k < p.piquant ? "fill" : "bold"}
                      className={k < p.piquant ? "text-orange" : "text-brun-80"}
                    />
                  ))}
                </span>
                {PIMENT[Math.min(3, p.piquant)]}
              </dd>
            </div>
            {p.ingredients.length > 0 && (
              <div className="grid grid-cols-[116px_minmax(0,1fr)] border-t-2 border-dotted border-brun">
                <dt className="px-3.5 py-2.5 font-label font-bold">Ingrédients</dt>
                <dd className="m-0 px-3.5 py-2.5">{p.ingredients.join(", ")}</dd>
              </div>
            )}
            <div className="grid grid-cols-[116px_minmax(0,1fr)] border-t-2 border-dotted border-brun">
              <dt className="px-3.5 py-2.5 font-label font-bold">Allergènes</dt>
              <dd className="m-0 px-3.5 py-2.5">
                {p.allergenes.length ? p.allergenes.join(", ") : "Aucun allergène majeur déclaré"}
              </dd>
            </div>
            {p.kcal != null && (
              <div className="grid grid-cols-[116px_minmax(0,1fr)] border-t-2 border-dotted border-brun">
                <dt className="px-3.5 py-2.5 font-label font-bold">Énergie</dt>
                <dd className="m-0 px-3.5 py-2.5">{p.kcal} kcal</dd>
              </div>
            )}
          </dl>

          {p.tailles.length > 0 && (
            <Groupe
              titre="Taille"
              obligatoire
              aide="Choisissez une taille."
              type="radio"
              options={p.tailles.map((t, i) => ({
                cle: t.nom,
                label: t.nom,
                prix: t.prix_sup ? "+" + formatFCFA(t.prix_sup) : "Inclus",
                actif: sel.taille === i,
                choisir: () => setSel((s) => ({ ...s, taille: i })),
              }))}
            />
          )}
          {p.viandes.length > 0 && (
            <Groupe
              titre="Viande"
              obligatoire
              aide="Une viande au choix."
              type="radio"
              options={p.viandes.map((v, i) => ({
                cle: v,
                label: v,
                prix: "Inclus",
                actif: sel.viande === i,
                choisir: () => setSel((s) => ({ ...s, viande: i })),
              }))}
            />
          )}
          {cat?.accepte_sauces && (
            <Groupe
              titre="Sauces"
              obligatoire={false}
              aide={`${carte.restaurant.sauces_offertes} sauce offerte, les suivantes au prix indiqué.`}
              type="checkbox"
              options={carte.sauces
                .filter((s) => s.disponible)
                .map((s) => ({
                  cle: s.id,
                  label: s.nom + (s.piquant >= 3 ? " · très piquant" : s.piquant ? " · relevé" : ""),
                  prix: s.prix ? "+" + formatFCFA(s.prix) : "Gratuite",
                  actif: sel.sauces.includes(s.id),
                  choisir: () => basculer("sauces", s.id),
                }))}
            />
          )}
          {cat?.accepte_supplements && (
            <Groupe
              titre="Suppléments"
              obligatoire={false}
              aide="Ajoutés au prix indiqué."
              type="checkbox"
              options={carte.supplements
                .filter((s) => s.disponible)
                .map((s) => ({
                  cle: s.id,
                  label: s.nom,
                  prix: "+" + formatFCFA(s.prix),
                  actif: sel.supplements.includes(s.id),
                  choisir: () => basculer("supplements", s.id),
                }))}
            />
          )}

          {alt && (
            <button
              type="button"
              onClick={() => ouvrirFiche(alt.id)}
              className="flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-control border-2 border-brun bg-jaune px-3.5 py-2 text-left font-body text-16 text-brun shadow-hard-sm"
            >
              <ArrowBendDownRightIcon size={20} weight="bold" aria-hidden />
              <span>
                Épuisé pour aujourd&apos;hui. Essayez plutôt : <strong className="font-label">{alt.nom}</strong>
              </span>
            </button>
          )}

          <div className="flex flex-col gap-3">
            <span className="font-label text-[22px] font-bold">Ça va bien avec</span>
            {SUGGESTIONS.filter((id) => id !== p.id)
              .map(parId)
              .filter((s): s is Produit => !!s && s.disponible)
              .map((s) => (
                <div
                  key={s.id}
                  className="grid grid-cols-[72px_minmax(0,1fr)_44px] items-center gap-3 rounded-card border-2 border-brun bg-blanc py-2 pr-2.5 pl-2"
                >
                  <span data-sug={s.id} className="relative block h-[60px] w-[72px] overflow-hidden rounded-[10px] border-2 border-brun">
                    <ImageProduit produit={s} fill sizes="72px" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-label text-17 leading-[1.15] font-bold">{s.nom}</span>
                    <Price amount={s.prix} size={18} />
                  </span>
                  <button
                    type="button"
                    aria-label={`Ajouter ${s.nom}`}
                    onClick={(e) => ajouter(s, SELECTION_VIDE, 1, e.currentTarget.parentElement?.querySelector(`[data-sug="${s.id}"]`))}
                    className="cf-press-sm flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-jaune p-0 text-brun"
                  >
                    <PlusIcon size={20} weight="bold" aria-hidden />
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 border-t-2 border-brun bg-blanc px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <QuantityStepper value={qte} min={1} onChange={setQte} itemLabel={p.nom} />
        <div className="min-w-0 flex-1">
          <Button
            size="lg"
            fullWidth
            disabled={epuise}
            icon={epuise ? ProhibitIcon : PlusIcon}
            onClick={() => {
              ajouter(p, sel, qte, photo.current);
              fermer();
            }}
          >
            {epuise ? "Épuisé" : `Ajouter · ${formatFCFA(unit * qte)}`}
          </Button>
        </div>
      </div>
    </>
  );
}

export function FicheProduit() {
  const carte = useCarte();
  const ficheId = useUi((s) => s.ficheId);
  const fermer = useUi((s) => s.fermerFiche);
  const produit = carte.produits.find((p) => p.id === ficheId);
  // Garde la dernière fiche pendant l'animation de fermeture.
  const [dernier, setDernier] = useState<Produit | undefined>(produit);
  if (produit && produit !== dernier) setDernier(produit);
  const affiche = produit ?? dernier;

  return (
    <Tiroir ouvert={!!produit} onFermer={fermer} titre={affiche?.nom ?? "Produit"} largeur={560}>
      {affiche && <Contenu key={affiche.id} produit={affiche} />}
    </Tiroir>
  );
}
