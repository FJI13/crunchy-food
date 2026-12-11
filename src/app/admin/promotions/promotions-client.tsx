"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, PencilSimpleIcon, PlusIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/feedback";
import { Checkbox, Input, Select, Switch } from "@/components/ui/forms";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { erreursParChamp, JOURS_COURTS, montant, ORDRE_JOURS, promoSchema, TYPES_PROMO, type TypePromo } from "@/lib/equipe/catalogue";
import { cn, formatFCFA } from "@/lib/utils";
import { basculerPromo, enregistrerPromo } from "./actions";

type Promo = {
  id: string;
  code: string | null;
  titre: string;
  condition: string | null;
  type: TypePromo;
  valeur: number;
  minimum: number;
  produit_id: string | null;
  debut: string | null;
  fin: string | null;
  jours: number[];
  une_fois_par_compte: boolean;
  active: boolean;
  utilisations: number | null;
};
type Produit = { id: string; nom: string; prix: number };

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const date = (d: string) => dateFmt.format(new Date(d + "T00:00:00Z"));

function periode(p: Promo) {
  const dates = p.debut && p.fin ? `Du ${date(p.debut)} au ${date(p.fin)}` : p.debut ? `Depuis le ${date(p.debut)}` : p.fin ? `Jusqu'au ${date(p.fin)}` : "Sans limite";
  const jours = p.jours.length === 7 ? "" : ` · ${ORDRE_JOURS.filter((j) => p.jours.includes(j)).map((j) => JOURS_COURTS[j]).join(", ")}`;
  return dates + jours;
}

