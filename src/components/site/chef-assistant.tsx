"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CheckSquareIcon,
  LockSimpleIcon,
  PaperPlaneRightIcon,
  PlusIcon,
  ShoppingBagIcon,
  ShuffleIcon,
  SquareIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ChefAvatar } from "@/components/ui/brand";
import { Sticker } from "@/components/ui/display";
import { rebondPanier } from "@/lib/anim";
import { TON_STICKER } from "@/lib/carte/config";
import { statutHoraires } from "@/lib/carte/horaires";
import { SELECTION_VIDE } from "@/lib/carte/types";
import { CHIPS_ACCUEIL, type ReponseChef } from "@/lib/chef/types";
import { useMaintenant } from "@/lib/use-maintenant";
import { cn, formatFCFA } from "@/lib/utils";
import { usePanier, useUi } from "@/stores/panier";
import { useCarte, useTotaux } from "./carte-provider";
import { ImageProduit } from "./image-produit";
import { FermerTiroir, Tiroir } from "./tiroir";

// Maquette design/zip/ChefAssistant.dc.html : bulle fixe sur toutes les pages, panneau de discussion.

type Message = {
  id: number;
  role: "user" | "chef";
  texte: string;
  proposition?: ReponseChef["proposition"];
  chips?: string[];
  panier?: boolean;
  /** Étape de validation : cases cochées, puis ajouté. */
  validation?: { coches: boolean[]; ajoute: boolean };
};

let compteur = 0;
const nouvelId = () => ++compteur;

