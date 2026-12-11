"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PERIODES, type Periode } from "@/lib/equipe/periodes";
import { cn } from "@/lib/utils";

/** Période du rapport dans l'adresse (?periode=30j ou ?periode=libre&debut=…&fin=…) : lien partageable. */
export function ChoixPeriode({ periode, debut, fin }: { periode: Periode; debut: string; fin: string }) {
  const router = useRouter();
  const chemin = usePathname();
  const [d, setD] = useState(debut);
  const [f, setF] = useState(fin);
  const [erreur, setErreur] = useState("");
  // Période changée par un bouton : les dates suivent.
  const [source, setSource] = useState(`${debut}|${fin}`);
  if (source !== `${debut}|${fin}`) {
    setSource(`${debut}|${fin}`);
    setD(debut);
    setF(fin);
  }
  const aller = (q: string) => router.push(`${chemin}?${q}`, { scroll: false });

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div role="radiogroup" aria-label="Période" className="flex flex-wrap gap-2">
        {(Object.keys(PERIODES) as (keyof typeof PERIODES)[]).map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={periode === p}
            onClick={() => aller(`periode=${p}`)}
            className={cn(
              "min-h-11 cursor-pointer rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold text-brun",
              periode === p ? "bg-jaune" : "bg-blanc",
            )}
          >
            {PERIODES[p]}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!d || !f || d > f) return setErreur("La fin doit suivre le début.");
          setErreur("");
          aller(`periode=libre&debut=${d}&fin=${f}`);
        }}
        className={cn("flex flex-wrap items-end gap-2 rounded-control p-1", periode === "libre" && "bg-jaune")}
      >
        <label className="flex flex-col gap-1">
          <span className="font-label text-14 font-bold">Du</span>
          <input type="date" value={d} onChange={(e) => setD(e.target.value)} className="h-11 rounded-control border-2 border-brun bg-blanc px-2 font-body text-16 text-brun" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-14 font-bold">Au</span>
          <input type="date" value={f} onChange={(e) => setF(e.target.value)} className="h-11 rounded-control border-2 border-brun bg-blanc px-2 font-body text-16 text-brun" />
        </label>
        <button type="submit" className="min-h-11 cursor-pointer rounded-control border-2 border-brun bg-blanc px-3.5 font-label text-16 font-bold text-brun">
          Afficher
        </button>
        {erreur && (
          <span role="alert" className="w-full text-14 text-erreur">
            {erreur}
          </span>
        )}
      </form>
    </div>
  );
}
