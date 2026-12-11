"use client";

import { useState, useTransition } from "react";
import { CheckCircleIcon, CircleIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/feedback";
import { refuserCommande } from "@/app/admin/commandes/actions";
import { MOTIFS_REFUS, numeroCommande, type CommandeAdmin } from "@/lib/equipe/commandes";
import { cn } from "@/lib/utils";
import { useToastAdmin } from "./toast-admin";
import { useCommandesAdmin } from "./veille-commandes";

type Props = { commande: Pick<CommandeAdmin, "id" | "numero" | "statut"> | null; onFermer: () => void; onFait?: () => void };

/** Refus (commande nouvelle) ou annulation (déjà acceptée) avec motif obligatoire. */
export function DialogueRefus({ commande, onFermer, onFait }: Props) {
  const [motif, setMotif] = useState("");
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, demarrer] = useTransition();
  const montrer = useToastAdmin((s) => s.montrer);
  const annulation = commande && commande.statut !== "nouvelle";
  const num = commande ? numeroCommande(commande.numero) : "";

  const fermer = () => {
    setMotif("");
    setMessage("");
    setErreur("");
    onFermer();
  };

  const valider = () => {
    if (!commande) return;
    if (!motif) return setErreur("Choisissez un motif.");
    demarrer(async () => {
      const r = await refuserCommande({ commande: commande.id, motif, message: message || undefined });
      if (!r.ok) return setErreur(r.message);
      montrer(`${num} ${annulation ? "annulée" : "refusée"}.`);
      await useCommandesAdmin.getState().charger();
      fermer();
      onFait?.();
    });
  };

  return (
    <Dialog
      open={!!commande}
      onOpenChange={(o) => !o && fermer()}
      title={`${annulation ? "Annuler" : "Refuser"} ${num} ?`}
      description={
        annulation
          ? "La commande est déjà en cours. Le motif est affiché au client sur son suivi."
          : "Le motif est affiché au client sur son suivi de commande."
      }
      width={520}
      actions={
        <>
          <Button variant="ghost" onClick={fermer}>
            Retour
          </Button>
          <Button variant="danger" icon={XIcon} onClick={valider} disabled={envoi}>
            {envoi ? "Envoi…" : annulation ? "Annuler la commande" : "Refuser la commande"}
          </Button>
        </>
      }
    >
      <div className="mt-4 flex flex-col gap-3">
        <div role="radiogroup" aria-label="Motif" aria-describedby={erreur ? "refus-erreur" : undefined} className="flex flex-wrap gap-2">
          {MOTIFS_REFUS.map((m) => {
            const choisi = motif === m;
            const Glyphe = choisi ? CheckCircleIcon : CircleIcon;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={choisi}
                onClick={() => (setMotif(m), setErreur(""))}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border-2 border-brun px-3 font-label text-16 font-bold text-brun",
                  choisi ? "bg-jaune" : "bg-blanc",
                )}
              >
                <Glyphe size={18} weight={choisi ? "fill" : "bold"} aria-hidden />
                {m}
              </button>
            );
          })}
        </div>
        {erreur && (
          <span id="refus-erreur" role="alert" className="flex items-center gap-1.5 text-16 text-erreur">
            <WarningCircleIcon size={18} weight="bold" aria-hidden />
            {erreur}
          </span>
        )}
        <label htmlFor="refus-message" className="font-label text-16 font-bold">
          Message au client (facultatif)
        </label>
        <textarea
          id="refus-message"
          rows={2}
          maxLength={160}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Désolé, le Bucket est épuisé ce soir."
          className="box-border w-full resize-y rounded-control border-2 border-brun bg-blanc p-3 font-body text-17 text-brun"
        />
      </div>
    </Dialog>
  );
}
