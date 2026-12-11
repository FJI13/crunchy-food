"use client";

import { Dialog as RDialog } from "radix-ui";
import { useRetourFocus } from "@/lib/use-retour-focus";
import { cn } from "@/lib/utils";

type TiroirProps = {
  ouvert: boolean;
  onFermer: () => void;
  /** Nom accessible du panneau. */
  titre: string;
  largeur?: number;
  children: React.ReactNode;
  className?: string;
};

/**
 * Panneau latéral des maquettes (fiche produit, panier) : de la droite sur desktop,
 * plein écran depuis le bas sur mobile, voile brun 70 %. Focus piégé, Échap pour fermer.
 */
export function Tiroir({ ouvert, onFermer, titre, largeur = 480, children, className }: TiroirProps) {
  const focus = useRetourFocus();
  return (
    <RDialog.Root open={ouvert} onOpenChange={(o) => !o && onFermer()}>
      <RDialog.Portal>
        <RDialog.Overlay className="cf-voile fixed inset-0 z-80 bg-brun/70" />
        <RDialog.Content
          {...focus}
          aria-describedby={undefined}
          className={cn(
            "cf-tiroir fixed inset-y-0 right-0 z-81 flex w-full flex-col border-brun bg-creme text-brun min-[760px]:border-l-2",
            className,
          )}
          style={{ maxWidth: `min(${largeur}px, 100vw)` }}
        >
          <RDialog.Title className="sr-only">{titre}</RDialog.Title>
          {children}
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}

export const FermerTiroir = RDialog.Close;
