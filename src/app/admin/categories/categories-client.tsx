"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowDownIcon, ArrowUpIcon, DotsSixVerticalIcon } from "@phosphor-icons/react";
import { Checkbox, Switch } from "@/components/ui/forms";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { montant } from "@/lib/equipe/catalogue";
import { cn } from "@/lib/utils";
import { majCategorie, majOption, ordonnerCategories } from "./actions";

type Categorie = {
  id: string;
  nom: string;
  accroche: string | null;
  photo: string | null;
  accepte_sauces: boolean;
  accepte_supplements: boolean;
  produits: number;
};
type Option = { id: string; nom: string; prix: number; disponible: boolean };

type Props = { categories: Categorie[]; sauces: Option[]; supplements: Option[] };

export function CategoriesClient({ categories, sauces, supplements }: Props) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [liste, setListe] = useState(categories);
  const [glisse, setGlisse] = useState<number | null>(null);
  const [cible, setCible] = useState<number | null>(null);

  // Nouvelles données du serveur (après enregistrement) : on repart d'elles.
  const [source, setSource] = useState(categories);
  if (source !== categories) {
    setSource(categories);
    setListe(categories);
  }

  const deplacer = async (de: number, vers: number) => {
    if (de === vers || vers < 0 || vers >= liste.length) return;
    const avant = liste;
    const n = [...liste];
    const [x] = n.splice(de, 1);
    n.splice(vers, 0, x);
    setListe(n);
    const r = await ordonnerCategories(n.map((c) => c.id));
    if (!r.ok) {
      setListe(avant);
      return montrer(r.message, "erreur");
    }
    montrer(`${x.nom} : position ${vers + 1} sur le site.`);
    router.refresh();
  };

  const enregistrer = async (c: Categorie, champs: Partial<Categorie>) => {
    const suivant = { ...c, ...champs };
    setListe((l) => l.map((x) => (x.id === c.id ? suivant : x)));
    const r = await majCategorie({
      id: c.id,
      accroche: suivant.accroche ?? "",
      accepte_sauces: suivant.accepte_sauces,
      accepte_supplements: suivant.accepte_supplements,
    });
    if (!r.ok) {
      setListe((l) => l.map((x) => (x.id === c.id ? c : x)));
      return montrer(r.message, "erreur");
    }
    montrer(`${c.nom} enregistrée.`);
    router.refresh();
  };

  return (
    <>
      <ol aria-label="Ordre des catégories sur le site" className="m-0 flex list-none flex-col gap-2.5 p-0">
        {liste.map((c, i) => (
          <li
            key={c.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", c.id);
              setGlisse(i);
            }}
            onDragOver={(e) => {
              if (glisse === null) return;
              e.preventDefault();
              setCible(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (glisse !== null) void deplacer(glisse, i);
              setGlisse(null);
              setCible(null);
            }}
            onDragEnd={() => (setGlisse(null), setCible(null))}
            className={cn(
              "grid grid-cols-[24px_28px_minmax(0,1fr)_auto] items-center gap-3 rounded-card border-2 bg-blanc p-3 min-[900px]:grid-cols-[24px_28px_56px_minmax(0,1fr)_auto_auto_auto]",
              cible === i && glisse !== i ? "border-brun bg-jaune/40" : "border-brun",
              glisse === i && "opacity-50",
            )}
          >
            <DotsSixVerticalIcon size={22} weight="bold" className="cursor-grab text-brun-80" aria-hidden />
            <span className="font-label text-18 font-bold">{i + 1}</span>
            <span className="relative hidden size-14 overflow-hidden rounded-control border-2 border-brun bg-creme-fonce min-[900px]:block">
              {c.photo && <Image src={`/photos/${c.photo}`} alt="" fill sizes="56px" className="object-cover" />}
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="font-label text-18 font-bold">
                {c.nom} <span className="text-14 font-normal text-brun-80">· {c.produits} produit{c.produits > 1 ? "s" : ""}</span>
              </span>
              <input
                aria-label={`Accroche de ${c.nom}`}
                defaultValue={c.accroche ?? ""}
                maxLength={120}
                onBlur={(e) => e.target.value.trim() !== (c.accroche ?? "") && enregistrer(c, { accroche: e.target.value.trim() })}
                className="h-10 min-w-0 rounded-control border-2 border-creme-fonce bg-blanc px-2.5 font-body text-16 text-brun focus:border-brun"
              />
            </span>
            <span className="col-span-4 flex flex-wrap gap-x-5 gap-y-2 min-[900px]:col-span-1 min-[900px]:flex-col">
              <Checkbox label="Sauces au choix" checked={c.accepte_sauces} onCheckedChange={(v) => enregistrer(c, { accepte_sauces: v === true })} className="text-16" />
              <Checkbox
                label="Suppléments"
                checked={c.accepte_supplements}
                onCheckedChange={(v) => enregistrer(c, { accepte_supplements: v === true })}
                className="text-16"
              />
            </span>
            <span className="col-start-4 row-start-1 flex gap-1.5 min-[900px]:col-start-auto min-[900px]:row-start-auto">
              <button
                type="button"
                onClick={() => deplacer(i, i - 1)}
                disabled={i === 0}
                aria-label={`Monter ${c.nom}`}
                className="flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowUpIcon size={18} weight="bold" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => deplacer(i, i + 1)}
                disabled={i === liste.length - 1}
                aria-label={`Descendre ${c.nom}`}
                className="flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowDownIcon size={18} weight="bold" aria-hidden />
              </button>
            </span>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 gap-4 min-[1000px]:grid-cols-2">
        <Options titre="Sauces" table="sauces" options={sauces} />
        <Options titre="Suppléments" table="supplements" options={supplements} />
      </div>
    </>
  );
}

function Options({ titre, table, options }: { titre: string; table: "sauces" | "supplements"; options: Option[] }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [dispo, setDispo] = useState<Record<string, boolean>>({});

  const enregistrer = async (o: Option, champs: Partial<Option>) => {
    const r = await majOption({ table, id: o.id, prix: champs.prix ?? o.prix, disponible: champs.disponible ?? dispo[o.id] ?? o.disponible });
    if (!r.ok) {
      if ("disponible" in champs) setDispo((d) => ({ ...d, [o.id]: o.disponible }));
      return montrer(r.message, "erreur");
    }
    montrer(`${o.nom} enregistré${table === "sauces" ? "e" : ""}.`);
    router.refresh();
  };

  return (
    <section className="flex flex-col gap-2 rounded-card border-2 border-brun bg-blanc p-4">
      <h2 className="m-0 font-label text-24 font-bold">{titre}</h2>
      <p className="m-0 text-14 text-brun-80">
        {table === "sauces"
          ? "Proposées dans les catégories « Sauces au choix ». Les premières sauces sont offertes (réglage dans Paramètres)."
          : "Proposés dans les catégories « Suppléments »."}
      </p>
      {options.map((o) => (
        <div key={o.id} className="grid grid-cols-[minmax(0,1fr)_120px_auto] items-center gap-3 border-t-2 border-creme-fonce pt-2">
          <span className="font-label text-16 font-bold">{o.nom}</span>
          <span className="flex flex-col">
            <input
              aria-label={`Prix de ${o.nom} (FCFA)`}
              inputMode="numeric"
              defaultValue={String(o.prix)}
              aria-invalid={erreurs[o.id] ? true : undefined}
              onBlur={(e) => {
                const n = montant(e.target.value);
                if (Number.isNaN(n)) return setErreurs((x) => ({ ...x, [o.id]: "Nombre entier" }));
                setErreurs((x) => ({ ...x, [o.id]: "" }));
                if (n !== o.prix) void enregistrer(o, { prix: n });
              }}
              className={cn(
                "h-10 min-w-0 rounded-control border-2 bg-blanc px-2.5 font-body text-16 text-brun",
                erreurs[o.id] ? "border-erreur" : "border-brun",
              )}
            />
            {erreurs[o.id] && <span className="text-14 text-erreur">{erreurs[o.id]}</span>}
          </span>
          <Switch
            checked={dispo[o.id] ?? o.disponible}
            onCheckedChange={(v) => (setDispo((d) => ({ ...d, [o.id]: v })), void enregistrer(o, { disponible: v }))}
            aria-label={`${o.nom} disponible`}
          />
        </div>
      ))}
    </section>
  );
}
