import type { Metadata } from "next";
import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowRightIcon,
  CalendarBlankIcon,
  CalendarCheckIcon,
  CheckIcon,
  MopedIcon,
  SealPercentIcon,
  StudentIcon,
} from "@phosphor-icons/react/ssr";
import { getCarte } from "@/lib/data/carte";
import type { Carte, Promotion } from "@/lib/carte/types";
import { HAUTEUR_ENTETE } from "@/components/site/constantes";
import { BoutonCopier } from "@/components/site/bouton-copier";
import { Pied } from "@/components/site/pied";
import { Button } from "@/components/ui/button";
import { cn, formatFCFA } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Promotions",
  description: "Codes promo Crunchy Food : -10 % sur la première commande, Bucket du mardi, livraison offerte, Menu Étudiant.",
};

// Maquette design/zip/Pages.dc.html (page « promos »). Les textes de présentation complètent les données de la base.
const ORDRE = ["CRUNCH10", "MARDIPOULET", "LIVRAISONOFFERTE"];
const FONDS = ["bg-blanc text-brun", "bg-brun text-creme", "bg-jaune text-brun", "bg-creme-fonce text-brun"];
const INCLINAISONS = ["min-[760px]:-rotate-[.6deg]", "min-[760px]:rotate-[.5deg]", "min-[760px]:-rotate-[.4deg]", "min-[760px]:rotate-[.6deg]"];

const dateLongue = (d: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d));

type Presentation = { genre: string; icone: Icon; details: string[]; validite: string; lien?: { href: string; libelle: string } };

function presenter(p: Promotion, carte: Carte, communes: number): Presentation {
  const fin = p.fin ? ` Jusqu'au ${dateLongue(p.fin)}.` : "";
  switch (p.type) {
    case "pourcentage":
      return {
        genre: "Bienvenue",
        icone: SealPercentIcon,
        details: ["Réduction calculée sur le sous-total, hors livraison", ...(p.une_fois_par_compte ? ["Valable une seule fois par compte"] : [])],
        validite: (p.une_fois_par_compte ? "première commande uniquement, une fois par compte." : "sur toutes les commandes.") + fin,
      };
    case "prix_fixe": {
      const produit = carte.produits.find((x) => x.id === p.produit_id);
      return {
        genre: p.jours.length === 1 && p.jours[0] === 2 ? "Chaque mardi" : "Prix spécial",
        icone: CalendarCheckIcon,
        details: [
          produit ? `${produit.nom} à ${formatFCFA(p.valeur)} au lieu de ${formatFCFA(produit.prix)}` : `À ${formatFCFA(p.valeur)}`,
          "En livraison comme au retrait au comptoir",
        ],
        validite: "tous les mardis, pendant les horaires d'ouverture." + fin,
        lien: produit ? { href: `/carte?q=${encodeURIComponent(produit.nom)}`, libelle: `Voir le ${produit.nom}` } : undefined,
      };
    }
    case "livraison":
      return {
        genre: "Livraison",
        icone: MopedIcon,
        details: [`Frais de livraison offerts dans les ${communes} communes`, `Sous-total de ${formatFCFA(p.minimum)} minimum`],
        validite: `tous les jours, dans les ${communes} communes livrées.` + fin,
      };
    default:
      return {
        genre: "Étudiants",
        icone: StudentIcon,
        details: ["Du lundi au vendredi, de 14 h à 17 h", "Carte étudiante en cours de validité demandée"],
        validite: "du lundi au vendredi, de 14 h à 17 h." + fin,
      };
  }
}

