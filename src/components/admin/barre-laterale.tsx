"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartBarIcon,
  ChatCircleTextIcon,
  CreditCardIcon,
  EnvelopeSimpleIcon,
  GearSixIcon,
  HamburgerIcon,
  IdentificationBadgeIcon,
  ListBulletsIcon,
  MopedIcon,
  ReceiptIcon,
  SealPercentIcon,
  SignOutIcon,
  SquaresFourIcon,
  UsersIcon,
  type Icon,
} from "@phosphor-icons/react";
import { ChefAvatar } from "@/components/ui/brand";
import { deconnecterEquipe } from "@/app/admin/actions";
import { ORDRE_PAGES, PAGES_ADMIN, peutVoir, ROLES_LIBELLES, type PageAdmin, type RoleEquipe } from "@/lib/equipe/droits";
import { cn } from "@/lib/utils";
import { estPayee } from "@/lib/equipe/commandes";
import { useCommandesAdmin } from "./veille-commandes";

const ICONES: Record<PageAdmin, Icon> = {
  dashboard: SquaresFourIcon,
  commandes: ReceiptIcon,
  produits: HamburgerIcon,
  categories: ListBulletsIcon,
  promos: SealPercentIcon,
  livraison: MopedIcon,
  clients: UsersIcon,
  messages: EnvelopeSimpleIcon,
  avis: ChatCircleTextIcon,
  paiements: CreditCardIcon,
  rapports: ChartBarIcon,
  parametres: GearSixIcon,
  personnel: IdentificationBadgeIcon,
};

function initiales(prenom: string | null, nom: string | null) {
  const mots = [prenom, nom].filter(Boolean).join(" ").trim().split(/\s+/);
  return (mots.length > 1 ? mots[0][0] + mots[mots.length - 1][0] : (mots[0] ?? "?").slice(0, 2)).toUpperCase();
}

type Props = { role: RoleEquipe; prenom: string | null; nom: string | null; aTraiter?: Partial<Record<PageAdmin, number>> };

export function BarreLaterale({ role, prenom, nom, aTraiter = {} }: Props) {
  const chemin = usePathname();
  const enAttente = useCommandesAdmin((s) => s.commandes.filter((c) => c.statut === "nouvelle" && estPayee(c)).length);
  const compteurs: Partial<Record<PageAdmin, number>> = { ...aTraiter, commandes: enAttente };
  const pages = ORDRE_PAGES.filter((p) => peutVoir(role, p));
  const nomComplet = [prenom, nom].filter(Boolean).join(" ") || "Équipe";

  return (
    <aside className="sticky top-0 box-border flex h-dvh flex-col gap-1.5 overflow-y-auto border-r-2 border-brun bg-blanc px-3 py-4">
      <div className="mb-1.5 flex justify-center border-b-2 border-creme-fonce pb-3 min-[1200px]:flex-col min-[1200px]:items-start min-[1200px]:gap-1 min-[1200px]:px-1.5 min-[1200px]:pb-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel */}
        <img src="/marque/logo-texte-ligne.svg" alt="Crunchy Food" className="hidden h-[30px] w-auto min-[1200px]:block" />
        <span className="hidden font-label text-14 font-bold text-brun-80 min-[1200px]:block">Administration</span>
        <span className="flex size-11 items-center justify-center overflow-hidden rounded-full border-2 border-brun bg-jaune min-[1200px]:hidden">
          <ChefAvatar size={40} />
        </span>
      </div>

      <nav aria-label="Administration" className="flex flex-1 flex-col gap-1">
        {pages.map((p) => {
          const def = PAGES_ADMIN[p];
          const actif = p === "dashboard" ? chemin === def.chemin : chemin === def.chemin || chemin.startsWith(def.chemin + "/");
          const Glyphe = ICONES[p];
          const n = compteurs[p] ?? 0;
          return (
            <Link
              key={p}
              href={def.chemin}
              // Pas de préchargement : chaque page admin est dynamique (session + base) ; précharger
              // les 13 liens à chaque affichage lançait 13 rendus serveur en parallèle.
              prefetch={false}
              aria-current={actif ? "page" : undefined}
              title={def.titre}
              className={cn(
                "relative flex min-h-[42px] items-center justify-center gap-2.5 rounded-control border-2 px-2.5 font-label text-16 font-bold whitespace-nowrap text-brun no-underline min-[1200px]:justify-start",
                actif ? "border-brun bg-jaune shadow-hard-sm" : "border-transparent hover:bg-creme-fonce",
              )}
            >
              <Glyphe size={20} weight={actif ? "fill" : "bold"} className="shrink-0" aria-hidden />
              <span className="sr-only min-[1200px]:not-sr-only min-[1200px]:flex-1">{def.titre}</span>
              {n > 0 && (
                <span className="absolute -top-2 -right-2 box-border h-[22px] min-w-[22px] rounded-pill bg-orange px-1.5 text-center text-14 leading-[22px] text-blanc min-[1200px]:static">
                  {n}
                  <span className="sr-only"> en attente</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center justify-center gap-2.5 border-t-2 border-creme-fonce pt-3">
        <span
          aria-hidden
          className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-brun font-label text-16 font-bold text-creme min-[1200px]:flex"
        >
          {initiales(prenom, nom)}
        </span>
        <span className="hidden min-w-0 flex-1 flex-col min-[1200px]:flex">
          <span className="truncate font-label text-16 font-bold">{nomComplet}</span>
          <span className="text-14 text-brun-80">{ROLES_LIBELLES[role]}</span>
        </span>
        <form action={deconnecterEquipe}>
          <button
            type="submit"
            aria-label="Se déconnecter"
            title="Se déconnecter"
            className="flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun hover:bg-creme-fonce min-[1200px]:size-9"
          >
            <SignOutIcon size={18} weight="bold" aria-hidden />
          </button>
        </form>
      </div>
    </aside>
  );
}
