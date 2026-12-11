"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CreditCardIcon, InfoIcon, PhoneIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/display";
import { Sheet } from "@/components/ui/feedback";
import { useTic } from "@/components/admin/use-tic";
import { MOYENS, type Moyen } from "@/lib/commande/schema";
import { numeroCommande, PAIEMENT_STATUTS, quand, STATUTS, type StatutPaiement } from "@/lib/equipe/commandes";
import { telephoneLisible } from "@/lib/compte/schema";
import { cn, formatFCFA } from "@/lib/utils";

export type Transaction = {
  id: string;
  numero: number;
  client_nom: string;
  client_telephone: string;
  total: number;
  paiement_moyen: Moyen;
  paiement_statut: StatutPaiement;
  statut: keyof typeof STATUTS;
  motif_annulation: string | null;
  created_at: string;
  updated_at: string;
  reference: string | null;
  fournisseur: string | null;
};

const TONS: Record<StatutPaiement, "succes" | "jaune" | "erreur" | "neutre"> = { reussi: "succes", en_attente: "jaune", echoue: "erreur", rembourse: "neutre" };
const FILTRES: ("" | StatutPaiement)[] = ["", "reussi", "en_attente", "echoue", "rembourse"];

function reference(t: Transaction) {
  return t.reference ?? (t.paiement_moyen === "especes" ? "Espèces" : "Simulation");
}

