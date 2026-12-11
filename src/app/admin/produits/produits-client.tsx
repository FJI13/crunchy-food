"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { HamburgerIcon, MagnifyingGlassIcon, PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { Switch } from "@/components/ui/forms";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { formatFCFA } from "@/lib/utils";
import { changerDisponibilite } from "./actions";
import { FormulaireProduit } from "./formulaire-produit";

export type ProduitAdmin = {
  id: string;
  categorie_id: string;
  nom: string;
  description: string | null;
  prix: number;
  prix_barre: number | null;
  piquant: number;
  allergenes: string[];
  sticker: string | null;
  photo: string | null;
  disponible: boolean;
  ordre: number;
  tailles: { nom: string; prix_sup: number }[];
  viandes: string[];
};
export type CategorieAdmin = { id: string; nom: string; accepte_sauces: boolean; accepte_supplements: boolean };

const sansAccents = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function imageProduit(photo: string | null) {
  return photo ? (photo.startsWith("https://") ? photo : `/photos/${photo}`) : null;
}

type Props = { produits: ProduitAdmin[]; categories: CategorieAdmin[]; peutModifier: boolean };

export function ProduitsClient({ produits, categories, peutModifier }: Props) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  // Disponibilité affichée tout de suite (le serveur confirme, sinon retour en arrière).
  const [dispo, setDispo] = useState<Record<string, boolean>>({});
  const [edition, setEdition] = useState<ProduitAdmin | "nouveau" | null>(null);
  const nomCat = useMemo(() => new Map(categories.map((c) => [c.id, c.nom])), [categories]);

  const liste = produits.filter(
    (p) => (!cat || p.categorie_id === cat) && (!q.trim() || sansAccents(`${p.nom} ${p.description ?? ""}`).includes(sansAccents(q.trim()))),
  );

  const basculer = async (p: ProduitAdmin, v: boolean) => {
    setDispo((d) => ({ ...d, [p.id]: v }));
    const r = await changerDisponibilite(p.id, v);
    if (!r.ok) {
      setDispo((d) => ({ ...d, [p.id]: !v }));
      return montrer(r.message, "erreur");
    }
    montrer(`${p.nom} : ${v ? "disponible" : "épuisé"} sur le site.`);
    router.refresh();
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-11 min-w-0 flex-[1_1_240px] items-center gap-2 rounded-control border-2 border-brun bg-blanc px-3 focus-within:shadow-hard-sm">
          <MagnifyingGlassIcon size={18} weight="bold" aria-hidden />
          <input
            type="search"
            aria-label="Rechercher un produit"
            placeholder="Rechercher un produit"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="min-w-0 flex-1 border-0 bg-transparent font-body text-16 text-brun outline-0"
          />
        </label>
        <select
          aria-label="Catégorie"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="h-11 rounded-control border-2 border-brun bg-blanc px-2.5 font-body text-16 text-brun"
        >
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nom}
            </option>
          ))}
        </select>
        <span className="font-label text-16 font-bold" aria-live="polite">
          {liste.length} produit{liste.length > 1 ? "s" : ""}
        </span>
        {peutModifier && (
          <Button icon={PlusIcon} onClick={() => setEdition("nouveau")} className="ml-auto">
            Nouveau produit
          </Button>
        )}
      </div>

      {!produits.length ? (
        <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-brun bg-blanc px-6 py-10 text-center">
          <HamburgerIcon size={56} weight="bold" aria-hidden />
          <span className="font-label text-24 font-bold">Rien à afficher pour l&apos;instant</span>
          <span className="max-w-[460px] text-16">Aucun produit sur la carte. Créez le premier pour l&apos;afficher sur le site.</span>
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-card border-2 border-brun bg-blanc">
          <table className="w-full min-w-[820px] border-collapse text-left text-16">
            <thead>
              <tr className="border-b-2 border-brun bg-creme-fonce font-label text-14">
                {["Photo", "Produit", "Catégorie", "Prix", "Disponibilité", "Sticker", ""].map((h, i) => (
                  <th key={i} scope="col" className="px-3 py-2.5 font-bold">
                    {h || <span className="sr-only">Actions</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liste.map((p) => {
                const img = imageProduit(p.photo);
                const on = dispo[p.id] ?? p.disponible;
                return (
                  <tr key={p.id} className="border-b-2 border-creme-fonce">
                    <td className="px-3 py-2">
                      <span className="relative block size-12 overflow-hidden rounded-control border-2 border-brun bg-creme-fonce">
                        {img && <Image src={img} alt="" fill sizes="48px" className="object-cover" />}
                      </span>
                    </td>
                    <td className="max-w-[320px] px-3 py-2">
                      <span className="block font-label text-17 font-bold">{p.nom}</span>
                      {p.description && <span className="line-clamp-1 text-14 text-brun-80">{p.description}</span>}
                    </td>
                    <td className="px-3 py-2">{nomCat.get(p.categorie_id)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className="font-label font-bold">{formatFCFA(p.prix)}</span>
                      {p.prix_barre && <span className="ml-1.5 text-14 text-brun-80 line-through">{formatFCFA(p.prix_barre)}</span>}
                    </td>
                    <td className="px-3 py-2">
                      <Switch
                        checked={on}
                        onCheckedChange={(v) => basculer(p, v)}
                        aria-label={`${p.nom} disponible`}
                        label={on ? "Disponible" : "Épuisé"}
                        className="text-16"
                      />
                    </td>
                    <td className="px-3 py-2">{p.sticker && <Badge tone="jaune">{p.sticker}</Badge>}</td>
                    <td className="px-3 py-2 text-right">
                      {peutModifier && (
                        <button
                          type="button"
                          onClick={() => setEdition(p)}
                          aria-label={`Modifier ${p.nom}`}
                          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-control border-2 border-brun bg-blanc px-3 font-label text-16 font-bold text-brun"
                        >
                          <PencilSimpleIcon size={16} weight="bold" aria-hidden />
                          Modifier
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!liste.length && (
            <p className="m-0 p-4 text-16">Aucun produit ne correspond. Vérifiez l&apos;orthographe ou changez de catégorie.</p>
          )}
        </div>
      )}

      {peutModifier && (
        <FormulaireProduit
          produit={edition}
          categories={categories}
          onFermer={() => setEdition(null)}
          onEnregistre={() => {
            setEdition(null);
            setDispo({});
            router.refresh();
          }}
        />
      )}
    </>
  );
}
