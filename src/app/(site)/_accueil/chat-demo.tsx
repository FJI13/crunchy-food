"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowCounterClockwiseIcon,
  CheckIcon,
  CookingPotIcon,
  LockSimpleIcon,
  PaperPlaneRightIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/display";
import { ChefAvatar } from "@/components/ui/brand";
import { useCarte } from "@/components/site/carte-provider";
import { useAjouter } from "@/components/site/fiche-produit";
import { formatFCFA } from "@/lib/utils";

const QUESTION = `J'ai ${formatFCFA(3000)}, j'ai faim`;
const PUCES = ["Pas trop pimenté", "Pour 4 personnes", `Moins de ${formatFCFA(5000)}`];
const reduit = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * S5 : démonstration scriptée du Chef (pas d'appel IA ici, l'assistant réel arrive au Lot E).
 * Se joue quand la section entre à l'écran ; « Rejouer » la relance.
 */
export function ChatDemo() {
  const carte = useCarte();
  const ajouter = useAjouter();
  const [etape, setEtape] = useState(4);
  const [tape, setTape] = useState(QUESTION);
  const [duo, setDuo] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const minuteries = useRef<ReturnType<typeof setTimeout>[]>([]);

  const frites = carte.produits.find((p) => p.id === "frites-cheddar");
  const gnam = carte.produits.find((p) => p.id === "gnamankoudji");
  const total = (frites?.prix ?? 0) + (gnam?.prix ?? 0);

  const jouer = useCallback(() => {
    minuteries.current.forEach(clearTimeout);
    minuteries.current = [];
    if (reduit()) {
      setEtape(4);
      setTape(QUESTION);
      return;
    }
    setEtape(0);
    setTape("");
    setDuo(false);
    for (let i = 1; i <= QUESTION.length; i++) minuteries.current.push(setTimeout(() => setTape(QUESTION.slice(0, i)), i * 45));
    const fin = QUESTION.length * 45;
    [
      [1, 300],
      [2, 1500],
      [3, 2100],
      [4, 2700],
    ].forEach(([e, t]) => minuteries.current.push(setTimeout(() => setEtape(e), fin + t)));
  }, []);

  useEffect(() => {
    const el = zone.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          jouer();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    const t = minuteries.current;
    return () => {
      io.disconnect();
      t.forEach(clearTimeout);
    };
  }, [jouer]);

  const carteProduit = (p: typeof frites, image: string, position: string, zoom: boolean, fond: string, desc: string) =>
    p && (
      <div key={p.id} data-chatcard="" className="overflow-hidden rounded-card border-2 border-brun bg-blanc shadow-hard-sm">
        <div className={`cf-croquee relative h-[150px] overflow-hidden border-b-2 border-brun ${fond}`}>
          <Image src={image} alt={p.nom} fill sizes="240px" className="object-cover" style={{ objectPosition: position, transform: zoom ? "scale(1.9)" : undefined }} />
        </div>
        <div className="flex flex-col gap-1.5 px-3.5 py-3">
          <span className="font-label text-[20px] leading-[1.1] font-bold">{p.nom}</span>
          <span className="text-14 leading-[1.4] text-brun-80">{desc}</span>
          <Price amount={p.prix} size={24} />
        </div>
      </div>
    );

  return (
    <div ref={zone} className="overflow-hidden rounded-card border-2 border-creme bg-creme text-brun shadow-[8px_8px_0_var(--cf-jaune)]">
      <div className="flex items-center gap-3.5 border-b-2 border-brun px-5 py-4">
        <ChefAvatar size={48} online />
        <div className="flex flex-1 flex-col">
          <span className="font-label text-[20px] font-bold">Le Chef Crunchy</span>
          <span className="text-14 text-brun-80">En ligne · répond en quelques secondes</span>
        </div>
        <button
          type="button"
          onClick={jouer}
          className="flex min-h-11 cursor-pointer items-center gap-1.5 border-0 bg-transparent px-2 font-label text-16 font-bold text-brun"
        >
          <ArrowCounterClockwiseIcon weight="bold" aria-hidden />
          Rejouer
        </button>
      </div>
      <div className="box-border flex flex-col gap-[18px] p-4 min-[760px]:min-h-[620px] min-[760px]:p-6" aria-live="polite">
        <div className="max-w-[70%] self-end rounded-[16px_16px_4px_16px] border-2 border-brun bg-jaune px-4 py-3 font-label text-18 font-bold">
          {tape}
          {etape === 0 && <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-brun align-middle" />}
        </div>
        {etape === 1 && (
          <div className="flex items-end gap-2.5">
            <ChefAvatar size={36} />
            <div className="flex items-center gap-2 rounded-[16px_16px_16px_4px] border-2 border-brun bg-blanc px-4 py-3 text-16">
              <CookingPotIcon size={20} weight="bold" aria-hidden />
              Le Chef réfléchit…
            </div>
          </div>
        )}
        {etape >= 2 && (
          <div className="flex items-end gap-2.5">
            <ChefAvatar size={36} />
            <div className="max-w-[82%] rounded-[16px_16px_16px_4px] border-2 border-brun bg-blanc px-4 py-3 text-16 leading-normal">
              Avec {formatFCFA(3000)}, on mange bien. Je vous mets des frites cheddar bacon bien chargées et un gnamakoudji frais pour faire
              passer. Attention, il pique un peu.
            </div>
          </div>
        )}
        {etape >= 3 && (
          <div className="grid grid-cols-2 gap-3 min-[760px]:ml-[46px] min-[760px]:gap-4">
            {carteProduit(frites, "/photos/tacos-francais-frites.jpg", "20% 45%", true, "bg-creme-fonce", "Sauce cheddar fondue, bacon de bœuf, ciboulette.")}
            {carteProduit(gnam, "/photos/boisson-fond-jaune.jpg", "50% 60%", false, "bg-jaune", "Gingembre frais, citron vert, ananas.")}
          </div>
        )}
        {etape >= 4 && (
          <div className="flex flex-col gap-3 rounded-card border-2 border-dashed border-brun p-4 min-[760px]:ml-[46px]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <span className="font-label text-[20px] font-bold">Total</span>
                <Price amount={total} size={32} />
              </div>
              <Button
                icon={duo ? CheckIcon : PlusIcon}
                onClick={() => {
                  if (duo || !frites || !gnam) return;
                  ajouter(frites, undefined, 1, document.querySelector("[data-chatcard] img"));
                  ajouter(gnam);
                  setDuo(true);
                }}
              >
                {duo ? "Ajoutés au panier" : "Ajouter les deux"}
              </Button>
            </div>
            <span className="text-14 leading-[1.45] text-brun-80">
              Il vous reste {formatFCFA(3000 - total)} : avec une sauce fromagère, vous tombez pile sur {formatFCFA(3000)}, le minimum pour la
              livraison. Frais de livraison selon la commune.
            </span>
          </div>
        )}
        <div className="mt-auto flex flex-wrap gap-2.5">
          {PUCES.map((p) => (
            <span key={p} className="rounded-control border-2 border-brun bg-blanc px-3.5 py-2 font-label text-16 font-bold shadow-hard-sm">
              {p}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2.5" aria-hidden>
          <div className="flex h-12 flex-1 items-center rounded-control border-2 border-brun bg-blanc px-4 text-16 text-brun-80">
            Votre budget, vos goûts, combien vous êtes…
          </div>
          <span className="flex size-12 items-center justify-center rounded-control border-2 border-brun bg-jaune shadow-hard-sm">
            <PaperPlaneRightIcon size={22} weight="bold" />
          </span>
        </div>
        <span className="flex items-center gap-1.5 text-14 text-brun-80">
          <LockSimpleIcon weight="bold" aria-hidden />
          Le Chef ne propose que des plats de la carte. Vous validez chaque ajout.
        </span>
      </div>
    </div>
  );
}
