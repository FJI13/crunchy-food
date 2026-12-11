"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { CheckIcon, ImageIcon, InfoIcon, PlusIcon, TrashIcon, UploadSimpleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Dialog, Sheet } from "@/components/ui/feedback";
import { Checkbox, Input, Select, Switch } from "@/components/ui/forms";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { ALLERGENES, erreursParChamp, identifiant, montant, NIVEAUX_PIMENT, produitSchema, STICKERS } from "@/lib/equipe/catalogue";
import { cn } from "@/lib/utils";
import { archiverProduit, enregistrerProduit, televerserPhoto } from "./actions";
import { imageProduit, type CategorieAdmin, type ProduitAdmin } from "./produits-client";

type Saisie = {
  nom: string;
  description: string;
  prix: string;
  prix_barre: string;
  categorie_id: string;
  sticker: string;
  piquant: number;
  allergenes: string[];
  tailles: { nom: string; prix_sup: string }[];
  viandes: string;
  photo: string | null;
  disponible: boolean;
};

const nombre = (n: number | null) => (n == null ? "" : String(n));

function depuis(p: ProduitAdmin | "nouveau", categories: CategorieAdmin[]): Saisie {
  if (p === "nouveau")
    return {
      nom: "",
      description: "",
      prix: "",
      prix_barre: "",
      categorie_id: categories[0]?.id ?? "",
      sticker: "",
      piquant: 0,
      allergenes: [],
      tailles: [],
      viandes: "",
      photo: null,
      disponible: true,
    };
  return {
    nom: p.nom,
    description: p.description ?? "",
    prix: nombre(p.prix),
    prix_barre: nombre(p.prix_barre),
    categorie_id: p.categorie_id,
    sticker: p.sticker ?? "",
    piquant: p.piquant,
    allergenes: p.allergenes,
    tailles: p.tailles.map((t) => ({ nom: t.nom, prix_sup: nombre(t.prix_sup) })),
    viandes: p.viandes.join(", "),
    photo: p.photo,
    disponible: p.disponible,
  };
}

type Props = {
  produit: ProduitAdmin | "nouveau" | null;
  categories: CategorieAdmin[];
  onFermer: () => void;
  onEnregistre: () => void;
};