export function PaiementsClient({ transactions }: { transactions: Transaction[] }) {
  const [filtre, setFiltre] = useState<"" | StatutPaiement>("");
  const [ouverte, setOuverte] = useState<Transaction | null>(null);
  const maintenant = useTic();
  const liste = transactions.filter((t) => !filtre || t.paiement_statut === filtre);
  const somme = (s: StatutPaiement) => transactions.filter((t) => t.paiement_statut === s).reduce((n, t) => n + t.total, 0);
  const nb = (s: "" | StatutPaiement) => (s ? transactions.filter((t) => t.paiement_statut === s).length : transactions.length);

  return (
    <>
      <p className="m-0 flex items-start gap-2 rounded-control border-2 border-brun bg-jaune px-3 py-2.5 text-16">
        <InfoIcon size={20} weight="bold" className="mt-0.5 shrink-0" aria-hidden />
        Paiement simulé : les références de l&apos;agrégateur (CinetPay, PayDunya…) apparaîtront ici avec le paiement réel.
      </p>

      <div className="grid grid-cols-1 gap-4 min-[600px]:grid-cols-3">
        {(["reussi", "en_attente", "echoue"] as const).map((s) => (
          <div key={s} className="flex flex-col gap-1 rounded-card border-2 border-brun bg-blanc px-4 py-3 shadow-hard-sm">
            <span className="text-14 text-brun-80">{PAIEMENT_STATUTS[s]}</span>
            <span className="font-label text-32 leading-[1.05] font-bold">{formatFCFA(somme(s))}</span>
            <span className="text-14">
              {nb(s)} transaction{nb(s) > 1 ? "s" : ""}
            </span>
          </div>
        ))}
      </div>

      <div role="radiogroup" aria-label="Statut du paiement" className="flex flex-wrap gap-2">
        {FILTRES.map((s) => (
          <button
            key={s || "tous"}
            type="button"
            role="radio"
            aria-checked={filtre === s}
            onClick={() => setFiltre(s)}
            className={cn(
              "min-h-11 cursor-pointer rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold text-brun",
              filtre === s ? "bg-jaune" : "bg-blanc",
            )}
          >
            {s ? PAIEMENT_STATUTS[s] : "Toutes"} ({nb(s)})
          </button>
        ))}
      </div>

      {!transactions.length ? (
        <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-brun bg-blanc px-6 py-10 text-center">
          <CreditCardIcon size={56} weight="bold" aria-hidden />
          <span className="font-label text-24 font-bold">Rien à afficher pour l&apos;instant</span>
          <span className="text-16">Aucune transaction. Elles apparaissent dès la première commande.</span>
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-card border-2 border-brun bg-blanc">
          <table className="w-full min-w-[860px] border-collapse text-left text-16">
            <thead>
              <tr className="border-b-2 border-brun bg-creme-fonce font-label text-14">
                {["Référence", "Date", "Commande", "Client", "Moyen", "Montant", "État"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2.5 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liste.map((t) => (
                <tr key={t.id} onClick={() => setOuverte(t)} className="cursor-pointer border-b-2 border-creme-fonce hover:bg-creme">
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={(e) => (e.stopPropagation(), setOuverte(t))}
                      className="cursor-pointer border-0 bg-transparent p-0 text-left font-label text-16 font-bold text-brun underline"
                    >
                      {reference(t)}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{quand(t.created_at, maintenant)}</td>
                  <td className="px-3 py-2.5 font-label font-bold">{numeroCommande(t.numero)}</td>
                  <td className="px-3 py-2.5">{t.client_nom}</td>
                  <td className="px-3 py-2.5">{MOYENS[t.paiement_moyen].nom}</td>
                  <td className="px-3 py-2.5 font-label font-bold whitespace-nowrap">{formatFCFA(t.total)}</td>
                  <td className="px-3 py-2.5">
                    <Badge tone={TONS[t.paiement_statut]}>{PAIEMENT_STATUTS[t.paiement_statut]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!liste.length && <p className="m-0 p-4 text-16">Aucune transaction avec ce statut.</p>}
        </div>
      )}

      <Sheet open={!!ouverte} onOpenChange={(o) => !o && setOuverte(null)} title={ouverte ? reference(ouverte) : ""} className="max-w-[460px]">
        {ouverte && (
          <div className="flex flex-col gap-4">
            <Badge tone={TONS[ouverte.paiement_statut]} className="self-start">
              {PAIEMENT_STATUTS[ouverte.paiement_statut]}
            </Badge>
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-16">
              <dt className="text-brun-80">Montant</dt>
              <dd className="m-0 font-label font-bold">{formatFCFA(ouverte.total)}</dd>
              <dt className="text-brun-80">Moyen</dt>
              <dd className="m-0">{MOYENS[ouverte.paiement_moyen].nom}</dd>
              <dt className="text-brun-80">Créée</dt>
              <dd className="m-0">{quand(ouverte.created_at, maintenant)}</dd>
              <dt className="text-brun-80">Mise à jour</dt>
              <dd className="m-0">{quand(ouverte.updated_at, maintenant)}</dd>
              <dt className="text-brun-80">Commande</dt>
              <dd className="m-0">
                {numeroCommande(ouverte.numero)} · {STATUTS[ouverte.statut].libelle}
              </dd>
              <dt className="text-brun-80">Client</dt>
              <dd className="m-0">{ouverte.client_nom}</dd>
            </dl>
            {ouverte.paiement_statut === "echoue" && (
              <div className="flex flex-col gap-2 rounded-control border-2 border-erreur bg-blanc p-3 text-16">
                <strong className="font-label">Paiement échoué</strong>
                <span>
                  {ouverte.motif_annulation ?? "Le client n'a pas validé le paiement (solde insuffisant, délai dépassé ou refus)."} La commande
                  n&apos;est pas partie en cuisine. Le client peut repayer depuis son lien de suivi.
                </span>
                <a href={`tel:${ouverte.client_telephone}`} className="inline-flex min-h-11 items-center gap-2 self-start font-label font-bold text-brun">
                  <PhoneIcon size={18} weight="bold" aria-hidden />
                  Appeler le client ({telephoneLisible(ouverte.client_telephone)})
                </a>
              </div>
            )}
            <Link
              href={`/admin/commandes?vue=liste&commande=${ouverte.numero}`}
              className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-control border-2 border-brun bg-blanc px-3.5 font-label text-16 font-bold text-brun no-underline"
            >
              Voir la commande
              <ArrowRightIcon size={16} weight="bold" aria-hidden />
            </Link>
          </div>
        )}
      </Sheet>
    </>
  );
}
