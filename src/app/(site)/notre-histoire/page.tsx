import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ClockIcon, CookingPotIcon, KnifeIcon, MopedIcon } from "@phosphor-icons/react/ssr";
import { getCarte } from "@/lib/data/carte";
import { HAUTEUR_ENTETE } from "@/components/site/constantes";
import { Apparition } from "@/components/site/apparition";
import { Pied } from "@/components/site/pied";
import { Button } from "@/components/ui/button";
import { Coulure } from "@/components/ui/brand";
import { Sticker } from "@/components/ui/display";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Notre histoire",
  description:
    "Un comptoir sur le Boulevard Latrille à Cocody Deux-Plateaux. Poulet mariné 12 heures, frites coupées chaque matin, burgers assemblés à la commande.",
};

// Maquette design/zip/Pages.dc.html (page « histoire »).
const titre = "m-0 font-display font-normal text-[64px] leading-[.86] min-[760px]:text-[clamp(88px,9vw,133px)]";
const h2 = "m-0 font-display font-normal text-[52px] leading-[.9] min-[760px]:text-75";
const grandNum = "font-display text-[56px] leading-[.8] min-[760px]:text-100";
const chapo = "m-0 text-17 leading-normal text-pretty min-[760px]:text-[20px]";
const corps = "m-0 text-17 leading-[1.55]";
const grille = "mx-auto box-border grid max-w-site gap-6 min-[760px]:gap-14";

const POINTS = [
  { Icone: CookingPotIcon, texte: "Préparé sur place" },
  { Icone: KnifeIcon, texte: "Frites coupées chaque matin" },
  { Icone: ClockIcon, texte: "Poulet mariné 12 heures" },
];

function Photo({ src, alt, className, sizes = "(min-width: 760px) 50vw, 100vw" }: { src: string; alt: string; className: string; sizes?: string }) {
  return (
    <div data-apparition="" className={cn("relative overflow-hidden rounded-card border-2", className)}>
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
    </div>
  );
}