export function PromotionsClient({ promos, produits }: { promos: Promo[]; produits: Produit[] }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [actives, setActives] = useState<Record<string, boolean>>({});
  const [edition, setEdition] = useState<Promo | "nouveau" | null>(null);

  const basculer = async (p: Promo, v: boolean) => {
    setActives((a) => ({ ...a, [p.id]: v }));
    const r = await basculerPromo(p.id, v);
    if (!r.ok) {
      setActives((a) => ({ ...a, [p.id]: !v }));
      return montrer(r.message, "erreur");
    }
    montrer(`${p.code ?? p.titre} ${v ? "activé" : "désactivé"}.`);
    router.refresh();
  };

  return (
    <>
      <div>
        <Button icon={PlusIcon} onClick={() => setEdition("nouveau")}>
          Nouveau code
        </Button>
      </div>
      <div className="relative overflow-x-auto rounded-card border-2 border-brun bg-blanc">
        <table className="w-full min-w-[900px] border-collapse text-left text-16">
          <thead>
            <tr className="border-b-2 border-brun bg-creme-fonce font-label text-14">
              {["Code", "Offre", "Type", "Utilisations", "Période", "Statut", ""].map((h, i) => (
                <th key={i} scope="col" className="px-3 py-2.5 font-bold">
                  {h || <span className="sr-only">Actions</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {promos.map((p) => {
              const on = actives[p.id] ?? p.active;
              return (
                <tr key={p.id} className="border-b-2 border-creme-fonce">
                  <td className="px-3 py-2.5">
                    {p.code ? (
                      <span className="rounded-control border-2 border-dashed border-brun bg-jaune px-2 py-0.5 font-label text-16 font-bold">{p.code}</span>
                    ) : (
                      <span className="text-14 text-brun-80">Sans code</span>
                    )}
                  </td>
                  <td className="max-w-[300px] px-3 py-2.5">
                    <span className="block font-label text-16 font-bold">{p.titre}</span>
                    {p.condition && <span className="text-14 text-brun-80">{p.condition}</span>}
                  </td>
                  <td className="px-3 py-2.5">{TYPES_PROMO[p.type]}</td>
                  <td className="px-3 py-2.5">{p.utilisations ?? "—"}</td>
                  <td className="px-3 py-2.5">{periode(p)}</td>
                  <td className="px-3 py-2.5">
                    <Switch checked={on} onCheckedChange={(v) => basculer(p, v)} label={on ? "Actif" : "Inactif"} aria-label={`${p.code ?? p.titre} actif`} className="text-16" />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setEdition(p)}
                      aria-label={`Modifier ${p.code ?? p.titre}`}
                      className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-control border-2 border-brun bg-blanc px-3 font-label text-16 font-bold text-brun"
                    >
                      <PencilSimpleIcon size={16} weight="bold" aria-hidden />
                      Modifier
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!promos.length && <p className="m-0 p-4 text-16">Aucun code promo. Créez le premier avec « Nouveau code ».</p>}
      </div>
      <p className="m-0 text-14 text-brun-80">
        Une offre sans code (Menu Étudiant) est vérifiée au comptoir ou par le livreur : son prix se règle dans Produits.
      </p>

      <FormulairePromo
        promo={edition}
        produits={produits}
        onFermer={() => setEdition(null)}
        onEnregistre={() => {
          setEdition(null);
          setActives({});
          router.refresh();
        }}
      />
    </>
  );
}

type Saisie = Omit<Promo, "valeur" | "minimum" | "utilisations" | "code" | "condition" | "debut" | "fin" | "id"> & {
  code: string;
  condition: string;
  valeur: string;
  minimum: string;
  debut: string;
  fin: string;
};

function depuis(p: Promo | "nouveau"): Saisie {
  if (p === "nouveau")
    return {
      code: "",
      titre: "",
      condition: "",
      type: "pourcentage",
      valeur: "",
      minimum: "0",
      produit_id: null,
      debut: "",
      fin: "",
      jours: [0, 1, 2, 3, 4, 5, 6],
      une_fois_par_compte: false,
      active: true,
    };
  return {
    ...p,
    code: p.code ?? "",
    condition: p.condition ?? "",
    valeur: String(p.valeur),
    minimum: String(p.minimum),
    debut: p.debut ?? "",
    fin: p.fin ?? "",
  };
}

function FormulairePromo({
  promo,
  produits,
  onFermer,
  onEnregistre,
}: {
  promo: Promo | "nouveau" | null;
  produits: Produit[];
  onFermer: () => void;
  onEnregistre: () => void;
}) {
  const montrer = useToastAdmin((s) => s.montrer);
  const [s, setS] = useState<Saisie>(() => depuis("nouveau"));
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoi, demarrer] = useTransition();
  const [ouvertPour, setOuvertPour] = useState<typeof promo>(null);
  if (promo !== ouvertPour) {
    setOuvertPour(promo);
    if (promo) {
      setS(depuis(promo));
      setErreurs({});
    }
  }
  const sansCode = promo !== "nouveau" && promo?.type === "menu";

  const maj = (champs: Partial<Saisie>) => {
    setS((x) => ({ ...x, ...champs }));
    setErreurs((e) => {
      const n = { ...e };
      for (const k of Object.keys(champs)) delete n[k];
      return n;
    });
  };

  const enregistrer = () => {
    const d = {
      id: promo && promo !== "nouveau" ? promo.id : null,
      code: s.code.trim() ? s.code.trim().toUpperCase() : null,
      titre: s.titre,
      condition: s.condition,
      type: s.type,
      valeur: s.type === "livraison" ? 0 : montant(s.valeur),
      minimum: s.minimum.trim() ? montant(s.minimum) : 0,
      produit_id: s.type === "prix_fixe" ? s.produit_id : null,
      debut: s.debut || null,
      fin: s.fin || null,
      jours: s.jours,
      une_fois_par_compte: s.une_fois_par_compte,
      active: s.active,
    };
    const v = promoSchema.safeParse(d);
    if (!v.success) return setErreurs(erreursParChamp(v.error));
    demarrer(async () => {
      const r = await enregistrerPromo(d);
      if (!r.ok) {
        setErreurs(r.champs ?? {});
        return montrer(r.message, "erreur");
      }
      montrer(`${d.code ?? d.titre} enregistré.`);
      onEnregistre();
    });
  };

  const produitChoisi = produits.find((p) => p.id === s.produit_id);
  const libelleValeur = s.type === "pourcentage" ? "Réduction (%)" : s.type === "prix_fixe" ? "Prix promotionnel (FCFA)" : "Prix de l'offre (FCFA)";

  return (
    <Sheet open={!!promo} onOpenChange={(o) => !o && onFermer()} title={promo === "nouveau" ? "Nouveau code" : "Modifier l'offre"} className="max-w-[560px]">
      <div className="flex flex-col gap-4">
        {!sansCode && (
          <Input
            label="Code"
            value={s.code}
            onChange={(e) => maj({ code: e.target.value.toUpperCase() })}
            placeholder="CRUNCH10"
            maxLength={20}
            error={erreurs.code}
            hint="Lettres et chiffres, sans espace. Saisi par le client dans le panier."
          />
        )}
        <Input label="Offre (vue par les clients)" value={s.titre} onChange={(e) => maj({ titre: e.target.value })} maxLength={80} error={erreurs.titre} placeholder="-10 % sur la première commande" />
        <Input label="Conditions (facultatif)" value={s.condition} onChange={(e) => maj({ condition: e.target.value })} maxLength={120} error={erreurs.condition} placeholder="Dès 5 000 FCFA, une fois par compte" />

        {!sansCode && (
          <div className="flex flex-col gap-2">
            <span id="mf-type" className="font-label text-16 font-bold">
              Type
            </span>
            <div role="radiogroup" aria-labelledby="mf-type" className="flex flex-wrap gap-2">
              {(["pourcentage", "prix_fixe", "livraison"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={s.type === t}
                  onClick={() => maj({ type: t })}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold text-brun",
                    s.type === t ? "bg-jaune" : "bg-blanc",
                  )}
                >
                  {TYPES_PROMO[t]}
                </button>
              ))}
            </div>
          </div>
        )}

        {s.type === "prix_fixe" && (
          <div className="flex flex-col gap-1.5">
            <Select
              label="Produit en promotion"
              value={s.produit_id ?? ""}
              onChange={(e) => maj({ produit_id: e.target.value || null })}
              options={[{ value: "", label: "Choisir un produit" }, ...produits.map((p) => ({ value: p.id, label: `${p.nom} (${formatFCFA(p.prix)})` }))]}
            />
            {erreurs.produit_id && <span className="text-14 text-erreur">{erreurs.produit_id}</span>}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
          {s.type !== "livraison" && (
            <Input
              label={libelleValeur}
              inputMode="numeric"
              value={s.valeur}
              onChange={(e) => maj({ valeur: e.target.value })}
              error={erreurs.valeur}
              hint={s.type === "prix_fixe" && produitChoisi ? `Prix normal : ${formatFCFA(produitChoisi.prix)}` : undefined}
            />
          )}
          <Input label="Minimum de commande (FCFA)" inputMode="numeric" value={s.minimum} onChange={(e) => maj({ minimum: e.target.value })} error={erreurs.minimum} />
          <Input label="Début" type="date" value={s.debut} onChange={(e) => maj({ debut: e.target.value })} error={erreurs.debut} />
          <Input label="Fin (facultatif)" type="date" value={s.fin} onChange={(e) => maj({ fin: e.target.value })} error={erreurs.fin} />
        </div>

        <div className="flex flex-col gap-2">
          <span id="mf-jours" className="font-label text-16 font-bold">
            Jours de validité
          </span>
          <div role="group" aria-labelledby="mf-jours" className="flex flex-wrap gap-2">
            {ORDRE_JOURS.map((j) => {
              const on = s.jours.includes(j);
              return (
                <button
                  key={j}
                  type="button"
                  aria-pressed={on}
                  onClick={() => maj({ jours: on ? s.jours.filter((x) => x !== j) : [...s.jours, j] })}
                  className={cn(
                    "min-h-11 min-w-14 cursor-pointer rounded-control border-2 border-brun px-2.5 font-label text-16 font-bold text-brun",
                    on ? "bg-jaune" : "bg-blanc",
                  )}
                >
                  {JOURS_COURTS[j]}
                </button>
              );
            })}
          </div>
          {erreurs.jours && (
            <span role="alert" className="flex items-center gap-1.5 text-14 text-erreur">
              <WarningCircleIcon size={16} weight="fill" aria-hidden />
              {erreurs.jours}
            </span>
          )}
        </div>

        {!sansCode && (
          <Checkbox label="Une fois par compte client" checked={s.une_fois_par_compte} onCheckedChange={(v) => maj({ une_fois_par_compte: v === true })} />
        )}
        <Switch checked={s.active} onCheckedChange={(v) => maj({ active: v })} label={sansCode ? "Offre active" : "Code actif"} />

        <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-wrap gap-2.5 border-t-2 border-brun bg-creme px-6 py-4">
          <Button icon={CheckIcon} onClick={enregistrer} disabled={envoi}>
            {envoi ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Button variant="ghost" onClick={onFermer}>
            Annuler
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
