"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowBendDownRightIcon,
  CheckIcon,
  ClockIcon,
  CoinsIcon,
  LeafIcon,
  MagnifyingGlassIcon,
  PepperIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/ui/product-card";
import { ChefAvatar } from "@/components/ui/brand";
import { useCarte } from "@/components/site/carte-provider";
import { useAjouter } from "@/components/site/fiche-produit";
import { ALTERNATIVES, FONDS_PHOTO, ICONE_CATEGORIE, TON_STICKER } from "@/lib/carte/config";
import type { Produit } from "@/lib/carte/types";
import { cn, formatFCFA } from "@/lib/utils";
import { useUi } from "@/stores/panier";

const sansAccents = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// Végétarien : aucun mot de viande ou poisson dans le nom, la description ou les ingrédients (règle de la maquette).
const VIANDE = /steak|poulet|boeuf|thon|bacon|viande|merguez|cordon|pepperoni|choukouya|wings|pilon|tender|bucket|chicken|burger|tacos|poisson/;

type Filtre = "piquant" | "petitPrix" | "dispo" | "vege";

const HAUTEUR = { mobile: 92, desktop: 112 };

/** Recherche reçue par l'URL (/carte?q=bucket), depuis la 404 ou les promotions. */
function RechercheUrl({ onRecherche }: { onRecherche: (q: string) => void }) {
  const q = useSearchParams().get("q");
  useEffect(() => {
    if (q) onRecherche(q.slice(0, 80));
  }, [q, onRecherche]);
  return null;
}

