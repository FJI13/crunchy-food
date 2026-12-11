import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, HamburgerIcon, HouseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { getCarte } from "@/lib/data/carte";
import { HAUTEUR_ENTETE } from "@/components/site/constantes";
import { ImageProduit } from "@/components/site/image-produit";
import { Pied } from "@/components/site/pied";
import { Button } from "@/components/ui/button";
import { Sticker } from "@/components/ui/display";
import { formatFCFA } from "@/lib/utils";

export const metadata: Metadata = { title: "Page introuvable" };

// Maquette design/zip/Pages.dc.html (page « 404 »).
const SIGNATURES = ["crunchy-chef", "bucket-8", "tacos-xl-poulet"];

export default async function PageIntrouvable() {
  const carte = await getCarte();
  const signatures = SIGNATURES.map((id) => carte.produits.find((p) => p.id === id && p.actif)).filter((p) => !!p);

  return (
    <main id="contenu" className={`overflow-x-clip bg-creme text-brun ${HAUTEUR_ENTETE}`}>
      <div className="mx-auto box-border grid min-h-[calc(100dvh-140px)] max-w-site items-center gap-6 px-4 pt-8 pb-16 min-[760px]:grid-cols-2 min-[760px]:gap-14 min-[760px]:px-8 min-[760px]:pt-16 min-[760px]:pb-28">
        <div className="relative size-[260px] justify-self-center min-[760px]:size-[400px]">
          <div className="absolute inset-0 overflow-hidden rounded-full border-4 border-brun bg-jaune shadow-hard-lg">
            <Image src="/marque/chef-avatar-512.png" alt="Le Chef Crunchy" fill sizes="(min-width: 760px) 400px, 260px" priority />
          </div>
          <div className="absolute -right-[6%] -bottom-[4%] w-[58%] rotate-[172deg] overflow-hidden rounded-control border-[3px] border-brun bg-creme-fonce shadow-[-4px_-4px_0_var(--cf-brun)] motion-safe:animate-[cf-carte-oscille_2.4s_ease-in-out_infinite]">
            <svg viewBox="0 0 200 130" aria-hidden className="block h-auto w-full">
              <path d="M -10 95 C 40 80 80 105 120 88 C 150 76 175 84 210 70" fill="none" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" />
              <path d="M 70 -10 C 76 40 66 80 80 140" fill="none" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" />
              <path d="M 30 40 C 70 20 120 30 160 50" fill="none" stroke="#3A1D0D" strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" />
              <circle cx={160} cy={50} r={9} fill="#E85D04" stroke="#3A1D0D" strokeWidth={2.5} />
              <text x={16} y={24} className="font-display" fontSize={22} fill="#3A1D0D">
                Abidjan
              </text>
            </svg>
          </div>
          <div className="absolute top-[6%] -left-[4%]">
            <Sticker tone="orange" tilt={-6} size="lg">
              404
            </Sticker>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <h1 className="m-0 font-display text-[64px] leading-[.86] font-normal text-balance min-[760px]:text-[clamp(88px,9vw,133px)]">
            Ce plat n&apos;est pas au menu.
          </h1>
          <p className="m-0 max-w-[460px] text-17 leading-normal min-[760px]:text-[20px]">
            La page que vous cherchez n&apos;existe pas, ou elle a changé d&apos;adresse. Même le chef tient sa carte à l&apos;envers.
          </p>
          <Form
            action="/carte"
            role="search"
            className="box-border flex h-14 max-w-[480px] items-center gap-2.5 rounded-control border-2 border-brun bg-blanc pr-1.5 pl-4 shadow-hard"
          >
            <MagnifyingGlassIcon size={22} weight="bold" className="shrink-0" aria-hidden />
            <input
              type="search"
              name="q"
              aria-label="Rechercher un plat"
              placeholder="Burger, poulet, tacos…"
              maxLength={80}
              className="h-full min-w-0 flex-1 border-0 bg-transparent font-body text-17 text-brun outline-0"
            />
            <button
              type="submit"
              aria-label="Rechercher"
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-jaune p-0 text-brun"
            >
              <ArrowRightIcon size={20} weight="bold" aria-hidden />
            </button>
          </Form>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/carte">
                <HamburgerIcon size={24} weight="bold" aria-hidden />
                Voir la carte
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/">
                <HouseIcon size={24} weight="bold" aria-hidden />
                Retour à l&apos;accueil
              </Link>
            </Button>
          </div>
        </div>

        {signatures.length > 0 && (
          <section aria-labelledby="signatures-404" className="col-span-full flex flex-col gap-4 border-t-2 border-dotted border-brun pt-6">
            <h2 id="signatures-404" className="m-0 font-label text-24 font-bold">
              Ou goûtez plutôt nos signatures
            </h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-5">
              {signatures.map((p) => (
                <Link
                  key={p.id}
                  href={`/carte?q=${encodeURIComponent(p.nom)}`}
                  className="cf-press grid grid-cols-[96px_minmax(0,1fr)] items-center gap-3.5 rounded-card border-2 border-brun bg-blanc p-2.5 text-brun no-underline hover:text-brun"
                >
                  <span className="relative block size-24 overflow-hidden rounded-[12px] border-2 border-brun bg-jaune">
                    <ImageProduit produit={p} fill sizes="96px" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-label text-[19px] leading-[1.15] font-bold">{p.nom}</span>
                    <span className="line-clamp-2 text-[15px] leading-[1.4] text-brun-80">{p.description}</span>
                    <span className="font-label text-18 font-bold">{formatFCFA(p.prix)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <Pied restaurant={carte.restaurant} />
    </main>
  );
}
