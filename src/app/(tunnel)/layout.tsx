import Link from "next/link";
import { ArrowLeftIcon, LockSimpleIcon } from "@phosphor-icons/react/ssr";
import { getCarte } from "@/lib/data/carte";
import { CarteProvider } from "@/components/site/carte-provider";
import { SessionSync } from "@/components/site/session";

/** Tunnel de commande : en-tête réduit (retour, logo, « Commande sécurisée », aide), pas de navigation. */
export default async function TunnelLayout({ children }: LayoutProps<"/">) {
  const carte = await getCarte();
  const tel = carte.restaurant.telephone;
  return (
    <CarteProvider carte={carte}>
      <SessionSync />
      <header className="sticky top-0 z-50 border-b-2 border-brun bg-creme">
        <div className="mx-auto box-border flex h-16 max-w-site items-center gap-4 px-3 text-brun min-[760px]:h-[76px] min-[760px]:px-8">
          <Link
            href="/carte"
            aria-label="Retour à la carte"
            className="flex size-11 shrink-0 items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun"
          >
            <ArrowLeftIcon size={22} weight="bold" aria-hidden />
          </Link>
          <Link href="/" className="flex min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel */}
            <img
              src="/marque/logo-texte-ligne.svg"
              alt="Crunchy Food"
              className="block h-6 w-auto max-w-full min-[760px]:h-[34px]"
            />
          </Link>
          <span className="flex-1" />
          <span className="flex items-center gap-2 font-label text-16 font-bold whitespace-nowrap">
            <LockSimpleIcon size={18} weight="bold" aria-hidden />
            <span className="min-[760px]:hidden">Sécurisé</span>
            <span className="max-[759px]:hidden">Commande sécurisée</span>
          </span>
          <a href={`tel:${tel.replace(/\s/g, "")}`} className="text-16 whitespace-nowrap max-[759px]:hidden">
            Besoin d&apos;aide ? <strong className="font-label">{tel}</strong>
          </a>
        </div>
      </header>
      {children}
    </CarteProvider>
  );
}
