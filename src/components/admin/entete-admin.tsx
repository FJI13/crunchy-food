"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/forms";
import { basculerFermeture } from "@/app/admin/actions";
import { statutHoraires } from "@/lib/carte/horaires";
import type { Horaire } from "@/lib/carte/types";
import { useMaintenant } from "@/lib/use-maintenant";
import { cn } from "@/lib/utils";
import { Cloche } from "./cloche";

type Props = { peutFermer: boolean; fermetureTemporaire: boolean; horaires: Horaire[] };

export function EnteteAdmin({ peutFermer, fermetureTemporaire, horaires }: Props) {
  const router = useRouter();
  const maintenant = useMaintenant();
  const [enCours, demarrer] = useTransition();
  const [ferme, setFerme] = useState(fermetureTemporaire);
  const [erreur, setErreur] = useState("");
  // Changé ailleurs (page Paramètres) : on suit la valeur du serveur après rafraîchissement.
  const [source, setSource] = useState(fermetureTemporaire);
  if (source !== fermetureTemporaire) {
    setSource(fermetureTemporaire);
    setFerme(fermetureTemporaire);
  }

  const horaire = maintenant ? statutHoraires(horaires, false, maintenant) : null;
  const ouvert = !ferme && (horaire?.ouvert ?? true);
  const libelle = ferme ? "Restaurant fermé" : horaire && !horaire.ouvert ? "Hors horaires" : "Restaurant ouvert";

  const changer = (accepter: boolean) => {
    setErreur("");
    setFerme(!accepter);
    demarrer(async () => {
      const r = await basculerFermeture(!accepter);
      if (!r.ok) {
        setFerme(accepter);
        setErreur(r.message);
      }
      router.refresh();
    });
  };

  return (
    <header className="sticky top-0 z-40 box-border flex h-[68px] items-center gap-4 border-b-2 border-brun bg-creme px-4 min-[760px]:px-6">
      <span className="flex-1" />
      {erreur && (
        <span role="alert" className="font-label text-16 font-bold text-erreur">
          {erreur}
        </span>
      )}
      <div
        className={cn(
          "box-border flex h-11 items-center rounded-control border-2 border-brun px-3 font-label text-16 font-bold whitespace-nowrap",
          ouvert ? "bg-blanc text-brun" : "bg-brun text-creme",
        )}
      >
        <Switch
          checked={!ferme}
          onCheckedChange={changer}
          disabled={!peutFermer || enCours}
          label={libelle}
          aria-describedby={peutFermer ? undefined : "fermeture-reservee"}
          className="font-label font-bold"
        />
        {!peutFermer && (
          <span id="fermeture-reservee" className="sr-only">
            Réservé au gérant et à l&apos;administrateur
          </span>
        )}
      </div>
      <Cloche />
    </header>
  );
}
