"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyIcon, LockSimpleIcon, PhoneIcon, PlusIcon, UserPlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { Dialog } from "@/components/ui/feedback";
import { Input, Switch } from "@/components/ui/forms";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { montant } from "@/lib/equipe/catalogue";
import { telephoneLisible } from "@/lib/compte/schema";
import { cn } from "@/lib/utils";
import { activerLivreur, changerStatutLivreur, creerLivreur, definirPin, majZone } from "./actions";

type Zone = { id: string; nom: string; frais: number; delai_min: number; delai_max: number; active: boolean };
export type LivreurAdmin = {
  id: string;
  prenom: string | null;
  nom: string | null;
  telephone: string | null;
  actif: boolean;
  statut: "disponible" | "en_course" | "hors_service";
  essais: number;
  derniere_connexion: string | null;
  livrees: number;
  enCours: number;
};

const STATUTS_LIVREUR = { disponible: "Disponible", en_course: "En course", hors_service: "Hors service" } as const;
const champ = "h-10 w-full min-w-0 rounded-control border-2 bg-blanc px-2.5 font-body text-16 text-brun";

export function LivraisonClient({ zones, livreurs }: { zones: Zone[]; livreurs: LivreurAdmin[] }) {
  const [nouveau, setNouveau] = useState(false);
  const [pinPour, setPinPour] = useState<LivreurAdmin | null>(null);
  const actifs = livreurs.filter((l) => l.actif);
  const inactifs = livreurs.filter((l) => !l.actif);

  return (
    <>
      <section aria-labelledby="titre-zones" className="flex flex-col gap-3">
        <h2 id="titre-zones" className="m-0 font-label text-24 font-bold">
          Communes desservies
        </h2>
        <div className="relative overflow-x-auto rounded-card border-2 border-brun bg-blanc">
          <table className="w-full min-w-[720px] border-collapse text-left text-16">
            <thead>
              <tr className="border-b-2 border-brun bg-creme-fonce font-label text-14">
                {["Commune", "Frais (FCFA)", "Délai min (min)", "Délai max (min)", "Livrée"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2.5 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <LigneZone key={z.id} zone={z} />
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-14 text-brun-80">Les changements s&apos;appliquent tout de suite au panier, à la commande et à la page Contact.</p>
      </section>

      <section aria-labelledby="titre-livreurs" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="titre-livreurs" className="m-0 flex-1 font-label text-24 font-bold">
            Livreurs
          </h2>
          <Button icon={UserPlusIcon} onClick={() => setNouveau(true)}>
            Nouveau livreur
          </Button>
        </div>
        {!livreurs.length && (
          <div className="rounded-card border-2 border-dashed border-brun bg-blanc px-6 py-8 text-center text-16">
            Aucun livreur. Créez le premier : il se connectera sur <strong>/livreur</strong> avec son téléphone et un PIN à 4 chiffres.
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 min-[900px]:grid-cols-2">
          {[...actifs, ...inactifs].map((l) => (
            <CarteLivreur key={l.id} l={l} onPin={() => setPinPour(l)} />
          ))}
        </div>
      </section>

      <DialogueLivreur ouvert={nouveau} onFermer={() => setNouveau(false)} />
      <DialogueRegle livreur={pinPour} onFermer={() => setPinPour(null)} />
    </>
  );
}

function LigneZone({ zone }: { zone: Zone }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [v, setV] = useState({ frais: String(zone.frais), delai_min: String(zone.delai_min), delai_max: String(zone.delai_max), active: zone.active });
  const [erreur, setErreur] = useState("");

  const enregistrer = async (suivant = v) => {
    const d = { id: zone.id, frais: montant(suivant.frais), delai_min: montant(suivant.delai_min), delai_max: montant(suivant.delai_max), active: suivant.active };
    if ([d.frais, d.delai_min, d.delai_max].some(Number.isNaN)) return setErreur("Nombres entiers uniquement.");
    if (d.frais === zone.frais && d.delai_min === zone.delai_min && d.delai_max === zone.delai_max && d.active === zone.active) return setErreur("");
    const r = await majZone(d);
    if (!r.ok) return setErreur(r.message);
    setErreur("");
    montrer(`${zone.nom} enregistrée.`);
    router.refresh();
  };

  return (
    <tr className="border-b-2 border-creme-fonce">
      <th scope="row" className="px-3 py-2 text-left font-label text-16 font-bold">
        {zone.nom}
        {erreur && (
          <span role="alert" className="block font-body text-14 font-normal text-erreur">
            {erreur}
          </span>
        )}
      </th>
      {(["frais", "delai_min", "delai_max"] as const).map((k) => (
        <td key={k} className="px-3 py-2">
          <input
            aria-label={`${k === "frais" ? "Frais" : k === "delai_min" ? "Délai minimum" : "Délai maximum"} pour ${zone.nom}`}
            inputMode="numeric"
            value={v[k]}
            onChange={(e) => setV({ ...v, [k]: e.target.value })}
            onBlur={() => enregistrer()}
            className={cn(champ, erreur ? "border-erreur" : "border-brun")}
          />
        </td>
      ))}
      <td className="px-3 py-2">
        <Switch
          checked={v.active}
          onCheckedChange={(a) => {
            const suivant = { ...v, active: a };
            setV(suivant);
            void enregistrer(suivant);
          }}
          aria-label={`${zone.nom} livrée`}
          label={v.active ? "Oui" : "Non"}
          className="text-16"
        />
      </td>
    </tr>
  );
}

function CarteLivreur({ l, onPin }: { l: LivreurAdmin; onPin: () => void }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [envoi, demarrer] = useTransition();
  const nom = [l.prenom, l.nom].filter(Boolean).join(" ") || "Livreur";
  const bloque = l.essais === 0;

  const agir = (action: () => Promise<{ ok: boolean; message?: string }>, succes: string) =>
    demarrer(async () => {
      const r = await action();
      if (!r.ok) return montrer(r.message ?? "Action impossible.", "erreur");
      montrer(succes);
      router.refresh();
    });

  return (
    <article className={cn("flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4", !l.actif && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex-1 font-label text-18 font-bold">{nom}</span>
        {!l.actif ? <Badge tone="neutre">Désactivé</Badge> : bloque ? <Badge tone="erreur" icon={LockSimpleIcon}>Bloqué (PIN)</Badge> : null}
      </div>
      {l.telephone && (
        <a href={`tel:${l.telephone}`} className="inline-flex min-h-11 items-center gap-2 self-start font-label text-16 font-bold text-brun">
          <PhoneIcon size={16} weight="bold" aria-hidden />
          {telephoneLisible(l.telephone)}
        </a>
      )}
      <span className="text-14 text-brun-80">
        Aujourd&apos;hui : {l.livrees} livrée{l.livrees > 1 ? "s" : ""}, {l.enCours} en cours · essais PIN restants : {l.essais}
      </span>
      {l.actif && (
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-14 font-bold">Statut</span>
          <select
            value={l.statut}
            disabled={envoi}
            onChange={(e) => agir(() => changerStatutLivreur(l.id, e.target.value), `${nom} : ${STATUTS_LIVREUR[e.target.value as LivreurAdmin["statut"]].toLowerCase()}.`)}
            className={cn(champ, "h-11 border-brun")}
          >
            {Object.entries(STATUTS_LIVREUR).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        {l.actif && (
          <Button variant="ghost" size="sm" icon={KeyIcon} onClick={onPin} disabled={envoi}>
            {bloque ? "Débloquer (nouveau PIN)" : "Nouveau PIN"}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          disabled={envoi}
          onClick={() => agir(() => activerLivreur(l.id, !l.actif), `${nom} ${l.actif ? "désactivé" : "réactivé"}.`)}
        >
          {l.actif ? "Désactiver" : "Réactiver"}
        </Button>
      </div>
    </article>
  );
}

function DialogueLivreur({ ouvert, onFermer }: { ouvert: boolean; onFermer: () => void }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [v, setV] = useState({ prenom: "", nom: "", telephone: "", pin: "" });
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoi, demarrer] = useTransition();

  const fermer = () => {
    setV({ prenom: "", nom: "", telephone: "", pin: "" });
    setErreurs({});
    onFermer();
  };
  const creer = () =>
    demarrer(async () => {
      const r = await creerLivreur(v);
      if (!r.ok) {
        setErreurs(r.champs ?? {});
        return r.champs ? undefined : montrer(r.message, "erreur");
      }
      montrer(`Compte de ${v.prenom} créé. Communiquez-lui son PIN de vive voix.`);
      fermer();
      router.refresh();
    });

  return (
    <Dialog
      open={ouvert}
      onOpenChange={(o) => !o && fermer()}
      title="Nouveau livreur"
      description="Il se connecte sur /livreur avec son numéro et son PIN. Après 3 PIN faux, le compte se bloque."
      width={520}
      actions={
        <>
          <Button variant="ghost" onClick={fermer}>
            Annuler
          </Button>
          <Button icon={PlusIcon} onClick={creer} disabled={envoi}>
            {envoi ? "Création…" : "Créer le compte"}
          </Button>
        </>
      }
    >
      <div className="mt-4 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
        <Input label="Prénom" value={v.prenom} onChange={(e) => setV({ ...v, prenom: e.target.value })} error={erreurs.prenom} />
        <Input label="Nom" value={v.nom} onChange={(e) => setV({ ...v, nom: e.target.value })} error={erreurs.nom} />
        <Input
          label="Téléphone"
          type="tel"
          inputMode="tel"
          value={v.telephone}
          onChange={(e) => setV({ ...v, telephone: e.target.value })}
          error={erreurs.telephone}
          placeholder="07 48 21 90 13"
        />
        <Input
          label="PIN (4 chiffres)"
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          value={v.pin}
          onChange={(e) => setV({ ...v, pin: e.target.value.replace(/\D/g, "") })}
          error={erreurs.pin}
        />
      </div>
    </Dialog>
  );
}

function DialogueRegle({ livreur, onFermer }: { livreur: LivreurAdmin | null; onFermer: () => void }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [pin, setPin] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, demarrer] = useTransition();
  const nom = livreur ? [livreur.prenom, livreur.nom].filter(Boolean).join(" ") : "";

  const fermer = () => {
    setPin("");
    setErreur("");
    onFermer();
  };
  const valider = () =>
    livreur &&
    demarrer(async () => {
      const r = await definirPin(livreur.id, pin);
      if (!r.ok) return setErreur(r.message);
      montrer(`Nouveau PIN enregistré pour ${nom}.`);
      fermer();
      router.refresh();
    });

  return (
    <Dialog
      open={!!livreur}
      onOpenChange={(o) => !o && fermer()}
      title="Nouveau PIN"
      description={`${nom} pourra se reconnecter tout de suite avec ce PIN (3 essais).`}
      actions={
        <>
          <Button variant="ghost" onClick={fermer}>
            Annuler
          </Button>
          <Button icon={KeyIcon} onClick={valider} disabled={envoi}>
            Enregistrer le PIN
          </Button>
        </>
      }
    >
      <div className="mt-4">
        <Input
          label="PIN (4 chiffres)"
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          value={pin}
          onChange={(e) => (setPin(e.target.value.replace(/\D/g, "")), setErreur(""))}
          error={erreur}
        />
      </div>
    </Dialog>
  );
}