export default async function NotreHistoire() {
  const carte = await getCarte();
  const r = carte.restaurant;
  const communes = carte.zones.filter((z) => z.active).length;
  const chiffres = [
    { valeur: `${r.temps_preparation_minutes} min`, libelle: "en cuisine, de la commande au sac" },
    { valeur: String(communes), libelle: "communes livrées à Abidjan" },
    { valeur: "4,8/5", libelle: "note moyenne de 1 240 avis" },
    { valeur: "7 j/7", libelle: "ouvert, jusqu'à 1 h le week-end" },
  ];

  return (
    <main id="contenu" className={`overflow-x-clip bg-creme text-brun ${HAUTEUR_ENTETE}`}>
      <section className={cn(grille, "items-end px-4 pt-8 min-[760px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] min-[760px]:px-8 min-[760px]:pt-[72px]")}>
        <div className="flex flex-col gap-5">
          <span className="font-label text-18 font-bold">Notre histoire · Cocody Deux-Plateaux</span>
          <h1 className={titre}>Tout est fait ici.</h1>
          <p className={cn(chapo, "max-w-[520px]")}>
            Un comptoir sur le Boulevard Latrille, une cuisine ouverte, et une règle : rien n&apos;arrive tout prêt. Le poulet, les
            frites, les sauces se préparent sur place, chaque jour.
          </p>
        </div>
        <Photo
          src="/photos/restaurant-salle-chaude.jpg"
          alt="La salle du restaurant, lumière chaude"
          className="cf-croquee h-[260px] rotate-2 border-brun shadow-hard-lg min-[760px]:h-[460px]"
        />
      </section>

      <section className="cf-croquee-haut mt-12 border-t-2 border-brun bg-creme-fonce min-[760px]:mt-24">
        <div className={cn(grille, "items-center px-4 py-12 min-[760px]:grid-cols-2 min-[760px]:px-8 min-[760px]:py-24")}>
          <div className="relative">
            <Photo
              src="/photos/restaurant-comptoir-orange.jpg"
              alt="Le comptoir orange du restaurant"
              className="h-[240px] -rotate-2 border-brun shadow-hard min-[760px]:h-[420px]"
            />
            <div className="absolute -top-[18px] right-2 min-[760px]:-right-3">
              <Sticker tone="orange" tilt={6}>
                Boulevard Latrille
              </Sticker>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <span className={cn(grandNum, "text-orange")}>01</span>
            <h2 className={h2}>Un comptoir à Deux-Plateaux.</h2>
            <p className={cn(corps, "max-w-[480px]")}>
              C&apos;est d&apos;ici que partent toutes les commandes, vers les {communes} communes que nous livrons. On peut aussi
              passer au comptoir : votre commande est prête en {r.temps_preparation_minutes} minutes.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y-2 border-brun bg-jaune">
        <div className={cn(grille, "items-center px-4 py-12 min-[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] min-[760px]:px-8 min-[760px]:py-24")}>
          <div className="flex flex-col gap-3">
            <span className={grandNum}>02</span>
            <h2 className={titre}>Mariné 12 heures.</h2>
            <p className={cn(chapo, "max-w-[460px]")}>
              Le poulet passe la nuit dans sa marinade, puis il est pané deux fois juste avant la cuisson. C&apos;est ce qui le garde
              croustillant jusqu&apos;à votre porte.
            </p>
          </div>
          <Photo
            src="/photos/chef-chalumeau-crunch.jpg"
            alt="Un cuisinier finit un plat au chalumeau"
            className="h-[260px] rotate-[1.5deg] border-brun shadow-[8px_8px_0_var(--cf-brun)] min-[760px]:h-[520px]"
          />
        </div>
      </section>

      <section className="bg-brun text-creme">
        <div className="mx-auto box-border flex max-w-site flex-col gap-6 px-4 py-12 min-[760px]:gap-14 min-[760px]:px-8 min-[760px]:py-24">
          <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
            <span className={cn(grandNum, "text-jaune")}>03</span>
            <h2 className={cn(h2, "flex-[1_1_320px]")}>Coupées chaque matin.</h2>
          </div>
          <div className="grid items-start gap-6 min-[760px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[760px]:gap-14">
            <Photo
              src="/photos/chef-assemblage.jpg"
              alt="Le chef assemble un burger"
              className="h-[240px] border-creme shadow-[4px_4px_0_var(--cf-jaune)] min-[760px]:h-[420px]"
            />
            <div className="flex flex-col gap-[18px]">
              <p className={corps}>Les pommes de terre arrivent entières. On les épluche et on les coupe le matin, pour le service du jour.</p>
              <p className={corps}>Les burgers sont assemblés à la commande : steak smashé sur la plaque, pain brioché toasté, sauce maison.</p>
              <ul className="m-0 flex list-none flex-col gap-2.5 border-t-2 border-dotted border-creme p-0 pt-4">
                {POINTS.map(({ Icone, texte }) => (
                  <li key={texte} className="flex items-center gap-3 font-label text-18 font-bold">
                    <Icone size={26} weight="fill" className="text-jaune" aria-hidden />
                    {texte}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
      <div className="min-[760px]:hidden">
        <Coulure color="brun" into="creme" height={60} />
      </div>
      <div className="max-[759px]:hidden">
        <Coulure color="brun" into="creme" height={90} />
      </div>

      <section aria-labelledby="chiffres" className="mx-auto box-border max-w-site px-4 pt-8 pb-12 min-[760px]:px-8 min-[760px]:pt-16 min-[760px]:pb-24">
        <h2 id="chiffres" className="m-0 mb-7 font-label text-24 font-bold">
          En chiffres
        </h2>
        <dl className="m-0 grid grid-cols-2 border-t-2 border-brun min-[760px]:grid-cols-4">
          {chiffres.map((c) => (
            <div key={c.libelle} className="flex flex-col-reverse justify-end gap-1.5 border-b-2 border-brun py-5 pr-4">
              <dt className="text-16 leading-[1.4]">{c.libelle}</dt>
              <dd className="m-0 font-label text-[42px] leading-none font-bold min-[760px]:text-75">{c.valeur}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={cn(grille, "items-center px-4 pb-16 min-[760px]:grid-cols-[minmax(0,.9fr)_minmax(0,1fr)] min-[760px]:px-8 min-[760px]:pb-32")}>
        <Photo
          src="/photos/gens-chef-sourire.jpg"
          alt="Un membre de l'équipe sourit en cuisine"
          className="cf-croquee h-[300px] border-brun shadow-hard min-[760px]:h-[540px]"
        />
        <div className="flex flex-col gap-[18px]">
          <span className={cn(grandNum, "text-orange")}>04</span>
          <h2 className={h2}>L&apos;équipe.</h2>
          <p className={cn(corps, "max-w-[440px]")}>
            En cuisine, au comptoir et sur les motos, la même équipe tous les jours, 7 jours sur 7. Ce sont eux qui font craquer chaque
            commande.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/carte">
                <MopedIcon size={24} weight="bold" aria-hidden />
                Commander
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/contact">Nous rendre visite</Link>
            </Button>
          </div>
        </div>
      </section>

      <Pied restaurant={r} />
      <Apparition />
    </main>
  );
}
