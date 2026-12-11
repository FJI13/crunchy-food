"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListIcon, MopedIcon, ShoppingBagIcon, UserIcon, XIcon } from "@phosphor-icons/react";
import { Dialog as RDialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { cn, formatFCFA } from "@/lib/utils";
import { statutHoraires } from "@/lib/carte/horaires";
import { useMaintenant } from "@/lib/use-maintenant";
import { useUi } from "@/stores/panier";
import { useCarte, useTotaux } from "./carte-provider";
import { LIENS } from "./constantes";
import { useSession } from "./session";

function Bandeau() {
  const { horaires, restaurant, zones } = useCarte();
  const maintenant = useMaintenant();
  const statut = maintenant ? statutHoraires(horaires, restaurant.fermeture_temporaire, maintenant) : null;
  const z = zones.find((x) => x.active);
  const delai = z ? Math.round((z.delai_min + z.delai_max) / 2) : null;

  return (
    <div className="flex h-8 items-center justify-center gap-2 overflow-hidden bg-brun px-3 text-14 whitespace-nowrap text-creme min-[760px]:h-10 min-[760px]:gap-3">
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full border-2 border-creme min-[760px]:size-2.5",
          statut ? (statut.ouvert ? "bg-succes" : "bg-erreur") : "bg-brun-80",
        )}
      />
      <span className="overflow-hidden text-ellipsis" role="status">
        {statut ? (
          <>
            <strong className="font-semibold">{statut.libelle}</strong>
            {statut.ouvert && z && delai ? (
              <>
                <span className="min-[760px]:hidden"> · Livré en {delai} min à {z.nom.replace("Cocody ", "")}</span>
                <span className="max-[759px]:hidden"> · Livraison en {delai} min à {z.nom}</span>
              </>
            ) : restaurant.fermeture_temporaire && restaurant.message_fermeture ? (
              // Message saisi dans Administration > Paramètres.
              ` · ${restaurant.message_fermeture}`
            ) : (
              " · Commandez dès maintenant"
            )}
          </>
        ) : (
          <span className="opacity-0">Horaires</span>
        )}
      </span>
    </div>
  );
}

function BoutonPanier({ compact }: { compact?: boolean }) {
  const { nombre, sousTotal } = useTotaux();
  const ouvrirPanier = useUi((s) => s.ouvrirPanier);
  return (
    <button
      type="button"
      data-cart=""
      onClick={ouvrirPanier}
      aria-label={nombre ? `Ouvrir le panier, ${nombre} article${nombre > 1 ? "s" : ""}, ${formatFCFA(sousTotal)}` : "Ouvrir le panier"}
      className={cn(
        "cf-press-sm relative flex shrink-0 cursor-pointer items-center rounded-control border-2 border-brun bg-blanc text-brun",
        compact ? "h-11 gap-1.5 px-2.5" : "h-12 gap-2.5 px-4",
      )}
    >
      <ShoppingBagIcon size={compact ? 22 : 24} weight="bold" aria-hidden />
      {(nombre > 0 || !compact) && (
        <span className={cn("font-label font-bold whitespace-nowrap", compact ? "text-16" : "text-18")}>
          {nombre ? formatFCFA(sousTotal) : "Panier"}
        </span>
      )}
      {
        <span
          data-cart-badge=""
          aria-hidden
          className={cn(
            "absolute box-border rounded-pill border-2 border-brun bg-orange text-center font-label font-bold text-creme",
            compact
              ? "-top-[9px] -right-[9px] h-[22px] min-w-[22px] px-[5px] text-[13px] leading-[18px]"
              : "-top-2.5 -right-2.5 h-6 min-w-6 px-1.5 text-14 leading-5",
          )}
        >
          {nombre}
        </span>
      }
    </button>
  );
}

function BoutonCompte() {
  const connecte = useSession((s) => s.etat === "connecte");
  const prenom = useSession((s) => s.profil?.prenom);
  return (
    <Link
      href={connecte ? "/compte" : "/connexion"}
      aria-label={connecte ? `Mon compte${prenom ? `, ${prenom}` : ""}` : "Se connecter"}
      title={connecte ? "Mon compte" : "Se connecter"}
      className={cn(
        "cf-press-sm flex size-12 shrink-0 items-center justify-center rounded-control border-2 border-brun text-brun hover:text-brun",
        connecte ? "bg-jaune" : "bg-blanc",
      )}
    >
      <UserIcon size={24} weight={connecte ? "fill" : "bold"} aria-hidden />
    </Link>
  );
}

