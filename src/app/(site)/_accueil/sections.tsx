import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowsLeftRightIcon,
  CaretDownIcon,
  CookingPotIcon,
  DeviceMobileIcon,
  EnvelopeSimpleIcon,
  FacebookLogoIcon,
  InstagramLogoIcon,
  KnifeIcon,
  MapPinIcon,
  MopedIcon,
  PepperIcon,
  PhoneIcon,
  StarIcon,
  StorefrontIcon,
  TiktokLogoIcon,
} from "@phosphor-icons/react/ssr";
import { Price, Sticker } from "@/components/ui/display";
import { ChefAvatar, Coulure } from "@/components/ui/brand";
import type { Avis, Carte } from "@/lib/carte/types";
import { cn, formatFCFA } from "@/lib/utils";
import { heureLisible } from "@/lib/carte/horaires";
import { BoutonCopier } from "@/components/site/bouton-copier";
import { LOGOS_PAIEMENT } from "@/lib/commande/logos";
import { BandeAvis, BoutonAjouter, BoutonCategorie, BoutonCommander, CarrouselCarte } from "./ilots";
import { ChatDemo } from "./chat-demo";
import { PLAN_DESKTOP, PLAN_MOBILE } from "./plan-svg";

const NB = " ";
const contourTexte = (px: number) => ({ WebkitTextStroke: `${px}px var(--cf-creme)`, paintOrder: "stroke fill" as const });

function Piments({ n, sombre }: { n: number; sombre?: boolean }) {
  return (
    <span className="flex gap-1" aria-label={`${n} piment${n > 1 ? "s" : ""} sur 3`}>
      {[0, 1, 2].map((i) => (
        <PepperIcon
          key={i}
          size={22}
          weight={i < n ? "fill" : "bold"}
          aria-hidden
          className={i < n ? "text-orange" : sombre ? "text-brun-80" : "text-creme-fonce"}
        />
      ))}
    </span>
  );
}

function Etoiles({ note }: { note: number }) {
  return (
    <div aria-label={`${note} sur 5`} className="flex gap-[3px]">
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon key={i} size={20} weight={i <= note ? "fill" : "bold"} aria-hidden className={i <= note ? "text-orange" : "text-brun-80"} />
      ))}
    </div>
  );
}

const CroqueeHaut = ({ fond, className }: { fond: string; className?: string }) => (
  <div aria-hidden className={cn("cf-croquee-haut relative h-9 min-[760px]:h-11", fond, className)} />
);
const CroqueeBas = ({ fond, className }: { fond: string; className?: string }) => (
  <div aria-hidden className={cn("cf-croquee-bas relative h-9 min-[760px]:h-11", fond, className)} />
);

/* S1 · Hero -------------------------------------------------------------- */

export function Hero({ carte }: { carte: Carte }) {
  const fermeture = carte.horaires.find((h) => h.jour === 1)?.fermeture ?? "23:00";
  const ouvert = `Ouvert jusqu'à ${heureLisible(fermeture)}`;
  const communes = carte.zones.filter((z) => z.active).length;
  return (
    <section aria-label="Accueil" className="relative overflow-hidden bg-creme pt-[92px] min-[760px]:pt-[112px]">
      {/* Desktop : scène de 1440 px mise à l'échelle */}
      <div data-hero-outer="" className="relative h-[calc(100vh-112px)] max-h-[900px] min-h-[480px] max-[759px]:hidden">
        <div data-stage="" className="absolute top-0 left-1/2 h-full w-[1440px] origin-[50%_0] -translate-x-1/2">
          <div className="absolute top-1/2 left-[calc(840px-min(320px,37vh))] size-[min(640px,74vh)] -translate-y-1/2 rounded-full border-2 border-brun bg-jaune" />
          <h1 className="m-0 font-normal">
            <span data-ca="" className="absolute top-[-1vh] left-[990px] z-1 block font-display text-[clamp(150px,40vh,400px)] leading-[.9] text-brun">
              <span data-hero-t="" className="block">
                Ça
              </span>
            </span>
            <span
              data-craque=""
              className="absolute bottom-[2vh] left-[400px] z-3 block font-display text-[clamp(110px,29vh,290px)] leading-[.9] whitespace-nowrap text-orange [text-shadow:8px_8px_0_var(--cf-brun)]"
              style={contourTexte(12)}
            >
              <span data-hero-t="" className="block">
                craque.
              </span>
            </span>
          </h1>
          <div
            data-burger-scroll=""
            className="absolute top-1/2 left-[calc(840px-min(360px,41vh))] z-2 mt-[calc(-1*min(360px,41vh))] size-[min(720px,82vh)] will-change-transform"
          >
            <div data-drop="" className="absolute inset-0">
              <div data-float="" className="absolute inset-0">
                <Image
                  src="/detoures/burger-explosion.png"
                  alt="Burger Crunchy en couches"
                  fill
                  priority
                  sizes="720px"
                  className="object-contain drop-shadow-[0_36px_28px_rgba(58,29,13,.45)]"
                />
              </div>
            </div>
          </div>
          <div className="absolute top-6 left-20 z-5 flex w-[330px] flex-col gap-5">
            <p data-hero-t="" className="m-0 font-display text-42 leading-[.95] text-brun">
              Croustillant.
              <br />
              Généreux.
              <br />
              Livré chaud.
            </p>
            <p data-hero-t="" className="m-0 text-18 leading-body text-pretty text-brun-80">
              Burgers, poulet, tacos et pizzas livrés en 30 min dans {communes} communes d&apos;Abidjan.
            </p>
            <div data-hero-t="" className="flex flex-col items-start gap-4">
              <BoutonCommander size="lg">Commander maintenant</BoutonCommander>
              <Link href="/carte" className="font-label text-[20px] font-bold text-brun underline decoration-jaune decoration-[3px] underline-offset-[3px] hover:text-orange">
                Voir la carte
              </Link>
            </div>
          </div>
          <div data-stick-hero="" className="absolute right-[70px] bottom-[5vh] z-4 flex flex-col items-center">
            <div className="size-[140px] -rotate-8 overflow-hidden rounded-full border-[6px] border-creme bg-creme shadow-[6px_6px_0_var(--cf-brun)]">
              <ChefAvatar size={128} />
            </div>
            <div className="-mt-3.5">
              <Sticker tone="brun" tilt={4} size="sm">
                Le Chef Crunchy
              </Sticker>
            </div>
          </div>
          <div data-stick-hero="" className="absolute top-[46%] right-12 z-4">
            <Sticker tone="orange" tilt={5} size="lg">
              {ouvert}
            </Sticker>
          </div>
        </div>
      </div>

      {/* Mobile */}
      <div className="box-border flex h-[calc(100svh-92px)] min-h-[540px] flex-col items-center gap-2 px-4 pt-2 pb-3 min-[760px]:hidden">
        <h1 className="m-0 w-full text-center font-display text-[min(26vw,10.5svh)] leading-[.86] font-normal text-brun">
          <span data-hero-t="" className="block">
            Ça
          </span>
          <span data-hero-t="" className="block text-orange [text-shadow:5px_5px_0_var(--cf-brun)]" style={contourTexte(6)}>
            craque.
          </span>
        </h1>
        <div className="relative flex min-h-0 w-full flex-[1_1_0] justify-center">
          <div className="absolute top-1/2 left-1/2 size-[min(78vw,30svh)] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brun bg-jaune" />
          <div data-drop="" className="relative z-1 h-full w-full">
            <div data-float="" className="relative h-full">
              <Image
                src="/detoures/burger-explosion.png"
                alt="Burger Crunchy en couches"
                fill
                sizes="90vw"
                className="object-contain drop-shadow-[0_20px_16px_rgba(58,29,13,.45)]"
              />
            </div>
          </div>
          <div data-stick-hero="" className="absolute bottom-[6%] left-0 z-2 size-[68px] -rotate-8 overflow-hidden rounded-full border-4 border-creme bg-creme shadow-hard">
            <ChefAvatar size={60} />
          </div>
          <div data-stick-hero="" className="absolute top-[4%] right-0 z-2">
            <Sticker tone="orange" tilt={6} size="sm">
              {ouvert}
            </Sticker>
          </div>
        </div>
        <p data-hero-t="" className="m-0 max-w-[340px] text-center text-16 leading-[1.45] text-pretty text-brun-80">
          Burgers, poulet, tacos et pizzas livrés en 30 min dans {communes} communes d&apos;Abidjan.{" "}
          <Link href="/carte" className="inline-flex min-h-11 items-center align-middle font-label font-bold text-brun underline decoration-jaune decoration-[3px]">
            Voir la carte
          </Link>
        </p>
        <div data-hero-t="" className="flex w-full flex-col items-center">
          <BoutonCommander size="lg" fullWidth>
            Commander maintenant
          </BoutonCommander>
        </div>
      </div>

      <div data-coulure="" className="relative origin-top max-[759px]:hidden">
        <Coulure color="creme" into="brun" height={120} count={18} />
      </div>
      <div className="min-[760px]:hidden">
        <Coulure color="creme" into="brun" height={72} count={9} />
      </div>
    </section>
  );
}

