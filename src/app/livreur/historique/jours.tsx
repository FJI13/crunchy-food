"use client";

import { useState } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";
import { numeroCommande } from "@/lib/equipe/commandes";
import { cn, formatFCFA } from "@/lib/utils";

export type Jour = { jour: string; libelle: string; especes: number; courses: { numero: number; zone: string; paiement: string }[] };

/** Un jour par ligne ; on déplie pour voir ses courses (jour sans course : non dépliable). */
export function JoursHistorique({ jours }: { jours: Jour[] }) {
  const [ouvert, setOuvert] = useState<string | null>(jours.find((j) => j.courses.length)?.jour ?? null);
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {jours.map((j) => {
        const n = j.courses.length;
        const deplie = ouvert === j.jour && n > 0;
        return (
          <li key={j.jour} className="overflow-hidden rounded-card border-2 border-brun bg-blanc">
            <button
              type="button"
              aria-expanded={deplie}
              disabled={!n}
              onClick={() => setOuvert(deplie ? null : j.jour)}
              className="flex min-h-16 w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-3 text-left text-brun disabled:cursor-default disabled:opacity-60"
            >
              <span className="flex flex-1 flex-col">
                <span className="font-label text-18 font-bold">{j.libelle}</span>
                <span className="text-16">{n ? `${n} course${n > 1 ? "s" : ""}` : "Aucune course"}</span>
              </span>
              {j.especes > 0 && <span className="font-label text-18 font-bold">{formatFCFA(j.especes)}</span>}
              {n > 0 && <CaretDownIcon size={22} weight="bold" className={cn("shrink-0 transition-transform", deplie && "rotate-180")} aria-hidden />}
            </button>
            {deplie && (
              <ul className="m-0 flex list-none flex-col border-t-2 border-creme-fonce p-0">
                {j.courses.map((c) => (
                  <li key={c.numero} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-2.5 border-b-2 border-creme-fonce px-4 py-2.5 text-16 last:border-b-0">
                    <strong className="font-label">{numeroCommande(c.numero)}</strong>
                    <span className="truncate">{c.zone}</span>
                    <span>{c.paiement}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