export function CarteClient({ resume }: { resume: string }) {
  const carte = useCarte();
  const ouvrirFiche = useUi((s) => s.ouvrirFiche);
  const ajouter = useAjouter();
  const [q, setQ] = useState("");
  const [filtres, setFiltres] = useState<Record<Filtre, boolean>>({ piquant: false, petitPrix: false, dispo: false, vege: false });
  const [active, setActive] = useState<string | undefined>(carte.categories[0]?.id);
  const barre = useRef<HTMLDivElement>(null);

  const nomCategorie = useMemo(() => new Map(carte.categories.map((c) => [c.id, c.nom])), [carte.categories]);
  const index = useMemo(
    () =>
      new Map(
        carte.produits.map((p) => [
          p.id,
          {
            texte: sansAccents(
              [p.nom, p.description, p.ingredients.join(" "), nomCategorie.get(p.categorie_id), p.piquant >= 2 ? "piment piquant epice" : ""].join(" "),
            ),
            vege: !VIANDE.test(sansAccents([p.nom, p.description, p.ingredients.join(" "), p.allergenes.join(" ")].join(" "))),
          },
        ]),
      ),
    [carte.produits, nomCategorie],
  );

  const recherche = sansAccents(q.trim());
  const visibles = carte.produits.filter((p) => {
    const i = index.get(p.id)!;
    return (
      p.actif &&
      (!recherche || i.texte.includes(recherche)) &&
      (!filtres.piquant || p.piquant >= 2) &&
      (!filtres.petitPrix || p.prix < 3000) &&
      (!filtres.dispo || p.disponible) &&
      (!filtres.vege || i.vege)
    );
  });
  const groupes = carte.categories
    .map((c) => ({ ...c, produits: visibles.filter((p) => p.categorie_id === c.id) }))
    .filter((g) => g.produits.length);

  const hauteurEntete = () => (window.innerWidth < 760 ? HAUTEUR.mobile : HAUTEUR.desktop);
  const reduit = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Catégorie active selon le défilement.
  const suivre = useCallback(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-group]"));
    if (!sections.length) return;
    const limite = hauteurEntete() + 80;
    let cur = sections[0].dataset.group;
    for (const s of sections) if (s.getBoundingClientRect().top <= limite) cur = s.dataset.group;
    setActive(cur);
  }, []);
  useEffect(() => {
    window.addEventListener("scroll", suivre, { passive: true });
    return () => window.removeEventListener("scroll", suivre);
  }, [suivre]);

  // La puce active reste visible dans la barre des catégories.
  useEffect(() => {
    const puce = barre.current?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (puce && barre.current) barre.current.scrollTo({ left: puce.offsetLeft - 16, behavior: reduit() ? "auto" : "smooth" });
  }, [active]);

  const allerA = (id: string) => {
    setActive(id);
    const el = document.querySelector<HTMLElement>(`[data-group="${id}"]`);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - hauteurEntete() - 60, behavior: reduit() ? "auto" : "smooth" });
  };

  const FILTRES: [Filtre, string, Icon][] = [
    ["piquant", "Piquant", PepperIcon],
    ["petitPrix", `Moins de ${formatFCFA(3000)}`, CoinsIcon],
    ["dispo", "Disponible maintenant", ClockIcon],
    ["vege", "Végétarien", LeafIcon],
  ];
  const toutAfficher = (texte = "") => {
    setQ(texte);
    setFiltres({ piquant: false, petitPrix: false, dispo: false, vege: false });
  };

  const carteProduit = (p: Produit, i: number) => {
    const epuise = !p.disponible;
    const alt = epuise && ALTERNATIVES[p.id] ? carte.produits.find((x) => x.id === ALTERNATIVES[p.id]) : undefined;
    const sticker = epuise ? "Épuisé" : (p.sticker ?? undefined);
    const fond = p.photo ? FONDS_PHOTO[i % 3] : "creme";
    return (
      <div key={p.id} data-pid={p.id} className="flex min-w-0 flex-col gap-2">
        <ProductCard
          name={p.nom}
          description={p.description ?? undefined}
          price={p.prix}
          was={p.prix_barre ?? undefined}
          image={p.image ?? undefined}
          sticker={sticker}
          stickerTone={sticker ? (TON_STICKER[sticker] ?? "orange") : undefined}
          soldOut={epuise}
          photoBg={fond}
          onClick={() => ouvrirFiche(p.id)}
          onAdd={() => ajouter(p, undefined, 1, document.querySelector(`[data-pid="${p.id}"] img`))}
        />
        {alt && (
          <button
            type="button"
            onClick={() => ouvrirFiche(alt.id)}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border-2 border-dashed border-brun bg-creme-fonce px-3 py-1.5 text-left font-body text-16 text-brun"
          >
            <ArrowBendDownRightIcon size={18} weight="bold" aria-hidden />
            <span>
              Essayez plutôt :{" "}
              <strong className="font-label underline decoration-jaune decoration-[3px]">{alt.nom}</strong>
            </span>
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <Suspense fallback={null}>
        <RechercheUrl onRecherche={setQ} />
      </Suspense>
      <section className="mx-auto box-border flex max-w-site flex-wrap items-end justify-between gap-x-8 gap-y-5 px-4 pt-7 pb-5 min-[760px]:px-8 min-[760px]:pt-12 min-[760px]:pb-7">
        <div className="flex flex-col gap-2">
          <span className="font-label text-16 font-bold text-brun-80">{resume}</span>
          <h1 className="m-0 font-display text-[clamp(72px,9vw,133px)] leading-[.88] font-normal">La carte.</h1>
        </div>
        <label className="box-border flex h-14 max-w-[520px] flex-[1_1_300px] items-center gap-2.5 rounded-control border-2 border-brun bg-blanc pr-1.5 pl-4 text-brun shadow-hard">
          <MagnifyingGlassIcon size={22} weight="bold" aria-hidden />
          <input
            type="search"
            aria-label="Rechercher un plat"
            placeholder="Burger, poulet, piment…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-full min-w-0 flex-1 border-0 bg-transparent font-body text-17 text-brun outline-0 [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Effacer la recherche"
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent text-brun"
            >
              <XIcon size={20} weight="bold" aria-hidden />
            </button>
          )}
        </label>
      </section>

      <div className="sticky top-[92px] z-20 border-y-2 border-brun bg-creme min-[760px]:top-[112px]">
        <nav
          ref={barre}
          aria-label="Catégories"
          className="cf-sans-barre mx-auto box-border flex max-w-site gap-1 overflow-x-auto px-4 min-[760px]:px-8"
        >
          {carte.categories.map((c) => {
            const Ic = ICONE_CATEGORIE[c.id];
            const on = active === c.id;
            return (
              <button
                key={c.id}
                type="button"
                data-chip={c.id}
                onClick={() => allerA(c.id)}
                aria-current={on ? "true" : undefined}
                className={cn(
                  "flex min-h-14 shrink-0 cursor-pointer items-center gap-2 border-0 bg-transparent px-3 font-label text-18 font-bold whitespace-nowrap underline decoration-4 underline-offset-[9px]",
                  on ? "text-brun decoration-jaune" : "text-brun-80 decoration-transparent",
                )}
              >
                {Ic && <Ic size={22} weight="bold" aria-hidden />}
                {c.nom}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mx-auto box-border flex max-w-site flex-wrap items-center gap-2.5 px-4 pt-4 min-[760px]:px-8">
        {FILTRES.map(([cle, label, Ic]) => {
          const on = filtres[cle];
          const Glyph = on ? CheckIcon : Ic;
          return (
            <button
              key={cle}
              type="button"
              aria-pressed={on}
              onClick={() => setFiltres((f) => ({ ...f, [cle]: !f[cle] }))}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2 rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold whitespace-nowrap text-brun",
                on ? "bg-jaune" : "bg-blanc shadow-hard-sm",
              )}
            >
              <Glyph size={18} weight="bold" aria-hidden />
              {label}
            </button>
          );
        })}
        <span className="flex-1" />
        <span role="status" aria-live="polite" className="min-w-[140px] text-right font-label text-18 font-bold">
          {visibles.length} résultat{visibles.length > 1 ? "s" : ""}
        </span>
      </div>

      <div className="mx-auto box-border min-h-[70vh] max-w-site px-4 pb-24 min-[760px]:px-8">
        {visibles.length === 0 && (
          <div className="flex flex-col items-center gap-5 py-[72px] text-center">
            <div className="relative size-40">
              <div className="size-40 overflow-hidden rounded-full border-4 border-brun bg-jaune shadow-hard">
                <ChefAvatar size={152} />
              </div>
              <div className="absolute -right-3.5 -bottom-1.5 flex size-16 -rotate-12 items-center justify-center rounded-full border-2 border-brun bg-blanc shadow-hard-sm">
                <MagnifyingGlassIcon size={32} weight="bold" aria-hidden />
              </div>
            </div>
            <h2 className="m-0 font-display text-56 leading-[.9] font-normal">Rien ne correspond.</h2>
            <p className="m-0 text-18 leading-normal">Essayez « poulet » ou « tacos ».</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="ghost" onClick={() => toutAfficher("poulet")}>
                poulet
              </Button>
              <Button variant="ghost" onClick={() => toutAfficher("tacos")}>
                tacos
              </Button>
              <Button variant="secondary" onClick={() => toutAfficher()}>
                Tout afficher
              </Button>
            </div>
          </div>
        )}
        {groupes.map((g) => (
          <section key={g.id} data-group={g.id} aria-labelledby={`cat-${g.id}`} className="pt-10">
            <div className="mb-6 flex flex-wrap items-baseline gap-x-5 gap-y-2 border-b-2 border-dotted border-brun pb-3">
              <h2 id={`cat-${g.id}`} className="m-0 scroll-mt-[190px] font-display text-[clamp(48px,5vw,75px)] leading-[.9] font-normal">
                {g.nom}
              </h2>
              <span className="flex-[1_1_200px] text-17 text-brun-80">{g.accroche}</span>
              <span className="font-label text-16 font-bold">
                {g.produits.length} produit{g.produits.length > 1 ? "s" : ""}
              </span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,264px),1fr))] gap-x-6 gap-y-7">
              {g.produits.map(carteProduit)}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