/* S2 · Bandeau promos ------------------------------------------------------ */

export function BandeauPromos({ carte }: { carte: Carte }) {
  const promos = carte.promotions
    .filter((p) => p.active)
    .sort((a, b) => (a.code ? 0 : 1) - (b.code ? 0 : 1))
    .map((p) => ({ titre: p.titre, code: p.code ?? "En semaine, 14 h à 17 h" }));
  const boucle = [...promos, ...promos];
  return (
    <section aria-label="Promotions en cours" className="relative overflow-hidden bg-brun pt-5 pb-14 min-[760px]:pt-10 min-[760px]:pb-[120px]">
      <div className="ml-[-10%] w-[120%] -rotate-2 overflow-hidden border-y-2 border-creme bg-jaune py-3.5 min-[760px]:ml-[-6%] min-[760px]:w-[112%] min-[760px]:py-[22px]">
        <div data-marquee="" className="flex w-max items-center gap-6 will-change-transform min-[760px]:gap-10">
          {boucle.map((p, i) => (
            <div key={i} aria-hidden={i >= promos.length} className="flex shrink-0 items-center gap-6 min-[760px]:gap-10">
              <span className="font-display text-[40px] leading-none whitespace-nowrap text-brun min-[760px]:text-[64px]">{p.titre}</span>
              <span className="rounded-control bg-brun px-3 py-1.5 font-label text-16 font-bold whitespace-nowrap text-creme min-[760px]:text-[20px]">{p.code}</span>
              <span className="max-[759px]:hidden">
                <ChefAvatar size={56} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Pilon et milkshake détourés qui traversent entre S2 et S3 (desktop). */
export function ZoneVol() {
  return (
    <div data-flyzone="" aria-hidden className="pointer-events-none relative z-10 h-0 max-[759px]:hidden">
      <Image data-fly="1" src="/detoures/poulet-pilon-vol.png" alt="" width={320} height={320} className="absolute top-[-300px] left-0 h-auto w-[320px] drop-shadow-[0_24px_20px_rgba(58,29,13,.4)]" />
      <Image data-fly="-1" src="/detoures/milkshake-chocolat.png" alt="" width={240} height={340} className="absolute top-[-60px] left-0 h-auto w-[240px] drop-shadow-[0_24px_20px_rgba(58,29,13,.4)]" />
    </div>
  );
}

/* S3 · La carte (défilement horizontal épinglé / carrousel mobile) --------- */

const PANNEAUX: Record<string, { photo: string; pos: string; photo2?: string; cta: string }> = {
  burgers: { photo: "burger-double-smash.jpg", pos: "50% 60%", photo2: "burger-deconstruit-papier.jpg", cta: "Voir les burgers" },
  poulet: { photo: "poulet-panier-damier.jpg", pos: "50% 50%", photo2: "poulet-pilon-vol.jpg", cta: "Voir le poulet" },
  tacos: { photo: "tacos-francais-frites.jpg", pos: "55% 60%", cta: "Voir les tacos" },
  pizzas: { photo: "pizza-fond-orange.jpg", pos: "52% 50%", cta: "Voir les pizzas" },
  menus: { photo: "gens-amis-table.jpg", pos: "45% 50%", photo2: "livraison-caisse-jaune.jpg", cta: "Voir les menus" },
  accompagnements: { photo: "chef-assemblage.jpg", pos: "50% 50%", cta: "Voir les à-côtés" },
  boissons: { photo: "boisson-fond-jaune.jpg", pos: "45% 60%", cta: "Voir les boissons" },
  desserts: { photo: "gens-mur-orange.jpg", pos: "50% 40%", cta: "Voir les desserts" },
};
const THEMES = [
  { bg: "bg-creme", text: "text-brun", titre: "text-brun", prix: "text-orange", btn: "primary", bord: "bg-brun", cadre: "border-brun", aplat: "bg-jaune" },
  { bg: "bg-jaune", text: "text-brun", titre: "text-brun", prix: "text-brun", btn: "secondary", bord: "bg-brun", cadre: "border-brun", aplat: "bg-orange" },
  { bg: "bg-brun", text: "text-creme", titre: "text-jaune", prix: "text-jaune", btn: "primary", bord: "bg-creme", cadre: "border-creme", aplat: "bg-orange" },
] as const;

export function LaCarte({ carte }: { carte: Carte }) {
  const cats = carte.categories.map((c, i) => {
    const prix = carte.produits.filter((p) => p.categorie_id === c.id && p.actif && p.disponible).map((p) => p.prix);
    return { ...c, i, min: prix.length ? Math.min(...prix) : 0, t: THEMES[i % 3], p: PANNEAUX[c.id] ?? { photo: c.photo ?? "", pos: "50% 50%", cta: "Voir" } };
  });
  const n = cats.length;
  const total = String(n).padStart(2, "0");
  return (
    <>
      {/* Desktop : section épinglée, 1 écran de défilement par panneau */}
      <section aria-label="La carte" data-hscroll="" className="relative bg-creme max-[759px]:hidden" style={{ height: `${n * 100}vh` }}>
        <div className="sticky top-0 h-screen overflow-hidden">
          <div data-track="" className="flex h-full will-change-transform" style={{ width: `${n * 100}vw` }}>
            {cats.map((c) => (
              <div key={c.id} className={cn("relative box-border h-full w-screen shrink-0 overflow-hidden pt-[124px]", c.t.bg)}>
                <div className={cn("mx-auto box-border flex h-full max-w-site items-center gap-24 px-20 pb-20", c.i % 2 && "flex-row-reverse")}>
                  <div className={cn("flex min-w-0 flex-1 flex-col gap-[clamp(12px,2.4vh,24px)]", c.t.text)}>
                    <div className="font-label text-[20px] font-bold tracking-[.04em]">
                      {String(c.i + 1).padStart(2, "0")} / {total} · La carte
                    </div>
                    <h2 className={cn("m-0 font-display text-[clamp(64px,min(10vw,16vh),150px)] leading-[.88] font-normal text-balance", c.t.titre)}>{c.nom}</h2>
                    <p className="m-0 max-w-[520px] text-[clamp(18px,2.6vh,24px)] leading-[1.35]">{c.accroche}</p>
                    <div className="flex items-baseline gap-3 font-label text-24 font-bold">
                      dès <Price amount={c.min} size={56} className={c.t.prix} />
                    </div>
                    <div>
                      <BoutonCategorie categorie={c.id} variante={c.t.btn} libelle={c.p.cta} />
                    </div>
                  </div>
                  <div className={cn("relative h-[min(580px,62vh)] flex-[0_0_min(480px,34vw)]", c.i % 2 ? "-rotate-3" : "rotate-3")}>
                    <div className={cn("cf-croquee absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-card", c.t.bord)} />
                    <div className={cn("cf-croquee absolute inset-0 overflow-hidden rounded-card border-2", c.t.aplat, c.t.cadre)}>
                      <Image src={`/photos/${c.p.photo}`} alt={c.nom} fill sizes="480px" className="object-cover" style={{ objectPosition: c.p.pos }} />
                    </div>
                    {c.p.photo2 && (
                      <div className="absolute -bottom-10 -left-[110px] box-border h-60 w-[220px] -rotate-7 rounded-control border-2 border-brun bg-blanc px-2.5 pt-2.5 pb-9 shadow-hard">
                        <div className="relative h-full w-full overflow-hidden rounded-[2px]">
                          <Image src={`/photos/${c.p.photo2}`} alt="" fill sizes="200px" className="object-cover" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="absolute inset-x-20 bottom-9 h-2 overflow-hidden rounded-control border-2 border-brun bg-blanc">
            <div data-hprog="" className="h-full origin-left scale-x-0 bg-orange" />
          </div>
        </div>
      </section>
      <div className="relative bg-creme max-[759px]:hidden">
        <CroqueeBas fond="bg-jaune" />
      </div>

      {/* Mobile : carrousel au doigt */}
      <section aria-labelledby="carte-mobile" className="relative bg-creme pt-12 pb-10 min-[760px]:hidden">
        <div className="flex items-end justify-between gap-3 px-4">
          <h2 id="carte-mobile" className="m-0 font-display text-[clamp(52px,16vw,68px)] leading-[.88] font-normal text-brun">
            La carte.
          </h2>
          <span className="pb-1.5 text-16 text-brun-80">{n} catégories</span>
        </div>
        <CarrouselCarte total={n}>
          {cats.map((c) => (
            <div
              key={c.id}
              data-carcard=""
              className={cn("box-border flex flex-[0_0_84%] snap-start flex-col gap-2.5 rounded-card border-2 border-brun p-3.5 shadow-hard", c.t.bg, c.t.text)}
            >
              <div className={cn("relative h-[200px]", c.i % 2 ? "-rotate-2" : "rotate-2")}>
                <div className={cn("cf-croquee absolute inset-0 overflow-hidden rounded-xl border-2", c.t.aplat, c.t.cadre)}>
                  <Image src={`/photos/${c.p.photo}`} alt={c.nom} fill sizes="84vw" className="object-cover" style={{ objectPosition: c.p.pos }} />
                </div>
              </div>
              <span className="font-label text-16 font-bold">
                {String(c.i + 1).padStart(2, "0")} / {total}
              </span>
              <h3 className={cn("m-0 font-display text-[48px] leading-[.9] font-normal", c.t.titre)}>{c.nom}</h3>
              <p className="m-0 text-16 leading-[1.45]">{c.accroche}</p>
              <div className="flex items-baseline gap-2 font-label text-18 font-bold">
                dès <Price amount={c.min} size={32} className={c.t.prix} />
              </div>
              <div className="mt-auto">
                <BoutonCategorie categorie={c.id} variante={c.t.btn} libelle={c.p.cta} fullWidth size="md" />
              </div>
            </div>
          ))}
        </CarrouselCarte>
      </section>
    </>
  );
}

/* S4 · Les signatures ------------------------------------------------------ */

function FicheMobile({ lignes, piment }: { lignes: [string, string][]; piment: number }) {
  return (
    <details className="group">
      <summary className="flex min-h-12 w-full cursor-pointer list-none items-center justify-between gap-3 border-y-2 border-brun font-label text-18 font-bold [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">Voir la fiche technique</span>
        <span className="hidden group-open:inline">Masquer la fiche technique</span>
        <CaretDownIcon size={20} weight="bold" aria-hidden className="transition-transform group-open:rotate-180" />
      </summary>
      <dl className="m-0 mt-3 rounded-control border-2 border-brun bg-blanc text-16 text-brun">
        {lignes.map(([k, v], i) => (
          <div key={k} className={cn("grid grid-cols-[104px_minmax(0,1fr)]", i > 0 && "border-t-2 border-dotted border-brun")}>
            <dt className="px-3 py-2.5 font-label font-bold">{k}</dt>
            <dd className="m-0 px-3 py-2.5">{v}</dd>
          </div>
        ))}
        <div className="grid grid-cols-[104px_minmax(0,1fr)] border-t-2 border-dotted border-brun">
          <dt className="px-3 py-2.5 font-label font-bold">Piment</dt>
          <dd className="m-0 px-3 py-2.5">
            <Piments n={piment} sombre />
          </dd>
        </div>
      </dl>
    </details>
  );
}

export function Signatures({ carte }: { carte: Carte }) {
  const p = (id: string) => carte.produits.find((x) => x.id === id);
  const chef = p("crunchy-chef");
  const bucket = p("bucket-8");
  const tacos = p("tacos-xl-poulet");
  const pizza = p("pizza-garba");
  if (!chef || !bucket || !tacos || !pizza) return null;

  const mobile = [
    {
      id: chef.id,
      fond: "bg-creme",
      aplat: "bg-jaune",
      img: "/detoures/burger-double-smash.png",
      contain: true,
      sticker: "Best-seller",
      num: "N°01 · Burgers",
      nom: chef.nom,
      desc: chef.description,
      prix: chef.prix,
      fiche: [
        ["Viande", "180 g de bœuf (2 steaks de 90 g)"],
        ["Couches", "6 : pain, steaks, cheddar, oignons, cornichons, sauce"],
        ["Énergie", `${chef.kcal} kcal`],
      ] as [string, string][],
      piment: chef.piquant,
    },
    {
      id: bucket.id,
      fond: "bg-jaune",
      aplat: "bg-orange",
      img: "/photos/poulet-panier-damier.jpg",
      sticker: bucket.sticker ?? "-1 500 FCFA",
      num: "N°02 · Poulet croustillant · pour 3 ou 4",
      nom: "Bucket Crousti",
      desc: "Huit morceaux mélangés, grande frite, deux sauces. Pour partager à trois ou quatre.",
      prix: bucket.prix,
      was: bucket.prix_barre ?? undefined,
      fiche: [
        ["Portion", "8 morceaux + grande frite"],
        ["Couches", "Mariné 12 h, pané deux fois"],
        ["Sauces", "2 au choix"],
      ] as [string, string][],
      piment: Math.max(1, bucket.piquant),
    },
    {
      id: tacos.id,
      fond: "bg-brun text-creme",
      aplat: "bg-jaune",
      img: "/photos/tacos-francais-frites.jpg",
      sticker: "Frites dedans",
      num: "N°03 · Tacos",
      nom: tacos.nom,
      desc: tacos.description,
      prix: tacos.prix,
      fiche: [
        ["Portion", "3 viandes"],
        ["Couches", "5 : galette, viandes, frites, sauce, cheddar"],
      ] as [string, string][],
      piment: tacos.piquant,
    },
    {
      id: pizza.id,
      fond: "bg-creme",
      aplat: "bg-orange",
      img: "/photos/pizza-fond-orange.jpg",
      sticker: "Du pays",
      num: "N°04 · Pizzas",
      nom: "Pizza Garba Fusion",
      desc: "Thon frit, attiéké croustillant, piment frais. La rencontre d'Abidjan et de Naples.",
      prix: pizza.prix,
      fiche: [
        ["Base", "Crème, cuite au four"],
        ["Couches", "5 : crème, thon frit, attiéké croustillant, piment frais, oignon"],
        ["Allergènes", pizza.allergenes.join(", ")],
      ] as [string, string][],
      piment: Math.max(2, pizza.piquant),
    },
  ];

  return (
    <>
      {/* Desktop */}
      <section aria-labelledby="signatures" className="relative overflow-hidden bg-creme pt-24 pb-40 max-[759px]:hidden">
        <div data-reveal="" className="mx-auto flex max-w-site items-end justify-between gap-12 px-8">
          <h2 id="signatures" className="m-0 font-display text-133 leading-[.9] font-normal text-brun">
            Les signatures.
          </h2>
          <p className="m-0 mb-4 max-w-[360px] text-18 leading-body text-brun-80">Quatre plats qu&apos;on ne retire jamais de la carte. Fiche technique comprise.</p>
        </div>

        {/* N°01 */}
        <div className="mx-auto mt-24 grid max-w-site grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-20 px-8">
          <div data-reveal="" className="flex flex-col gap-6">
            <div className="border-b-2 border-dotted border-brun pb-2 font-label text-18 font-bold text-brun-80">N°01 · Burgers</div>
            <h3 className="m-0 font-display text-100 leading-[.9] font-normal text-brun">{chef.nom}</h3>
            <p className="m-0 max-w-[460px] text-17 leading-body text-brun-80">{chef.description}</p>
            <div className="max-w-[480px] rounded-control border-2 border-brun bg-blanc text-[15px] shadow-hard">
              <div className="bg-brun px-3.5 py-2 font-label text-18 font-bold text-creme">Fiche technique</div>
              <dl className="m-0 grid grid-cols-[120px_1fr]">
                {[
                  ["Viande", "180 g de bœuf (2 steaks de 90 g)"],
                  ["Couches", "6 : pain, steaks, cheddar, oignons, cornichons, sauce"],
                  ["Énergie", `${chef.kcal} kcal`],
                ].map(([k, v], i) => (
                  <div key={k} className={cn("contents", i > 0 && "[&>*]:border-t-2 [&>*]:border-dotted [&>*]:border-brun")}>
                    <dt className="px-3.5 py-2.5 font-label font-bold">{k}</dt>
                    <dd className="m-0 px-3.5 py-2.5">{v}</dd>
                  </div>
                ))}
                <div className="contents [&>*]:border-t-2 [&>*]:border-dotted [&>*]:border-brun">
                  <dt className="px-3.5 py-2.5 font-label font-bold">Piment</dt>
                  <dd className="m-0 flex items-center gap-1.5 px-3.5 py-2.5">
                    <Piments n={chef.piquant} sombre />
                    <span className="ml-1.5 text-[15px]">{chef.piquant ? "Relevé" : "Aucun piment"}</span>
                  </dd>
                </div>
              </dl>
            </div>
            <div className="mt-2 flex items-center gap-8">
              <Price amount={chef.prix} size={56} className="text-orange" />
              <BoutonAjouter produitId={chef.id} source="[data-sig='chef'] img" />
            </div>
          </div>
          <div className="relative h-[660px]" data-sig="chef">
            <div className="absolute inset-[60px_0_0_70px] -rotate-3 rounded-card border-2 border-brun bg-jaune" />
            <div className="ease-snap absolute inset-[-50px_-30px_30px_-20px] -rotate-4 transition-transform duration-300 hover:scale-[1.04] hover:rotate-0">
              <Image src="/detoures/burger-double-smash.png" alt={chef.nom} fill sizes="700px" className="object-contain drop-shadow-[0_30px_24px_rgba(58,29,13,.45)]" />
            </div>
            <div data-stick="0" className="absolute top-[30px] left-0 z-2">
              <Sticker tone="orange" size="lg">
                Best-seller
              </Sticker>
            </div>
            <div data-stick="200" className="absolute right-[-10px] bottom-0 z-2 box-border h-[190px] w-[230px] rounded-control border-2 border-brun bg-blanc px-2.5 pt-2.5 pb-[34px] shadow-hard">
              <div className="relative h-full w-full">
                <Image src="/photos/gens-lunettes-croque.jpg" alt="Un client croque dans un burger" fill sizes="210px" className="object-cover" />
              </div>
            </div>
          </div>
        </div>

        {/* N°02 */}
        <div className="relative mt-40">
          <CroqueeHaut fond="bg-jaune" />
          <div className="bg-jaune pt-12 pb-24">
            <div className="relative mx-auto max-w-site px-8">
              <div data-reveal="" className="relative z-3 text-center">
                <div className="font-label text-18 font-bold text-brun">N°02 · Poulet croustillant · pour 3 ou 4</div>
                <h3 className="mt-2 mb-0 font-display text-[180px] leading-[.85] font-normal text-brun" style={contourTexte(10)}>
                  Bucket Crousti
                </h3>
              </div>
              <div className="relative z-2 mx-auto -mt-[70px] h-[560px] w-[900px] max-w-full" data-sig="bucket">
                <div className="cf-croquee absolute inset-0 translate-x-2.5 translate-y-2.5 -rotate-[1.5deg] rounded-card bg-brun" />
                <div className="cf-croquee absolute inset-0 -rotate-[1.5deg] overflow-hidden rounded-card border-2 border-brun">
                  <Image src="/photos/poulet-panier-damier.jpg" alt="Bucket Crousti 8 pièces" fill sizes="900px" className="object-cover" />
                </div>
              </div>
              <div data-stick="0" className="absolute bottom-[-40px] left-10 z-4 flex w-[340px] flex-col gap-3.5 rounded-card border-2 border-brun bg-blanc p-6 shadow-hard-lg">
                <div className="absolute -top-[22px] -right-[18px]">
                  <Sticker tone="orange" tilt={5}>
                    {bucket.sticker ?? "-1 500 FCFA"}
                  </Sticker>
                </div>
                <p className="m-0 text-16 leading-normal text-brun-80">Huit morceaux mélangés, grande frite, deux sauces. Pour partager à trois ou quatre.</p>
                <Price amount={bucket.prix} was={bucket.prix_barre ?? undefined} size={56} className="text-orange" />
                <BoutonAjouter produitId={bucket.id} source="[data-sig='bucket'] img" fullWidth />
              </div>
              <div data-stick="250" className="absolute right-10 bottom-[-60px] z-4 w-[300px]">
                <div className="cf-festons-haut rotate-3 rounded-control border-2 border-brun bg-creme pt-2.5 text-[15px] shadow-hard">
                  <div className="border-b-2 border-dashed border-brun px-4 py-2.5 font-label text-18 font-bold">Fiche technique</div>
                  {[
                    ["Portion", "8 morceaux + grande frite"],
                    ["Couches", "Mariné 12 h, pané deux fois"],
                    ["Sauces", "2 au choix"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 border-b-2 border-dotted border-brun px-4 py-2.5">
                      <span className="font-label font-bold">{k}</span>
                      <span>{v}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-brun px-4 py-2.5">
                    <span className="font-label font-bold">Piment</span>
                    <Piments n={Math.max(1, bucket.piquant)} sombre />
                  </div>
                  <div className="px-4 pt-2.5 pb-3.5 text-14 leading-[1.4]">
                    Le mardi, 7{NB}000{NB}FCFA avec le code <strong>MARDIPOULET</strong>.
                  </div>
                </div>
              </div>
            </div>
          </div>
          <CroqueeBas fond="bg-jaune" />
        </div>

        {/* N°03 */}
        <div className="mx-auto mt-[200px] max-w-site px-8">
          <div className="relative grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-16 rounded-card bg-brun px-16 py-[72px] text-creme">
            <div data-reveal="" className="flex flex-col gap-6">
              <div className="border-b-2 border-dotted border-jaune pb-2 font-label text-18 font-bold text-jaune">N°03 · Tacos</div>
              <h3 className="m-0 font-display text-[110px] leading-[.88] font-normal text-jaune">{tacos.nom}</h3>
              <p className="m-0 max-w-[480px] text-17 leading-body">{tacos.description}</p>
              <div className="grid grid-cols-3 rounded-control border-2 border-creme">
                <div className="flex flex-col gap-1 px-4 py-3.5">
                  <span className="font-label text-14 font-bold text-jaune">Portion</span>
                  <span className="font-label text-24 font-bold">3 viandes</span>
                </div>
                <div className="flex flex-col gap-1 border-l-2 border-dotted border-creme px-4 py-3.5">
                  <span className="font-label text-14 font-bold text-jaune">Couches</span>
                  <span className="font-label text-24 font-bold">5</span>
                  <span className="text-14 leading-[1.3]">galette, viandes, frites, sauce, cheddar</span>
                </div>
                <div className="flex flex-col gap-1 border-l-2 border-dotted border-creme px-4 py-3.5">
                  <span className="font-label text-14 font-bold text-jaune">Piment</span>
                  <Piments n={tacos.piquant} sombre />
                  <span className="text-14">{tacos.piquant ? "Relevé" : "Doux"}</span>
                </div>
              </div>
              <div className="flex items-center gap-8">
                <Price amount={tacos.prix} size={56} className="text-jaune" />
                <BoutonAjouter produitId={tacos.id} source="[data-sig='tacos'] img" ombreCreme />
              </div>
            </div>
            <div className="relative" data-sig="tacos">
              <div className="ease-snap absolute -top-[150px] -right-6 h-[540px] w-[480px] rotate-4 transition-transform duration-300 hover:scale-[1.02] hover:rotate-0">
                <div className="cf-croquee absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-card bg-jaune" />
                <div className="cf-croquee absolute inset-0 overflow-hidden rounded-card border-2 border-creme">
                  <Image src="/photos/tacos-francais-frites.jpg" alt={tacos.nom} fill sizes="480px" className="object-cover object-[60%_60%]" />
                </div>
              </div>
              <div data-stick="0" className="absolute bottom-5 left-0 z-2">
                <Sticker tone="jaune" size="lg">
                  Frites dedans
                </Sticker>
              </div>
            </div>
          </div>
        </div>

        {/* N°04 */}
        <div className="relative mx-auto mt-[200px] grid max-w-site grid-cols-[300px_1fr_300px] items-center gap-12 px-8">
          <div data-reveal="" className="z-3 -rotate-3 rounded-control border-2 border-brun bg-blanc text-[15px] shadow-hard">
            <div className="border-b-2 border-brun bg-orange px-4 py-2.5 font-label text-[20px] font-bold text-creme">Fiche technique</div>
            {[
              ["Base", "Crème, cuite au four"],
              ["Couches", "5 : crème, thon frit, attiéké croustillant, piment frais, oignon"],
              ["Allergènes", pizza.allergenes.join(", ")],
            ].map(([k, v]) => (
              <div key={k} className="border-b-2 border-dotted border-brun px-4 py-3">
                <div className="font-label font-bold">{k}</div>
                <div>{v}</div>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3">
              <span className="font-label font-bold">Piment</span>
              <Piments n={Math.max(2, pizza.piquant)} sombre />
            </div>
          </div>
          <div className="relative flex h-[640px] items-center justify-center" data-sig="pizza">
            <div className="absolute size-[600px] translate-x-2.5 translate-y-2.5 rounded-full bg-brun" />
            <div className="relative size-[600px] overflow-hidden rounded-full border-2 border-brun bg-orange">
              <Image data-spin="" src="/photos/pizza-fond-orange.jpg" alt="Pizza Garba Fusion" fill sizes="600px" className="scale-[1.32] object-cover object-[52%_50%]" />
            </div>
            <div className="absolute top-[-10px] left-[-150px] z-2 font-display text-[150px] leading-[.85] whitespace-nowrap text-brun" style={contourTexte(10)}>
              Pizza Garba
            </div>
            <div className="absolute right-[-110px] bottom-[-10px] z-2 font-display text-[150px] leading-[.85] text-orange [text-shadow:6px_6px_0_var(--cf-brun)]" style={contourTexte(10)}>
              Fusion
            </div>
            <div data-stick="0" className="absolute top-[90px] right-5 z-3">
              <Sticker tone="jaune" tilt={6} size="lg">
                Du pays
              </Sticker>
            </div>
          </div>
          <div data-reveal="" className="z-3 flex flex-col gap-5">
            <div className="border-b-2 border-dotted border-brun pb-2 font-label text-18 font-bold text-brun-80">N°04 · Pizzas</div>
            <p className="m-0 text-17 leading-body text-brun-80">Thon frit, attiéké croustillant, piment frais. La rencontre d&apos;Abidjan et de Naples.</p>
            <Price amount={pizza.prix} size={56} className="text-orange" />
            <BoutonAjouter produitId={pizza.id} source="[data-sig='pizza'] img" fullWidth />
          </div>
        </div>
      </section>

      {/* Mobile */}
      <section aria-labelledby="signatures-m" className="relative bg-creme min-[760px]:hidden">
        <CroqueeHaut fond="bg-jaune" />
        <div className="flex flex-col gap-2.5 bg-jaune px-4 pt-2 pb-7">
          <h2 id="signatures-m" className="m-0 font-display text-[clamp(52px,16vw,68px)] leading-[.88] font-normal text-brun">
            Les signatures.
          </h2>
          <p className="m-0 text-16 leading-normal text-brun">Quatre plats qu&apos;on ne retire jamais de la carte. Fiche technique comprise.</p>
        </div>
        <CroqueeBas fond="bg-jaune" />
        {mobile.map((s) => (
          <article key={s.id} className={cn("flex flex-col gap-3.5 px-4 pt-9 pb-10 text-brun", s.fond)}>
            <div className="relative" data-sig={`m-${s.id}`}>
              <div className={cn("cf-croquee relative h-[280px] overflow-hidden rounded-card border-2 border-brun shadow-hard", s.aplat)}>
                <Image src={s.img} alt={s.nom} fill sizes="92vw" className={s.contain ? "object-contain p-4" : "object-cover"} />
              </div>
              <div data-stick="0" className="absolute -top-3.5 -right-1">
                <Sticker tone="orange" tilt={5}>
                  {s.sticker}
                </Sticker>
              </div>
            </div>
            <span className="mt-2 font-label text-16 font-bold">{s.num}</span>
            <h3 className="m-0 font-display text-56 leading-[.9] font-normal">{s.nom}</h3>
            <p className="m-0 text-16 leading-normal">{s.desc}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Price amount={s.prix} was={s.was} size={36} className={s.fond.includes("brun") ? "text-jaune" : "text-orange"} />
              <BoutonAjouter produitId={s.id} source={`[data-sig='m-${s.id}'] img`} />
            </div>
            <FicheMobile lignes={s.fiche} piment={s.piment} />
          </article>
        ))}
      </section>
    </>
  );
}

/* S5 · Le Chef vous conseille ---------------------------------------------- */

export function LeChef() {
  return (
    <>
      <CroqueeHaut fond="bg-brun" className="-mt-9 min-[760px]:-mt-11" />
      <section aria-labelledby="le-chef" className="relative bg-brun pt-12 pb-14 text-creme min-[760px]:pt-24 min-[760px]:pb-40">
        <div className="mx-auto grid max-w-site items-start gap-10 px-4 min-[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] min-[760px]:gap-20 min-[760px]:px-8">
          <div className="flex flex-col gap-5 min-[760px]:gap-7">
            <div className="font-label text-16 font-bold text-jaune min-[760px]:text-18">Le Chef Crunchy · votre assistant de commande</div>
            <h2 id="le-chef" className="m-0 font-display text-[clamp(52px,16vw,68px)] leading-[.88] font-normal text-jaune min-[760px]:text-[120px]">
              Le Chef vous conseille.
            </h2>
            <p className="m-0 max-w-[440px] text-16 leading-body min-[760px]:text-18">
              Donnez-lui un budget, vos goûts, le nombre de personnes. Il ne propose que des plats de la carte, avec le vrai prix et la vraie disponibilité.
            </p>
            <div className="relative mt-6 h-[320px] w-[420px] max-[759px]:hidden">
              <div className="absolute inset-0 -rotate-3">
                <div className="cf-croquee absolute inset-0 translate-x-2 translate-y-2 rounded-card bg-jaune" />
                <div className="cf-croquee absolute inset-0 overflow-hidden rounded-card border-2 border-creme">
                  <Image src="/photos/chef-chalumeau-crunch.jpg" alt="En cuisine chez Crunchy Food" fill sizes="420px" className="object-cover object-[50%_40%]" />
                </div>
              </div>
              <div data-stick="0" className="absolute -right-[50px] -bottom-10 size-[130px] overflow-hidden rounded-full border-[5px] border-creme bg-jaune shadow-[6px_6px_0_var(--cf-jaune)]">
                <ChefAvatar size={120} />
              </div>
            </div>
          </div>
          <ChatDemo />
        </div>
      </section>
      <CroqueeBas fond="bg-brun" />
    </>
  );
}

/* S6 · Livraison ------------------------------------------------------------ */

export function Livraison({ carte }: { carte: Carte }) {
  const zones = carte.zones.filter((z) => z.active);
  const { minimum_livraison, livraison_offerte_des, temps_preparation_minutes } = carte.restaurant;
  const etapes = [
    ["01", "Vous commandez", "Et vous payez en mobile money : Orange Money, MTN, Moov ou Wave.", DeviceMobileIcon],
    ["02", "On cuisine", `${temps_preparation_minutes} min en cuisine, de la commande au sac.`, CookingPotIcon],
    ["03", "On livre", `En ${Math.min(...zones.map((z) => z.delai_min))} à ${Math.max(...zones.map((z) => z.delai_max))} min selon la commune.`, MopedIcon],
  ] as const;
  const listeZones = (
    <>
      {zones.map((z, i) => (
        <div
          key={z.id}
          className={cn(
            "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-creme-fonce min-[760px]:grid-cols-[minmax(0,1fr)_auto_auto] min-[760px]:gap-4 min-[760px]:px-5",
            i > 0 && "border-t-2 border-dotted border-brun",
          )}
        >
          <span className="font-label text-17 font-bold text-brun">{z.nom}</span>
          <span className="text-16 whitespace-nowrap text-brun-80 max-[759px]:order-3 min-[760px]:text-14">
            {z.delai_min} à {z.delai_max} min
          </span>
          <Price amount={z.frais} size={20} />
        </div>
      ))}
    </>
  );
  return (
    <section id="livraison" aria-labelledby="livraison-titre" className="relative bg-creme px-4 pt-10 pb-12 min-[760px]:px-0 min-[760px]:pt-[72px] min-[760px]:pb-[88px]">
      <div className="mx-auto flex max-w-site flex-col gap-6 min-[760px]:gap-14 min-[760px]:px-8">
        <div data-reveal="" className="grid items-end gap-6 min-[760px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] min-[760px]:gap-16">
          <div className="flex flex-col gap-3 min-[760px]:gap-4">
            <span className="font-label text-16 font-bold text-brun-80 min-[760px]:text-18">Livraison et retrait</span>
            <h2 id="livraison-titre" className="m-0 font-display text-[clamp(52px,16vw,68px)] leading-[.88] font-normal text-brun min-[760px]:text-[clamp(80px,8.4vw,124px)]">
              De la cuisine à votre porte.
            </h2>
          </div>
          <ol className="m-0 flex list-none flex-col border-t-2 border-brun p-0 max-[759px]:order-3">
            {etapes.map(([n, titre, texte, Ic]) => (
              <li key={n} className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3 border-b-2 border-brun py-3 min-[760px]:grid-cols-[72px_minmax(0,1fr)_40px] min-[760px]:gap-4 min-[760px]:py-4">
                <span className="font-display text-[48px] leading-[.9] text-orange min-[760px]:text-56">{n}</span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-[20px] font-bold text-brun min-[760px]:text-[22px]">{titre}</span>
                  <span className="text-16 leading-[1.45] text-brun-80">{texte}</span>
                </div>
                <Ic size={36} weight="duotone" aria-hidden className="text-brun max-[759px]:hidden" />
              </li>
            ))}
          </ol>
        </div>
        <div className="grid items-stretch gap-6 min-[760px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] min-[760px]:gap-12">
          <div data-map="" className="relative flex items-center overflow-hidden rounded-card border-2 border-brun bg-creme-fonce shadow-hard">
            <div className="w-full max-[759px]:hidden [&_svg]:block [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: PLAN_DESKTOP }} />
            <div className="w-full min-[760px]:hidden [&_svg]:block [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: PLAN_MOBILE }} />
            <span className="absolute bottom-3 left-4 text-[13px] text-brun-80 max-[759px]:hidden">Plan simplifié, distances non à l&apos;échelle.</span>
            <div data-stick="0" className="absolute top-4 right-4 max-[759px]:hidden">
              <Sticker tone="orange" tilt={4}>
                {zones.length} communes
              </Sticker>
            </div>
          </div>
          <div className="overflow-hidden rounded-card border-2 border-brun bg-blanc shadow-hard max-[759px]:hidden">
            <div className="flex items-center justify-between gap-3 bg-brun px-5 py-3.5 text-creme">
              <span className="font-label text-[22px] font-bold">Zones et frais</span>
              <span className="text-14">Commande minimum {formatFCFA(minimum_livraison)}</span>
            </div>
            {listeZones}
            <div className="border-t-2 border-brun bg-jaune px-5 py-3.5 text-[15px] leading-[1.45]">
              Livraison offerte dès {formatFCFA(livraison_offerte_des)} avec le code <strong>LIVRAISONOFFERTE</strong>. Retrait gratuit au restaurant.
            </div>
          </div>
          <details className="group min-[760px]:hidden">
            <summary className="flex min-h-[52px] w-full cursor-pointer list-none items-center justify-between gap-3 rounded-control border-2 border-brun bg-blanc px-4 font-label text-18 font-bold shadow-hard-sm [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Voir les {zones.length} communes</span>
              <span className="hidden group-open:inline">Masquer les communes</span>
              <CaretDownIcon size={20} weight="bold" aria-hidden className="transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-3 overflow-hidden rounded-card border-2 border-brun bg-blanc">
              {listeZones}
              <div className="border-t-2 border-brun bg-jaune px-4 py-3 text-16 leading-[1.45]">
                Minimum {formatFCFA(minimum_livraison)}. Livraison offerte dès {formatFCFA(livraison_offerte_des)} avec <strong>LIVRAISONOFFERTE</strong>.
              </div>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}

/* S7 · Chiffres ------------------------------------------------------------ */

function Rouleau({ chiffre }: { chiffre: number }) {
  return (
    <span data-roll={chiffre} className="inline-block h-[1.1em] overflow-hidden">
      <span className="flex flex-col" style={{ transform: `translateY(${-(10 + chiffre) * 1.1}em)` }}>
        {Array.from({ length: 20 }, (_, i) => (
          <span key={i} className="block h-[1.1em] leading-[1.1em]">
            {i % 10}
          </span>
        ))}
      </span>
    </span>
  );
}

function Chiffre({ valeur, suffixe, libelle, i }: { valeur: string; suffixe?: string; libelle: string; i: number }) {
  return (
    <div className={cn("flex flex-col gap-1.5 border-b-2 border-brun px-2.5 pt-4 pb-[18px] min-[760px]:px-8 min-[760px]:pt-7 min-[760px]:pb-8", i % 2 === 0 && "border-r-2")}>
      <div
        data-count=""
        aria-label={`${valeur}${suffixe ?? ""}`}
        className="flex items-end font-label text-[clamp(46px,14.5vw,64px)] leading-none font-bold whitespace-nowrap text-brun min-[760px]:text-[clamp(120px,12.5vw,184px)]"
        style={{ ...contourTexte(8), WebkitTextStrokeWidth: "clamp(4px,1.2vw,8px)" }}
      >
        {[...valeur].map((c, k) => (/\d/.test(c) ? <Rouleau key={k} chiffre={Number(c)} /> : <span key={k}>{c}</span>))}
        {suffixe && <span className="ml-[.1em] pb-[.32em] text-[.4em] leading-none whitespace-pre">{suffixe}</span>}
      </div>
      <span className="font-label text-16 font-bold text-brun min-[760px]:text-24">{libelle}</span>
    </div>
  );
}

export function Chiffres({ carte }: { carte: Carte }) {
  const communes = carte.zones.filter((z) => z.active).length;
  return (
    <>
      <CroqueeHaut fond="bg-jaune" />
      <section aria-label="Crunchy Food en chiffres" className="bg-jaune px-4 pt-4 pb-8 min-[760px]:px-0 min-[760px]:pt-12 min-[760px]:pb-[72px]">
        <div className="mx-auto max-w-site min-[760px]:px-8">
          <div className="grid grid-cols-2 border-t-2 border-brun">
            <Chiffre i={0} valeur={String(carte.restaurant.temps_preparation_minutes)} suffixe=" min" libelle="en cuisine, de la commande au sac" />
            <Chiffre i={1} valeur={String(communes)} libelle="communes livrées à Abidjan" />
            <Chiffre i={2} valeur="4,8" suffixe="/5" libelle="note moyenne de 1 240 avis" />
            <Chiffre i={3} valeur="7" suffixe=" j/7" libelle="ouvert, jusqu'à 1 h le week-end" />
          </div>
        </div>
      </section>
      <div className="bg-brun">
        <CroqueeBas fond="bg-jaune" />
      </div>
    </>
  );
}

/* S8 · Promotions ----------------------------------------------------------- */

export function Promotions({ carte }: { carte: Carte }) {
  const promos = carte.promotions.filter((p) => p.active).sort((a, b) => (a.code ? 0 : 1) - (b.code ? 0 : 1));
  const decalages = [0, 120, 240, 360];
  return (
    <section id="promos" aria-labelledby="promos-titre" className="relative bg-brun pb-[72px] text-creme min-[760px]:pb-[140px]">
      <div aria-hidden className="h-4 border-y-2 border-creme bg-[repeating-conic-gradient(var(--cf-orange)_0_25%,var(--cf-creme)_0_50%)] bg-[length:16px_16px]" />
      <div className="mx-auto mt-10 grid max-w-site items-end gap-8 px-4 min-[760px]:mt-[72px] min-[760px]:grid-cols-[minmax(0,1fr)_280px] min-[760px]:gap-16 min-[760px]:px-8">
        <div data-reveal="" className="flex flex-col gap-5">
          <span className="font-label text-16 font-bold text-jaune min-[760px]:text-18">Promotions en cours</span>
          <h2 id="promos-titre" className="m-0 font-display text-[clamp(52px,16vw,68px)] leading-[.88] font-normal text-jaune min-[760px]:text-[clamp(80px,8vw,120px)]">
            Les bons plans du moment.
          </h2>
          <p className="m-0 max-w-[520px] text-16 leading-body min-[760px]:text-18">Copiez le code, collez-le au moment du paiement.</p>
        </div>
        <div data-stick="200" className="rotate-5 rounded-control border-2 border-creme bg-blanc px-2.5 pt-2.5 pb-10 shadow-[6px_6px_0_var(--cf-jaune)] max-[759px]:hidden">
          <div className="relative h-[280px]">
            <Image src="/photos/boisson-fond-jaune.jpg" alt="Jus local sur fond jaune" fill sizes="260px" className="object-cover" />
          </div>
        </div>
      </div>
      <div className="mx-auto mt-10 grid max-w-site gap-7 px-4 min-[760px]:mt-[72px] min-[760px]:grid-cols-2 min-[760px]:gap-x-12 min-[760px]:gap-y-0 min-[760px]:px-8">
        {promos.map((p, i) => (
          <div key={p.id} data-stick={decalages[i % 4]} className={cn(i % 2 === 1 && "min-[760px]:mt-14")}>
            <div className={cn("cf-contour-creme", i % 2 ? "rotate-1" : "-rotate-[1.5deg]")}>
              <div className="cf-coupon grid min-h-[230px] grid-cols-[minmax(0,1fr)_140px] rounded-card bg-blanc text-brun [--talon:140px] min-[760px]:grid-cols-[minmax(0,1fr)_200px] min-[760px]:[--talon:200px]">
                <div className="flex flex-col justify-center gap-3 py-6 pr-4 pl-5 min-[760px]:py-7 min-[760px]:pr-7 min-[760px]:pl-8">
                  <span className="font-label text-14 font-bold text-brun-80">Offre {String(i + 1).padStart(2, "0")}</span>
                  <span className="font-display text-[34px] leading-[.95] text-balance min-[760px]:text-42">{p.titre}</span>
                  <span className="text-[15px] leading-[1.45] text-brun-80">{p.condition}</span>
                </div>
                <div className="flex flex-col justify-center gap-2.5 border-l-[3px] border-dashed border-brun bg-jaune px-3 py-6 min-[760px]:px-5">
                  {p.code ? (
                    <>
                      <span className="font-label text-14 font-bold">Code</span>
                      <span className="font-label text-[17px] leading-[1.1] font-bold tracking-[.04em] break-all min-[760px]:text-[19px]">{p.code}</span>
                      <BoutonCopier code={p.code} />
                    </>
                  ) : (
                    <>
                      <span className="font-label text-14 font-bold">Sans code</span>
                      <span className="font-label text-[17px] leading-[1.1] font-bold min-[760px]:text-[19px]">Carte étudiante en main</span>
                      <Sticker tone="orange" tilt={-4} size="sm">
                        14 h à 17 h
                      </Sticker>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* S9 · Avis ------------------------------------------------------------------ */

const PHOTOS_AVIS = [
  ["/photos/gens-amis-table.jpg", "Des amis partagent un repas Crunchy Food"],
  ["/photos/gens-lunettes-croque.jpg", "Une cliente croque dans un burger"],
  ["/photos/gens-mur-orange.jpg", "Un client devant un mur orange"],
];
const ROTATIONS = ["-rotate-2", "rotate-[1.5deg]", "-rotate-1", "rotate-[2.5deg]", "-rotate-[2.5deg]", "rotate-1"];
const dateCourte = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function Avis({ avis }: { avis: Avis[] }) {
  const elements: React.ReactNode[] = [];
  avis.forEach((a, i) => {
    elements.push(
      <article key={a.id} className={cn("cf-contour-brun shrink-0 basis-[300px]", ROTATIONS[i % 6])}>
        <div className="cf-ticket flex flex-col gap-3 bg-blanc px-[22px] pt-[22px] pb-9 text-[15px] leading-normal text-brun">
          <div className="flex justify-between gap-2 border-b-2 border-dashed border-brun pb-2.5 font-label text-14 font-bold">
            <span>Crunchy Food</span>
            <span>Ticket n°{String(i + 1).padStart(2, "0")}</span>
          </div>
          {a.plat && <span className="font-label text-[19px] leading-[1.15] font-bold">1 × {a.plat}</span>}
          <Etoiles note={a.note} />
          <p className="m-0 text-pretty">{a.texte}</p>
          <div className="flex flex-col gap-0.5 border-t-2 border-dashed border-brun pt-2.5">
            <span className="font-label text-18 font-bold">{a.auteur_nom}</span>
            <span className="text-14 text-brun-80">
              {a.quartier ? `${a.quartier} · ` : ""}
              {dateCourte(a.created_at)}
            </span>
          </div>
        </div>
      </article>,
    );
    if (i % 2 === 0 && PHOTOS_AVIS[i / 2]) {
      const [src, alt] = PHOTOS_AVIS[i / 2];
      elements.push(
        <figure key={src} className="m-0 shrink-0 basis-[270px] rotate-3 rounded-control border-2 border-brun bg-blanc px-3 pt-3 pb-[52px] shadow-hard">
          <div className="relative h-[310px]">
            <Image src={src} alt={alt} fill sizes="250px" draggable={false} className="pointer-events-none object-cover" />
          </div>
        </figure>,
      );
    }
  });
  return (
    <>
      <div className="bg-creme">
        <CroqueeBas fond="bg-brun" />
      </div>
      <section aria-labelledby="avis-titre" className="relative overflow-hidden bg-creme pt-10 pb-14 min-[760px]:pt-[72px] min-[760px]:pb-[120px]">
        <div data-reveal="" className="mx-auto flex max-w-site flex-wrap items-end justify-between gap-6 px-4 min-[760px]:px-8">
          <div className="flex flex-col gap-4">
            <span className="font-label text-16 font-bold text-brun-80 min-[760px]:text-18">Avis clients</span>
            <h2 id="avis-titre" className="m-0 font-display text-[clamp(52px,16vw,68px)] leading-[.88] font-normal text-brun min-[760px]:text-[clamp(80px,8vw,120px)]">
              Ils ont croqué.
            </h2>
          </div>
          <div className="flex flex-col gap-2 text-brun min-[760px]:items-end">
            <div className="flex items-center gap-2.5">
              <span className="font-label text-42 leading-none font-bold">4,8/5</span>
              <Etoiles note={5} />
            </div>
            <span className="flex items-center gap-1.5 text-[15px] text-brun-80">
              sur 1 240 avis · glissez pour lire <ArrowsLeftRightIcon weight="bold" aria-hidden />
            </span>
          </div>
        </div>
        <BandeAvis className="mt-12 flex items-center gap-10 px-4 pt-6 pb-10 min-[760px]:px-[max(32px,calc((100vw-1280px)/2+32px))]">{elements}</BandeAvis>
      </section>
    </>
  );
}

/* S10 · Notre cuisine -------------------------------------------------------- */

export function NotreCuisine({ carte }: { carte: Carte }) {
  const quartier = carte.restaurant.adresse.split(",")[1]?.trim() ?? "Abidjan";
  return (
    <>
      <CroqueeBas fond="bg-creme" className="z-2 -mb-9 min-[760px]:-mb-11" />
      <section data-plx-sec="" aria-labelledby="cuisine-titre" className="relative overflow-hidden bg-brun max-[759px]:bg-creme max-[759px]:pb-4 min-[760px]:h-[110vh] min-[760px]:min-h-[680px]">
        <div className="relative h-[60vh] min-h-[340px] overflow-hidden min-[760px]:absolute min-[760px]:inset-x-0 min-[760px]:top-[-15%] min-[760px]:h-[130%]">
          <Image data-plx="" src="/photos/chef-assemblage.jpg" alt="Assemblage d'un burger en cuisine" fill sizes="100vw" className="object-cover will-change-transform" />
        </div>
        <div
          data-reveal=""
          className="relative mx-4 -mt-16 box-border flex flex-col gap-5 rounded-card border-2 border-brun bg-creme p-6 text-brun shadow-hard-lg min-[760px]:absolute min-[760px]:bottom-32 min-[760px]:left-[max(32px,calc((100vw-1280px)/2+32px))] min-[760px]:m-0 min-[760px]:w-[min(520px,calc(100%-64px))] min-[760px]:p-10"
        >
          <span className="font-label text-18 font-bold text-brun-80">Notre cuisine</span>
          <h2 id="cuisine-titre" className="m-0 font-display text-56 leading-[.88] font-normal min-[760px]:text-[96px]">
            Tout est fait ici.
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-18 leading-[1.45]">
            <li className="flex items-baseline gap-3">
              <StorefrontIcon size={20} weight="bold" aria-hidden className="shrink-0 translate-y-0.5" />
              Préparé sur place, à {quartier}.
            </li>
            <li className="flex items-baseline gap-3">
              <KnifeIcon size={20} weight="bold" aria-hidden className="shrink-0 translate-y-0.5" />
              Frites coupées chaque matin.
            </li>
            <li className="flex items-baseline gap-3">
              <CookingPotIcon size={20} weight="bold" aria-hidden className="shrink-0 translate-y-0.5" />
              Poulet mariné 12 heures, pané deux fois.
            </li>
          </ul>
          <Link href="/notre-histoire" className="inline-flex items-center gap-2 font-label text-[20px] font-bold text-brun underline decoration-jaune decoration-4 underline-offset-[5px] hover:text-orange">
            Notre histoire <ArrowRightIcon weight="bold" aria-hidden />
          </Link>
        </div>
        <div data-stick="0" className="absolute top-[120px] right-[max(32px,calc((100vw-1280px)/2+32px))] max-[759px]:top-6 max-[759px]:right-4">
          <Sticker tone="jaune" tilt={-5} size="lg">
            {carte.restaurant.temps_preparation_minutes} min en cuisine
          </Sticker>
        </div>
      </section>
    </>
  );
}

/* S11 · Appel final et pied de page ---------------------------------------- */

export function AppelFinal({ carte }: { carte: Carte }) {
  const r = carte.restaurant;
  const reseaux = r.reseaux as Record<string, string>;
  const tel = r.telephone.replace(/\s/g, "");
  const wa = (r.whatsapp ?? "").replace(/\D/g, "");
  const lienCls = "flex items-center gap-2.5 text-creme no-underline hover:text-jaune";
  return (
    <>
      <CroqueeHaut fond="bg-brun" className="z-2 -mt-9 min-[760px]:-mt-11" />
      <section id="contact" aria-labelledby="faim" className="relative overflow-hidden bg-brun pt-12 text-creme min-[760px]:pt-[72px]">
        <div className="mx-auto grid max-w-site items-center gap-12 px-4 min-[760px]:grid-cols-[minmax(0,1fr)_340px] min-[760px]:px-8">
          <div data-reveal="" className="flex flex-col gap-7">
            <h2 id="faim" className="m-0 font-display text-[clamp(72px,22vw,96px)] leading-[.88] font-normal text-jaune min-[760px]:text-[clamp(120px,12vw,180px)]">
              T&apos;as faim ?
            </h2>
            <p className="m-0 max-w-[540px] text-18 leading-normal min-[760px]:text-[20px]">
              On cuisine jusqu&apos;à 23 h en semaine, jusqu&apos;à 1 h le vendredi et le samedi.
            </p>
            <div className="flex flex-wrap items-center gap-8">
              <BoutonCommander size="lg" moto className="shadow-[4px_4px_0_var(--cf-creme)]">
                Commander
              </BoutonCommander>
              <a href={`tel:${tel}`} className="font-label text-24 font-bold text-creme underline decoration-jaune decoration-4 underline-offset-4 hover:decoration-orange">
                {r.telephone}
              </a>
            </div>
          </div>
          <div className="relative size-[320px] justify-self-end max-[759px]:mx-auto max-[759px]:size-[240px] max-[759px]:justify-self-center">
            <div data-wave="" className="size-[300px] origin-[50%_100%] overflow-hidden rounded-full border-[6px] border-creme bg-creme shadow-[8px_8px_0_var(--cf-jaune)] max-[759px]:size-[220px]">
              <ChefAvatar size={288} />
            </div>
            <div data-stick="400" className="absolute top-1 -right-6">
              <Sticker tone="jaune" tilt={8} size="lg">
                Coucou !
              </Sticker>
            </div>
          </div>
        </div>

        <footer className="mx-auto mt-16 grid max-w-site gap-10 border-t-2 border-creme px-4 pt-12 text-16 leading-normal min-[760px]:mt-28 min-[760px]:grid-cols-[1.1fr_1.2fr_1fr_1.2fr_1fr] min-[760px]:px-8">
          <div className="flex flex-col gap-3">
            <span className="font-label text-[20px] font-bold text-jaune">Contact</span>
            <a href={`tel:${tel}`} className={lienCls}>
              <PhoneIcon size={20} weight="bold" aria-hidden />
              {r.telephone}
            </a>
            {wa && (
              <a href={`https://wa.me/${wa}`} className={lienCls}>
                {/* eslint-disable-next-line @next/next/no-img-element -- logo Simple Icons (réseaux) */}
                <img src="https://cdn.simpleicons.org/whatsapp/FFF8EC" alt="WhatsApp" width={20} height={20} className="block" />
                {r.whatsapp}
              </a>
            )}
            {r.email && (
              <a href={`mailto:${r.email}`} className={lienCls}>
                <EnvelopeSimpleIcon size={20} weight="bold" aria-hidden />
                {r.email}
              </a>
            )}
          </div>
          <div className="flex flex-col gap-3">
            <span className="font-label text-[20px] font-bold text-jaune">Horaires</span>
            {[
              ["Lundi au jeudi", 1],
              ["Vendredi et samedi", 5],
              ["Dimanche", 0],
            ].map(([l, j], i, t) => {
              const h = carte.horaires.find((x) => x.jour === j);
              return (
                <div key={l} className={cn("flex justify-between gap-3", i < t.length - 1 && "border-b-2 border-dotted border-creme pb-1.5")}>
                  <span>{l}</span>
                  <span className="font-label font-bold">{h ? `${heureLisible(h.ouverture)} à ${heureLisible(h.fermeture)}` : "Fermé"}</span>
                </div>
              );
            })}
          </div>
          <div className="flex flex-col gap-3">
            <span className="font-label text-[20px] font-bold text-jaune">Adresse</span>
            <span>{r.adresse}</span>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.adresse)}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 font-label font-bold text-creme underline decoration-jaune decoration-[3px] hover:text-jaune"
            >
              <MapPinIcon weight="bold" aria-hidden />
              Itinéraire
            </a>
          </div>
          <div className="flex flex-col gap-3">
            <span className="font-label text-[20px] font-bold text-jaune">Paiement</span>
            <div className="flex flex-wrap gap-2">
              {Object.values(LOGOS_PAIEMENT)
                .flat()
                .map((l) => (
                  <span key={l.src} className="flex h-10 items-center rounded-control border-2 border-creme bg-blanc px-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- logos vectoriels de petite taille */}
                    <img src={l.src} alt={l.alt} width={l.largeur} height={l.hauteur} className={cn("block w-auto", l.carre ? "h-8" : "h-6")} />
                  </span>
                ))}
              <span className="flex h-10 items-center rounded-control border-2 border-creme px-2.5 font-label text-[15px] font-bold">Espèces à la livraison</span>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <span className="font-label text-[20px] font-bold text-jaune">Réseaux</span>
            {reseaux.instagram && (
              <a href={`https://instagram.com/${reseaux.instagram.replace("@", "")}`} className={lienCls}>
                <InstagramLogoIcon size={20} weight="bold" aria-hidden />
                {reseaux.instagram}
              </a>
            )}
            {reseaux.facebook && (
              <a href="https://facebook.com" className={lienCls}>
                <FacebookLogoIcon size={20} weight="bold" aria-hidden />
                {reseaux.facebook}
              </a>
            )}
            {reseaux.tiktok && (
              <a href={`https://tiktok.com/${reseaux.tiktok}`} className={lienCls}>
                <TiktokLogoIcon size={20} weight="bold" aria-hidden />
                {reseaux.tiktok}
              </a>
            )}
          </div>
        </footer>
        <div className="mx-auto mt-10 max-w-site px-4 text-14 min-[760px]:px-8">© 2026 Crunchy Food · Abidjan</div>
        <div aria-label="Crunchy Food" className="mt-12 flex h-[11vw] justify-center overflow-hidden">
          <div className="flex font-display text-[18.5vw] leading-[.8] whitespace-nowrap text-jaune">
            {[..."Crunchy Food"].map((l, i) =>
              l === " " ? (
                <span key={i} className="inline-block w-[.22em]" />
              ) : (
                <span key={i} aria-hidden className="inline-block transition-transform duration-[420ms] ease-[cubic-bezier(.34,1.56,.64,1)] hover:-translate-y-[22%] hover:-rotate-4">
                  {l}
                </span>
              ),
            )}
          </div>
        </div>
      </section>
    </>
  );
}