/** Formulaire produit (panneau à droite) : création ou modification, photo, options, allergènes. */
export function FormulaireProduit({ produit, categories, onFermer, onEnregistre }: Props) {
  const [s, setS] = useState<Saisie>(() => depuis("nouveau", categories));
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoi, demarrer] = useTransition();
  const [photoEnCours, setPhotoEnCours] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const [survolPhoto, setSurvolPhoto] = useState(false);
  const fichier = useRef<HTMLInputElement>(null);
  const montrer = useToastAdmin((t) => t.montrer);
  const nouveau = produit === "nouveau";

  // Ouverture : on repart des valeurs du produit choisi.
  const [ouvertPour, setOuvertPour] = useState<typeof produit>(null);
  if (produit !== ouvertPour) {
    setOuvertPour(produit);
    if (produit) {
      setS(depuis(produit, categories));
      setErreurs({});
    }
  }

  const maj = (champs: Partial<Saisie>) => {
    setS((x) => ({ ...x, ...champs }));
    setErreurs((e) => {
      const n = { ...e };
      for (const k of Object.keys(champs)) delete n[k];
      return n;
    });
  };

  const categorie = categories.find((c) => c.id === s.categorie_id);

  const envoyerPhoto = async (f: File | undefined) => {
    if (!f) return;
    const fd = new FormData();
    fd.append("photo", f);
    setPhotoEnCours(true);
    const r = await televerserPhoto(fd);
    setPhotoEnCours(false);
    if (!r.ok) return setErreurs((e) => ({ ...e, photo: r.message }));
    maj({ photo: r.url ?? null });
  };

  const donnees = () => {
    const viandes = s.viandes
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
    const id = produit && produit !== "nouveau" ? produit.id : identifiant(s.nom);
    return {
      id: id.length >= 2 ? id : "produit",
      nouveau,
      nom: s.nom,
      description: s.description,
      prix: montant(s.prix),
      prix_barre: s.prix_barre.trim() ? montant(s.prix_barre) : null,
      categorie_id: s.categorie_id,
      sticker: s.sticker,
      piquant: s.piquant,
      allergenes: s.allergenes,
      tailles: s.tailles.map((t) => ({ nom: t.nom, prix_sup: t.prix_sup.trim() ? montant(t.prix_sup) : 0 })),
      viandes,
      photo: s.photo,
      disponible: s.disponible,
    };
  };

  const enregistrer = () => {
    const d = donnees();
    const v = produitSchema.safeParse(d);
    if (!v.success) {
      const e = erreursParChamp(v.error);
      setErreurs(e);
      document.querySelector<HTMLElement>(`[data-champ="${Object.keys(e)[0]}"] input, [data-champ="${Object.keys(e)[0]}"] select`)?.focus();
      return;
    }
    demarrer(async () => {
      const r = await enregistrerProduit(d);
      if (!r.ok) {
        setErreurs(r.champs ?? {});
        return montrer(r.message, "erreur");
      }
      montrer(nouveau ? `${s.nom} ajouté à la carte.` : `${s.nom} enregistré.`);
      onEnregistre();
    });
  };

  const archiver = () => {
    if (!produit || produit === "nouveau") return;
    demarrer(async () => {
      const r = await archiverProduit(produit.id);
      setConfirmer(false);
      if (!r.ok) return montrer(r.message, "erreur");
      montrer(`${produit.nom} retiré de la carte.`);
      onEnregistre();
    });
  };

  const img = imageProduit(s.photo);

  return (
    <Sheet
      open={!!produit}
      onOpenChange={(o) => !o && onFermer()}
      title={nouveau ? "Nouveau produit" : "Modifier le produit"}
      className="max-w-[600px]"
    >
      <div className="flex flex-col gap-5">
        <div
          data-champ="photo"
          onDragOver={(e) => (e.preventDefault(), setSurvolPhoto(true))}
          onDragLeave={() => setSurvolPhoto(false)}
          onDrop={(e) => {
            e.preventDefault();
            setSurvolPhoto(false);
            void envoyerPhoto(e.dataTransfer.files[0]);
          }}
          className={cn(
            "grid grid-cols-[96px_minmax(0,1fr)] gap-4 rounded-card border-2 border-dashed p-3",
            survolPhoto ? "border-brun bg-jaune/40" : "border-brun bg-blanc",
          )}
        >
          <span className="relative flex size-24 items-center justify-center overflow-hidden rounded-control border-2 border-brun bg-creme-fonce">
            {img ? <Image src={img} alt="" fill sizes="96px" className="object-cover" /> : <ImageIcon size={36} weight="bold" aria-hidden />}
          </span>
          <span className="flex min-w-0 flex-col gap-1.5">
            <span className="font-label text-16 font-bold">Photo du produit</span>
            <span className="text-14 text-brun-80">Glissez une image ici (JPG, PNG ou WebP, 5 Mo maximum, 1200 px conseillés).</span>
            <span className="flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" icon={UploadSimpleIcon} onClick={() => fichier.current?.click()} disabled={photoEnCours}>
                {photoEnCours ? "Envoi…" : "Choisir un fichier"}
              </Button>
              {s.photo && (
                <Button variant="ghost" size="sm" onClick={() => maj({ photo: null })}>
                  Retirer
                </Button>
              )}
            </span>
            <input
              ref={fichier}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Photo du produit"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => (void envoyerPhoto(e.target.files?.[0]), (e.target.value = ""))}
            />
            {erreurs.photo && (
              <span role="alert" className="flex items-center gap-1.5 text-14 text-erreur">
                <WarningCircleIcon size={16} weight="fill" aria-hidden />
                {erreurs.photo}
              </span>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2">
          <div data-champ="nom" className="min-[520px]:col-span-2">
            <Input label="Nom" value={s.nom} onChange={(e) => maj({ nom: e.target.value })} error={erreurs.nom} maxLength={60} />
          </div>
          <div data-champ="description" className="flex flex-col gap-1.5 min-[520px]:col-span-2">
            <label htmlFor="pf-description" className="font-label text-16 font-bold">
              Description
            </label>
            <textarea
              id="pf-description"
              rows={2}
              maxLength={240}
              value={s.description}
              onChange={(e) => maj({ description: e.target.value })}
              className="box-border w-full resize-y rounded-control border-2 border-brun bg-blanc p-3 font-body text-17 text-brun"
            />
          </div>
          <div data-champ="prix">
            <Input label="Prix (FCFA)" inputMode="numeric" value={s.prix} onChange={(e) => maj({ prix: e.target.value })} error={erreurs.prix} />
          </div>
          <div data-champ="prix_barre">
            <Input
              label="Prix barré (facultatif)"
              inputMode="numeric"
              value={s.prix_barre}
              onChange={(e) => maj({ prix_barre: e.target.value })}
              error={erreurs.prix_barre}
            />
          </div>
          <div data-champ="categorie_id">
            <Select
              label="Catégorie"
              value={s.categorie_id}
              onChange={(e) => maj({ categorie_id: e.target.value })}
              options={categories.map((c) => ({ value: c.id, label: c.nom }))}
            />
          </div>
          <Select
            label="Sticker"
            value={s.sticker}
            onChange={(e) => maj({ sticker: e.target.value })}
            options={[{ value: "", label: "Aucun" }, ...STICKERS.map((x) => ({ value: x, label: x }))]}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span id="pf-piment" className="font-label text-16 font-bold">
            Niveau de piment
          </span>
          <div role="radiogroup" aria-labelledby="pf-piment" className="flex flex-wrap gap-2">
            {NIVEAUX_PIMENT.map((l, i) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={s.piquant === i}
                onClick={() => maj({ piquant: i })}
                className={cn(
                  "min-h-11 cursor-pointer rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold text-brun",
                  s.piquant === i ? "bg-jaune" : "bg-blanc",
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <section data-champ="tailles" className="flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-17 font-bold">Tailles</span>
            <Button
              variant="ghost"
              size="sm"
              icon={PlusIcon}
              onClick={() => maj({ tailles: [...s.tailles, { nom: "", prix_sup: s.tailles.length ? "" : "0" }] })}
              disabled={s.tailles.length >= 5}
            >
              Ajouter une taille
            </Button>
          </div>
          {!s.tailles.length && <span className="text-14 text-brun-80">Taille unique. La première taille ajoutée correspond au prix affiché.</span>}
          {s.tailles.map((t, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_110px_44px] items-center gap-2">
              <input
                aria-label={`Nom de la taille ${i + 1}`}
                placeholder="M (1 viande)"
                value={t.nom}
                onChange={(e) => maj({ tailles: s.tailles.map((x, j) => (j === i ? { ...x, nom: e.target.value } : x)) })}
                className="h-11 min-w-0 rounded-control border-2 border-brun bg-blanc px-3 font-body text-16 text-brun"
              />
              <input
                aria-label={`Supplément de la taille ${i + 1} (FCFA)`}
                inputMode="numeric"
                placeholder="+ FCFA"
                value={t.prix_sup}
                onChange={(e) => maj({ tailles: s.tailles.map((x, j) => (j === i ? { ...x, prix_sup: e.target.value } : x)) })}
                className="h-11 min-w-0 rounded-control border-2 border-brun bg-blanc px-3 font-body text-16 text-brun"
              />
              <button
                type="button"
                onClick={() => maj({ tailles: s.tailles.filter((_, j) => j !== i) })}
                aria-label={`Supprimer la taille ${i + 1}`}
                className="flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun"
              >
                <TrashIcon size={18} weight="bold" aria-hidden />
              </button>
            </div>
          ))}
          {erreurs.tailles && (
            <span role="alert" className="flex items-center gap-1.5 text-14 text-erreur">
              <WarningCircleIcon size={16} weight="fill" aria-hidden />
              {erreurs.tailles}
            </span>
          )}
          <div data-champ="viandes">
            <Input
              label="Viandes au choix (séparées par des virgules)"
              value={s.viandes}
              onChange={(e) => maj({ viandes: e.target.value })}
              placeholder="Poulet croustillant, Viande hachée, Merguez"
              error={erreurs.viandes}
            />
          </div>
        </section>

        <p className="m-0 flex items-start gap-2 rounded-control bg-creme-fonce px-3 py-2.5 text-14">
          <InfoIcon size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden />
          <span>
            {categorie ? `Catégorie « ${categorie.nom} » : ` : ""}
            {categorie?.accepte_sauces ? "sauces au choix" : "pas de sauce au choix"},{" "}
            {categorie?.accepte_supplements ? "suppléments proposés" : "pas de supplément"}. Les sauces, les suppléments et leurs prix se
            règlent dans Catégories.
          </span>
        </p>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 p-0 font-label text-16 font-bold">Allergènes</legend>
          <div className="grid grid-cols-2 gap-2.5 min-[520px]:grid-cols-4">
            {ALLERGENES.map((a) => (
              <Checkbox
                key={a}
                label={a}
                checked={s.allergenes.includes(a)}
                onCheckedChange={(v) => maj({ allergenes: v ? [...s.allergenes, a] : s.allergenes.filter((x) => x !== a) })}
                className="text-16"
              />
            ))}
          </div>
        </fieldset>

        <Switch checked={s.disponible} onCheckedChange={(v) => maj({ disponible: v })} label="Disponible à la vente" />

        <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-wrap items-center gap-2.5 border-t-2 border-brun bg-creme px-6 py-4">
          <Button icon={CheckIcon} onClick={enregistrer} disabled={envoi || photoEnCours}>
            {envoi ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Button variant="ghost" onClick={onFermer}>
            Annuler
          </Button>
          {!nouveau && (
            <button
              type="button"
              onClick={() => setConfirmer(true)}
              className="ml-auto inline-flex min-h-11 cursor-pointer items-center gap-1.5 border-0 bg-transparent font-label text-16 font-bold text-erreur"
            >
              <TrashIcon size={18} weight="bold" aria-hidden />
              Supprimer
            </button>
          )}
        </div>
      </div>

      <Dialog
        open={confirmer}
        onOpenChange={setConfirmer}
        title="Retirer ce produit ?"
        description="Il disparaît de la carte et ne peut plus être commandé. Les commandes passées gardent son nom et son prix."
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirmer(false)}>
              Garder
            </Button>
            <Button variant="danger" icon={TrashIcon} onClick={archiver} disabled={envoi}>
              Retirer de la carte
            </Button>
          </>
        }
      />
    </Sheet>
  );
}

