"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChatCircleTextIcon, EyeIcon, EyeSlashIcon, PepperIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/display";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { useTic } from "@/components/admin/use-tic";
import { numeroCommande, quand } from "@/lib/equipe/commandes";
import { cn } from "@/lib/utils";
import { modererAvis } from "../messages/actions";

type Avis = {
  id: string;
  auteur_nom: string;
  quartier: string | null;
  plat: string | null;
  note: number;
  texte: string | null;
  publie: boolean;
  created_at: string;
  numero: number | null;
};
const FILTRES = { relire: "À relire", publies: "Publiés", notes: "Notes seules", tous: "Tous" } as const;
type Filtre = keyof typeof FILTRES;

export function AvisClient({ avis }: { avis: Avis[] }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const maintenant = useTic();
  const [filtre, setFiltre] = useState<Filtre>("relire");
  const [etat, setEtat] = useState<Record<string, boolean>>({});
  const publie = (a: Avis) => etat[a.id] ?? a.publie;
  const garde = (a: Avis, f: Filtre) =>
    f === "tous" || (f === "notes" ? !a.texte : f === "publies" ? !!a.texte && publie(a) : !!a.texte && !publie(a));
  const liste = avis.filter((a) => garde(a, filtre));
  const moyenne = avis.length ? avis.reduce((n, a) => n + a.note, 0) / avis.length : 0;

  const basculer = async (a: Avis) => {
    const v = !publie(a);
    setEtat((e) => ({ ...e, [a.id]: v }));
    const r = await modererAvis(a.id, v);
    if (!r.ok) {
      setEtat((e) => ({ ...e, [a.id]: !v }));
      return montrer(r.message, "erreur");
    }
    montrer(v ? `Avis de ${a.auteur_nom} publié sur l'accueil.` : `Avis de ${a.auteur_nom} retiré de l'accueil.`);
    router.refresh();
  };

  return (
    <>
      <p className="m-0 text-16">
        Note moyenne : <strong className="font-label text-18">{moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} / 5</strong> sur {avis.length} avis.
        Seuls les avis écrits et publiés apparaissent sur l&apos;accueil.
      </p>
      <div role="radiogroup" aria-label="Avis" className="flex flex-wrap gap-2">
        {(Object.keys(FILTRES) as Filtre[]).map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={filtre === f}
            onClick={() => setFiltre(f)}
            className={cn("min-h-11 cursor-pointer rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold text-brun", filtre === f ? "bg-jaune" : "bg-blanc")}
          >
            {FILTRES[f]} ({avis.filter((a) => garde(a, f)).length})
          </button>
        ))}
      </div>
      {!liste.length && (
        <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-brun bg-blanc px-6 py-10 text-center">
          <ChatCircleTextIcon size={56} weight="bold" aria-hidden />
          <span className="font-label text-24 font-bold">{filtre === "relire" ? "Rien à relire" : "Aucun avis"}</span>
          <span className="text-16">Les clients laissent un avis depuis Mon compte ou leur suivi de commande.</span>
        </div>
      )}
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 min-[1000px]:grid-cols-2">
        {liste.map((a) => {
          const pub = publie(a);
          return (
            <li key={a.id} className="flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex-1 font-label text-18 font-bold">{a.auteur_nom}</span>
                {!a.texte ? <Badge tone="neutre">Note seule</Badge> : pub ? <Badge tone="succes">Publié</Badge> : <Badge tone="jaune">À relire</Badge>}
              </div>
              <span className="flex items-center gap-0.5" role="img" aria-label={`${a.note} piments sur 5`}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <PepperIcon key={i} size={20} weight={i <= a.note ? "fill" : "regular"} className={i <= a.note ? "text-orange" : "text-brun-80"} aria-hidden />
                ))}
              </span>
              {a.texte && <p className="m-0 text-17 leading-body">« {a.texte} »</p>}
              <span className="text-14 text-brun-80">
                {[a.plat, a.quartier, quand(a.created_at, maintenant)].filter(Boolean).join(" · ")}
                {a.numero && (
                  <>
                    {" · "}
                    <Link href={`/admin/commandes?vue=liste&commande=${a.numero}`} className="text-brun">
                      {numeroCommande(a.numero)}
                    </Link>
                  </>
                )}
              </span>
              {a.texte && (
                <button
                  type="button"
                  onClick={() => basculer(a)}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center gap-1.5 self-start rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold text-brun",
                    pub ? "bg-blanc" : "bg-jaune",
                  )}
                >
                  {pub ? <EyeSlashIcon size={16} weight="bold" aria-hidden /> : <EyeIcon size={16} weight="bold" aria-hidden />}
                  {pub ? "Retirer de l'accueil" : "Publier sur l'accueil"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
