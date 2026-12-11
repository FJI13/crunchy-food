"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon as ArrowRight, CheckIcon, MopedIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useCarte, useTotaux } from "@/components/site/carte-provider";
import { useAjouter } from "@/components/site/fiche-produit";
import { cn, formatFCFA } from "@/lib/utils";
import { useUi } from "@/stores/panier";

/** « Ajouter » d'une signature : ajoute au panier (vol + toast), puis « Ajouté » avec une coche. */
export function BoutonAjouter({
  produitId,
  source,
  fullWidth,
  ombreCreme,
}: {
  produitId: string;
  /** Sélecteur de l'image qui vole vers le panier. */
  source?: string;
  fullWidth?: boolean;
  ombreCreme?: boolean;
}) {
  const carte = useCarte();
  const ajouter = useAjouter();
  const [ajoute, setAjoute] = useState(false);
  const p = carte.produits.find((x) => x.id === produitId);
  if (!p) return null;
  return (
    <Button
      size="lg"
      icon={ajoute ? CheckIcon : PlusIcon}
      fullWidth={fullWidth}
      disabled={!p.disponible}
      className={cn(ombreCreme && "shadow-[4px_4px_0_var(--cf-creme)]")}
      onClick={() => {
        ajouter(p, undefined, 1, source ? document.querySelector(source) : null);
        setAjoute(true);
      }}
    >
      {!p.disponible ? "Épuisé" : ajoute ? "Ajouté" : "Ajouter"}
    </Button>
  );
}

/** Points du carrousel de la carte (mobile) : suit le défilement horizontal. */
export function CarrouselCarte({ children, total }: { children: React.ReactNode; total: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(0);
  const suivre = () => {
    const el = ref.current;
    const carte = el?.querySelector<HTMLElement>("[data-carcard]");
    if (!el || !carte) return;
    setActif(Math.max(0, Math.min(total - 1, Math.round(el.scrollLeft / (carte.offsetWidth + 12)))));
  };
  return (
    <>
      <div
        ref={ref}
        onScroll={suivre}
        className="cf-sans-barre mt-5 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-2 pb-5"
      >
        {children}
      </div>
      <div aria-hidden className="flex items-center justify-center gap-2">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-2.5 rounded-control border-2 border-brun transition-[width] duration-200",
              i === actif ? "w-7 bg-orange" : "w-2.5 bg-blanc",
            )}
          />
        ))}
      </div>
    </>
  );
}

/** Bande d'avis qu'on fait glisser à la souris (et au doigt nativement). */
export function BandeAvis({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let bas = false;
    let x0 = 0;
    let s0 = 0;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      bas = true;
      x0 = e.clientX;
      s0 = el.scrollLeft;
      el.style.cursor = "grabbing";
      e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      if (bas) el.scrollLeft = s0 - (e.clientX - x0);
    };
    const up = () => {
      if (!bas) return;
      bas = false;
      el.style.cursor = "grab";
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);
  return (
    <div ref={ref} data-reveal="" className={cn("cf-sans-barre cursor-grab overflow-x-auto select-none", className)} tabIndex={0} aria-label="Avis clients, faites défiler">
      {children}
    </div>
  );
}

/** Mobile : barre « n articles · total » fixée en bas dès qu'il y a quelque chose au panier. */
export function BarrePanierMobile() {
  const { nombre, total } = useTotaux();
  const ouvrir = useUi((s) => s.ouvrirPanier);
  if (!nombre) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-70 flex items-center gap-3 rounded-card border-2 border-brun bg-brun py-2 pr-2 pl-4 text-creme shadow-hard-jaune min-[760px]:hidden">
      <span className="min-w-0 flex-1 font-label text-17 leading-[1.2] font-bold">
        {nombre} article{nombre > 1 ? "s" : ""} · {formatFCFA(total)}
      </span>
      <Button onClick={ouvrir}>Voir le panier</Button>
    </div>
  );
}

/** Lien vers une catégorie de la carte. */
export function BoutonCategorie({
  categorie,
  variante,
  libelle,
  fullWidth,
  size = "lg",
}: {
  categorie: string;
  variante: "primary" | "secondary";
  libelle: string;
  fullWidth?: boolean;
  size?: "md" | "lg";
}) {
  const router = useRouter();
  return (
    <Button variant={variante} size={size} fullWidth={fullWidth} iconRight={ArrowRight} onClick={() => router.push(`/carte#cat-${categorie}`)}>
      {libelle}
    </Button>
  );
}


/** Ouvre le panier (boutons « Commander »). */
export function BoutonCommander({
  children,
  className,
  moto,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "icon" | "iconRight" | "onClick"> & { moto?: boolean }) {
  const ouvrir = useUi((s) => s.ouvrirPanier);
  const { nombre } = useTotaux();
  const router = useRouter();
  return (
    <Button {...props} icon={moto ? MopedIcon : undefined} className={className} onClick={() => (nombre ? ouvrir() : router.push("/carte"))}>
      {children}
    </Button>
  );
}