function Proposition({ m, onValider, onAutre, onCocher, onAjouter }: {
  m: Message;
  onValider: () => void;
  onAutre: () => void;
  onCocher: (k: number) => void;
  onAjouter: () => void;
}) {
  const carte = useCarte();
  const p = m.proposition!;
  const produits = p.items.map((it) => ({ it, prod: carte.produits.find((x) => x.id === it.id) })).filter((x) => x.prod);
  const lignes = produits.some(({ it }) => it.quantite > 1) || produits.length > 4;
  const total = produits.reduce((s, { it, prod }) => s + prod!.prix * it.quantite, 0);
  const v = m.validation;
  const totalCoche = v ? produits.reduce((s, { it, prod }, k) => s + (v.coches[k] ? prod!.prix * it.quantite : 0), 0) : 0;
  const libelle =
    p.mode === "au_choix" ? "Choisir et ajouter" : produits.length === 1 ? `Ajouter · ${formatFCFA(total)}` : produits.length === 2 ? `Ajouter les deux · ${formatFCFA(total)}` : `Tout ajouter · ${formatFCFA(total)}`;

  return (
    <>
      {lignes ? (
        <div className="rounded-card border-2 border-brun bg-blanc px-3.5 pt-1.5 pb-2.5 text-16">
          {produits.map(({ it, prod }) => (
            <div key={it.id} className="flex justify-between gap-2.5 border-b-2 border-dotted border-brun py-2">
              <span>
                {it.quantite} × {prod!.nom}
              </span>
              <span className="font-label font-bold whitespace-nowrap">{formatFCFA(prod!.prix * it.quantite)}</span>
            </div>
          ))}
          <div className="flex justify-between gap-2.5 pt-2.5 font-label text-[20px] font-bold">
            <span>Total</span>
            <span>{formatFCFA(total)}</span>
          </div>
          {p.budget != null && p.budget >= total && (
            <div className="flex justify-between gap-2.5 pt-1 font-label font-bold text-succes">
              <span>Reste du budget</span>
              <span>{formatFCFA(p.budget - total)}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {produits.map(({ it, prod }) => (
            <div key={it.id} className="relative flex flex-col rounded-card border-2 border-brun bg-blanc shadow-hard-sm">
              <div className="cf-croquee relative h-24 overflow-hidden rounded-t-[14px] border-b-2 border-brun bg-jaune">
                {/* Sans photo du produit : celle de sa catégorie. */}
                <ImageProduit
                  produit={{
                    nom: prod!.nom,
                    image: prod!.image ?? (() => {
                      const photo = carte.categories.find((c) => c.id === prod!.categorie_id)?.photo;
                      return photo ? `/photos/${photo}` : null;
                    })(),
                  }}
                  fill
                  sizes="190px"
                />
              </div>
              {prod!.sticker && (
                <div className="absolute top-2 -left-1.5">
                  <Sticker tone={TON_STICKER[prod!.sticker] ?? "orange"} tilt={-5} size="sm">
                    {prod!.sticker}
                  </Sticker>
                </div>
              )}
              <div className="flex flex-col gap-1 px-2.5 pt-2 pb-2.5">
                <span className="font-label text-16 leading-[1.15] font-bold">
                  {it.quantite > 1 ? `${it.quantite} × ` : ""}
                  {prod!.nom}
                </span>
                <span className="font-label text-18 font-bold">{formatFCFA(prod!.prix)}</span>
                <span className="flex items-center gap-1 text-14 text-succes">
                  <CheckCircleIcon weight="fill" aria-hidden />
                  Disponible
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {!v ? (
        <div className="flex flex-wrap gap-2">
          <Button icon={PlusIcon} onClick={onValider}>
            {libelle}
          </Button>
          <Button variant="ghost" icon={ShuffleIcon} onClick={onAutre}>
            Autre idée
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-card border-2 border-brun bg-blanc p-3.5 shadow-hard">
          <span className="font-label text-18 font-bold">Vérifiez avant d&apos;ajouter</span>
          {produits.map(({ it, prod }, k) => (
            <button
              key={it.id}
              type="button"
              role="checkbox"
              aria-checked={v.coches[k]}
              disabled={v.ajoute}
              onClick={() => onCocher(k)}
              className={cn(
                "box-border grid min-h-12 w-full cursor-pointer grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-control border-2 border-brun px-2.5 py-1.5 text-left font-body text-16 text-brun disabled:cursor-default",
                v.coches[k] ? "bg-jaune" : "bg-blanc",
              )}
            >
              {v.coches[k] ? <CheckSquareIcon size={22} weight="fill" aria-hidden /> : <SquareIcon size={22} weight="bold" aria-hidden />}
              <span>
                {it.quantite > 1 ? `${it.quantite} × ` : ""}
                {prod!.nom}
              </span>
              <span className="font-label font-bold whitespace-nowrap">{formatFCFA(prod!.prix * it.quantite)}</span>
            </button>
          ))}
          <Button size="lg" fullWidth icon={ShoppingBagIcon} disabled={v.ajoute || totalCoche === 0} onClick={onAjouter}>
            {v.ajoute ? "Ajouté au panier" : `Ajouter au panier · ${formatFCFA(totalCoche)}`}
          </Button>
          <span className="text-14 text-brun-80">Rien n&apos;est commandé ni payé tant que vous n&apos;avez pas validé votre panier.</span>
        </div>
      )}
    </>
  );
}

export function ChefAssistant() {
  const carte = useCarte();
  const chemin = usePathname();
  const ouvert = useUi((s) => s.chefOuvert);
  const ouvrirChef = useUi((s) => s.ouvrirChef);
  const fermerChef = useUi((s) => s.fermerChef);
  const ouvrirPanier = useUi((s) => s.ouvrirPanier);
  const ajouterPanier = usePanier((s) => s.ajouter);
  const { nombre } = useTotaux();
  const maintenant = useMaintenant();
  const [messages, setMessages] = useState<Message[]>([]);
  const [brouillon, setBrouillon] = useState("");
  const [reflechit, setReflechit] = useState(false);
  const [survol, setSurvol] = useState(false);
  const fil = useRef<HTMLDivElement>(null);

  const accueil = (): Message => {
    const statut = statutHoraires(carte.horaires, carte.restaurant.fermeture_temporaire, maintenant ?? new Date());
    const soir = (maintenant ?? new Date()).getUTCHours() >= 18;
    return {
      id: nouvelId(),
      role: "chef",
      texte:
        `${soir ? "Bonsoir" : "Bonjour"} ! Dites-moi votre budget, votre faim et vos goûts, je vous trouve ce qu'il faut sur la carte.` +
        (statut.ouvert ? "" : `\n\nPetite précision : nous sommes fermés en ce moment (${statut.libelle.replace("Fermé · ", "")}). Je peux préparer votre panier, la commande sera programmée.`),
      chips: CHIPS_ACCUEIL,
    };
  };

  // Défile jusqu'au dernier message.
  useEffect(() => {
    const el = fil.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, reflechit]);

  const ouvrir = () => {
    if (!messages.length) setMessages([accueil()]);
    ouvrirChef();
  };
  const maj = (id: number, f: (m: Message) => Message) => setMessages((ms) => ms.map((m) => (m.id === id ? f(m) : m)));

  const envoyer = async (texte: string) => {
    texte = texte.trim().slice(0, 600);
    if (!texte || reflechit) return;
    const moi: Message = { id: nouvelId(), role: "user", texte };
    const conversation = [...messages, moi];
    setMessages(conversation);
    setBrouillon("");
    setReflechit(true);
    try {
      const r = await fetch("/api/chef", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: conversation
            .filter((m) => m.texte)
            .slice(-12)
            .map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.texte.slice(0, 600) })),
        }),
      });
      const j = (await r.json()) as ReponseChef;
      setMessages((ms) => [...ms, { id: nouvelId(), role: "chef", texte: j.texte || "Je n'ai pas compris, pouvez-vous reformuler ?", proposition: j.proposition, chips: j.chips, panier: j.panier }]);
    } catch {
      setMessages((ms) => [...ms, { id: nouvelId(), role: "chef", texte: "Je n'arrive pas à joindre la cuisine. Vérifiez votre connexion et réessayez." }]);
    } finally {
      setReflechit(false);
    }
  };

  const valider = (m: Message) => {
    const p = m.proposition!;
    maj(m.id, (x) => ({ ...x, validation: { coches: p.items.map(() => p.mode === "ensemble"), ajoute: false } }));
  };
  const ajouter = (m: Message) => {
    const v = m.validation;
    const p = m.proposition;
    if (!v || !p) return;
    let n = 0;
    let total = 0;
    p.items.forEach((it, k) => {
      const prod = carte.produits.find((x) => x.id === it.id);
      if (!v.coches[k] || !prod || !prod.disponible) return;
      ajouterPanier(prod.id, SELECTION_VIDE, it.quantite);
      n += it.quantite;
      total += prod.prix * it.quantite;
    });
    if (!n) return;
    rebondPanier();
    maj(m.id, (x) => ({ ...x, validation: { ...v, ajoute: true } }));
    setMessages((ms) => [
      ...ms,
      {
        id: nouvelId(),
        role: "chef",
        texte: `C'est dans votre panier : ${n} article${n > 1 ? "s" : ""}, ${formatFCFA(total)}. Vérifiez et validez la commande depuis le panier, je ne la passe pas à votre place.`,
        panier: true,
      },
    ]);
  };

  const basBulle = chemin === "/" && nombre > 0 ? "max-[759px]:bottom-[92px]" : "";

  return (
    <>
      {!ouvert && (
        <div className={cn("fixed right-5 bottom-5 z-75 flex items-center gap-2.5", basBulle)}>
          {survol && (
            <div aria-hidden className="pointer-events-none max-[759px]:hidden">
              <Sticker tone="jaune" tilt={-6}>
                Une idée ?
              </Sticker>
            </div>
          )}
          <button
            type="button"
            onClick={ouvrir}
            onMouseEnter={() => setSurvol(true)}
            onMouseLeave={() => setSurvol(false)}
            onFocus={() => setSurvol(true)}
            onBlur={() => setSurvol(false)}
            aria-label="Discuter avec le Chef Crunchy"
            className="cf-press relative size-16 cursor-pointer rounded-full border-[3px] border-brun bg-jaune p-0"
          >
            <span className="absolute inset-0 overflow-hidden rounded-full">
              <ChefAvatar size={58} />
            </span>
            <span aria-hidden className="absolute -right-0.5 bottom-0.5 size-4 rounded-full border-[3px] border-creme bg-succes" />
          </button>
        </div>
      )}

      <Tiroir ouvert={ouvert} onFermer={fermerChef} titre="Le Chef Crunchy" largeur={420}>
        <div className="flex shrink-0 items-center gap-3 border-b-2 border-brun bg-blanc py-3 pr-3 pl-4">
          <ChefAvatar size={48} online />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="font-label text-[20px] font-bold">Le Chef Crunchy</span>
            <span className="text-14 text-brun-80">Répond en quelques secondes</span>
          </div>
          <button
            type="button"
            onClick={() => setMessages([accueil()])}
            aria-label="Nouvelle conversation"
            title="Nouvelle conversation"
            className="flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun"
          >
            <ArrowCounterClockwiseIcon size={20} weight="bold" aria-hidden />
          </button>
          <FermerTiroir aria-label="Fermer" className="cf-press-sm flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun">
            <XIcon size={20} weight="bold" aria-hidden />
          </FermerTiroir>
        </div>

        <div ref={fil} data-chef-scroll="" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-x-hidden overflow-y-auto overscroll-contain p-4">
          {messages.map((m) => {
            const chef = m.role === "chef";
            return (
              <div key={m.id} className={cn("flex items-end gap-2 motion-safe:animate-[cf-fondu-in_160ms_ease-out]", chef ? "justify-start" : "justify-end")}>
                {chef && (
                  <span className="shrink-0">
                    <ChefAvatar size={32} />
                  </span>
                )}
                <div className={cn("flex min-w-0 flex-col gap-2.5", chef ? "flex-1" : "max-w-[82%]")}>
                  {m.texte && (
                    <div
                      className={cn(
                        "border-2 border-brun px-3.5 py-2.5 text-16 leading-normal text-pretty whitespace-pre-line",
                        chef ? "self-start rounded-[16px_16px_16px_4px] bg-blanc" : "self-end rounded-[16px_16px_4px_16px] bg-jaune",
                      )}
                    >
                      {m.texte}
                    </div>
                  )}
                  {m.proposition && (
                    <Proposition
                      m={m}
                      onValider={() => valider(m)}
                      onAutre={() => envoyer("Autre idée, s'il vous plaît")}
                      onCocher={(k) =>
                        maj(m.id, (x) => (x.validation ? { ...x, validation: { ...x.validation, coches: x.validation.coches.map((c, i) => (i === k ? !c : c)) } } : x))
                      }
                      onAjouter={() => ajouter(m)}
                    />
                  )}
                  {m.panier && (
                    <div>
                      <Button variant="secondary" iconRight={ArrowRightIcon} onClick={ouvrirPanier}>
                        Voir le panier
                      </Button>
                    </div>
                  )}
                  {m.chips && (
                    <div className="flex flex-wrap gap-2">
                      {m.chips.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => envoyer(c)}
                          className="cf-press-sm min-h-11 cursor-pointer rounded-control border-2 border-brun bg-blanc px-3 font-label text-[15px] font-bold text-brun"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {reflechit && (
            <div className="flex items-end gap-2">
              <ChefAvatar size={32} />
              <div role="status" className="flex items-center gap-2 rounded-[16px_16px_16px_4px] border-2 border-brun bg-blanc px-3.5 py-2.5 text-16">
                <span aria-hidden className="flex gap-1">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="size-2 rounded-full bg-brun motion-safe:animate-pulse" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </span>
                Le Chef réfléchit…
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            envoyer(brouillon);
          }}
          className="flex shrink-0 flex-col gap-2 border-t-2 border-brun bg-blanc px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))]"
        >
          <div className="flex gap-2">
            <input
              aria-label="Votre message au Chef"
              placeholder="Votre budget, vos goûts, combien vous êtes…"
              value={brouillon}
              maxLength={600}
              onChange={(e) => setBrouillon(e.target.value)}
              className="box-border min-h-12 min-w-0 flex-1 rounded-control border-2 border-brun bg-blanc px-3.5 font-body text-16 text-brun"
            />
            <button
              type="submit"
              aria-label="Envoyer"
              disabled={reflechit || !brouillon.trim()}
              className="cf-press-sm flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-jaune text-brun disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PaperPlaneRightIcon size={22} weight="bold" aria-hidden />
            </button>
          </div>
          <span className="flex items-center gap-1.5 text-14 text-brun-80">
            <LockSimpleIcon weight="bold" aria-hidden />
            Le Chef ne propose que des plats de la carte. Vous validez chaque ajout.
          </span>
        </form>
      </Tiroir>
    </>
  );
}