function MenuMobile() {
  const [ouvert, setOuvert] = useState(false);
  const ouvrirPanier = useUi((s) => s.ouvrirPanier);
  const connecte = useSession((s) => s.etat === "connecte");
  return (
    <RDialog.Root open={ouvert} onOpenChange={setOuvert}>
      <RDialog.Trigger asChild>
        <button
          type="button"
          aria-label="Ouvrir le menu"
          className="cf-press-sm flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-jaune p-0 text-brun"
        >
          <ListIcon size={24} weight="bold" aria-hidden />
        </button>
      </RDialog.Trigger>
      <RDialog.Portal>
        <RDialog.Content
          aria-describedby={undefined}
          className="cf-voile fixed inset-0 z-95 box-border flex flex-col overflow-y-auto bg-jaune px-4 pb-6 text-brun"
        >
          <RDialog.Title className="sr-only">Menu</RDialog.Title>
          <div className="flex h-[92px] shrink-0 items-center justify-between">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel */}
            <img src="/marque/logo-texte-ligne.svg" alt="Crunchy Food" className="h-7 w-auto" />
            <RDialog.Close
              aria-label="Fermer le menu"
              className="cf-press-sm flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc p-0 text-brun"
            >
              <XIcon size={24} weight="bold" aria-hidden />
            </RDialog.Close>
          </div>
          <nav aria-label="Menu principal" className="flex flex-1 flex-col justify-center">
            {LIENS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOuvert(false)}
                className="border-b-2 border-brun py-1 font-display text-[clamp(52px,15vw,68px)] leading-[1.05] text-brun no-underline"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <Link
            href={connecte ? "/compte" : "/connexion"}
            onClick={() => setOuvert(false)}
            className="mt-4 flex min-h-12 items-center gap-2.5 font-label text-[22px] font-bold text-brun no-underline"
          >
            <UserIcon size={26} weight={connecte ? "fill" : "bold"} aria-hidden />
            {connecte ? "Mon compte" : "Se connecter"}
          </Link>
          <div className="mt-4">
            <Button
              variant="secondary"
              size="lg"
              icon={MopedIcon}
              fullWidth
              onClick={() => {
                setOuvert(false);
                ouvrirPanier();
              }}
            >
              Commander
            </Button>
          </div>
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}

export function Entete() {
  const chemin = usePathname();
  const ouvrirPanier = useUi((s) => s.ouvrirPanier);
  const actif = (href: string) => (href === "/" ? chemin === "/" : chemin.startsWith(href));

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <Bandeau />

      {/* Desktop */}
      <nav aria-label="Navigation principale" className="h-[72px] border-b-2 border-brun bg-creme transition-[height] duration-200 ease-out max-[759px]:hidden">
        <div className="mx-auto flex h-full max-w-[1376px] items-center gap-12 px-8">
          <Link href="/" className="flex shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel */}
            <img src="/marque/logo-texte-ligne.svg" alt="Crunchy Food" className="block h-10 w-auto" />
          </Link>
          <div className="flex min-w-0 flex-1 gap-8 overflow-hidden font-label text-[20px] whitespace-nowrap">
            {LIENS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={actif(l.href) ? "page" : undefined}
                className={cn(
                  "text-brun hover:text-orange",
                  actif(l.href)
                    ? "underline decoration-jaune decoration-4 underline-offset-[6px]"
                    : "no-underline",
                )}
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <BoutonCompte />
            <BoutonPanier />
            <Button icon={MopedIcon} onClick={ouvrirPanier}>
              Commander
            </Button>
          </div>
        </div>
      </nav>

      {/* Mobile */}
      <nav
        aria-label="Navigation principale"
        className="box-border flex h-[60px] items-center gap-2.5 border-b-2 border-brun bg-creme pr-3 pl-4 min-[760px]:hidden"
      >
        <Link href="/" className="flex min-h-11 min-w-0 shrink items-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel */}
          <img src="/marque/logo-texte-ligne.svg" alt="Crunchy Food" className="block h-7 w-auto max-w-full" />
        </Link>
        <span className="flex-1" />
        <BoutonPanier compact />
        <MenuMobile />
      </nav>
    </header>
  );
}