export default async function Promotions() {
  const carte = await getCarte();
  const communes = carte.zones.filter((z) => z.active).length;
  const rang = (p: Promotion) => (p.code ? (ORDRE.indexOf(p.code) + 1 || ORDRE.length + 1) : ORDRE.length + 2);
  const promos = carte.promotions.filter((p) => p.active).sort((a, b) => rang(a) - rang(b));

  return (
    <main id="contenu" className={`bg-creme text-brun ${HAUTEUR_ENTETE}`}>
      <section className="border-b-2 border-brun bg-jaune">
        <div className="mx-auto box-border flex max-w-site flex-wrap items-end justify-between gap-x-10 gap-y-4 px-4 py-8 min-[760px]:px-8 min-[760px]:pt-[72px] min-[760px]:pb-14">
          <h1 className="m-0 font-display text-[64px] leading-[.86] font-normal min-[760px]:text-[clamp(88px,9vw,133px)]">Les bons plans.</h1>
          <p className="m-0 max-w-[420px] text-17 leading-normal">
            Copiez le code, collez-le dans le panier. La réduction s&apos;applique avant le paiement.
          </p>
        </div>
      </section>

      <section className="mx-auto box-border flex max-w-site flex-col gap-6 px-4 pt-8 pb-16 min-[760px]:gap-10 min-[760px]:px-8 min-[760px]:pt-16 min-[760px]:pb-28">
        {promos.map((p, i) => {
          const x = presenter(p, carte, communes);
          const sombre = i % 4 === 1;
          return (
            <article
              key={p.id}
              aria-labelledby={`promo-${p.id}`}
              className={cn(
                "relative grid rounded-card border-2 border-brun shadow-hard-lg min-[760px]:grid-cols-[minmax(0,1fr)_340px]",
                FONDS[i % 4],
                INCLINAISONS[i % 4],
              )}
            >
              <div className="flex min-w-0 flex-col gap-3 px-[18px] py-5 min-[760px]:px-9 min-[760px]:py-8">
                <span className="flex items-center gap-2 font-label text-16 font-bold">
                  <x.icone size={22} weight="fill" aria-hidden />
                  {x.genre}
                </span>
                <h2 id={`promo-${p.id}`} className="m-0 font-display text-[44px] leading-[.9] font-normal text-balance min-[760px]:text-[64px]">
                  {p.titre}
                </h2>
                {p.condition && <span className="text-17 leading-normal">{p.condition}</span>}
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-16 leading-[1.45]">
                  {x.details.map((d) => (
                    <li key={d} className="flex gap-2">
                      <CheckIcon weight="bold" className="mt-1 shrink-0" aria-hidden />
                      {d}
                    </li>
                  ))}
                </ul>
                <span className="flex gap-2 border-t-2 border-dotted border-current pt-2.5 text-16 leading-[1.45]">
                  <CalendarBlankIcon weight="bold" className="mt-[3px] shrink-0" aria-hidden />
                  <span>
                    <strong className="font-label">Validité :</strong> {x.validite}
                  </span>
                </span>
                {x.lien && (
                  <Link
                    href={x.lien.href}
                    className={cn(
                      "flex min-h-11 items-center gap-2 self-start font-label text-18 font-bold underline decoration-orange decoration-[3px] underline-offset-[5px]",
                      sombre ? "text-creme hover:text-jaune" : "text-brun hover:text-orange",
                    )}
                  >
                    {x.lien.libelle}
                    <ArrowRightIcon weight="bold" aria-hidden />
                  </Link>
                )}
              </div>

              <div className="relative flex flex-col justify-center gap-3 border-t-[3px] border-dashed border-current px-[18px] py-5 min-[760px]:border-t-0 min-[760px]:border-l-[3px] min-[760px]:px-9 min-[760px]:py-8">
                <span aria-hidden className="absolute -top-4 -left-4 size-7 rounded-full border-2 border-brun bg-creme" />
                <span
                  aria-hidden
                  className="absolute -top-4 -right-4 size-7 rounded-full border-2 border-brun bg-creme min-[760px]:top-auto min-[760px]:right-auto min-[760px]:-bottom-4 min-[760px]:-left-4"
                />
                {p.code ? (
                  <>
                    <span className="font-label text-[15px] font-bold">Code</span>
                    <span className="rounded-control border-2 border-dashed border-brun bg-blanc px-2.5 py-3 text-center font-label text-[26px] leading-none font-bold tracking-[.04em] [overflow-wrap:anywhere] text-brun min-[760px]:text-32">
                      {p.code}
                    </span>
                    <BoutonCopier code={p.code} libelle="Copier le code" size="md" variant={sombre ? "primary" : "secondary"} />
                  </>
                ) : (
                  <>
                    <span className="font-label text-18 leading-[1.3] font-bold">
                      Sans code : présentez votre carte étudiante au livreur ou au comptoir.
                    </span>
                    <Button asChild variant={sombre ? "primary" : "secondary"} fullWidth>
                      <Link href={`/carte?q=${encodeURIComponent("menu étudiant")}`}>
                        Voir le Menu Étudiant
                        <ArrowRightIcon size={20} weight="bold" aria-hidden />
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </article>
          );
        })}
        <p className="m-0 text-[15px] leading-normal text-brun-80">
          Un code par commande. Les codes ne s&apos;appliquent pas aux frais de livraison, sauf LIVRAISONOFFERTE. Offres valables à
          Abidjan dans les {communes} communes livrées.
        </p>
      </section>

      <Pied restaurant={carte.restaurant} />
    </main>
  );
}
