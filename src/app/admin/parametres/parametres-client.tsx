"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input, Switch } from "@/components/ui/forms";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { montant, ORDRE_JOURS } from "@/lib/equipe/catalogue";
import { cn } from "@/lib/utils";
import { enregistrerHoraires, enregistrerRestaurant } from "./actions";

const JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
type Horaire = { jour: number; ouverture: string; fermeture: string; ferme: boolean };
type Restaurant = {
  adresse: string;
  telephone: string;
  whatsapp: string | null;
  email: string | null;
  temps_preparation_minutes: number;
  minimum_livraison: number;
  livraison_offerte_des: number;
  sauces_offertes: number;
  fermeture_temporaire: boolean;
  message_fermeture: string | null;
};

const hm = (t: string) => t.slice(0, 5);
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function ParametresClient({ restaurant, horaires }: { restaurant: Restaurant; horaires: Horaire[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 min-[1200px]:grid-cols-2">
      <Horaires initiaux={horaires} />
      <Etablissement initial={restaurant} />
    </div>
  );
}

function Section({ titre, children, onEnregistrer, envoi }: { titre: string; children: React.ReactNode; onEnregistrer: () => void; envoi: boolean }) {
  return (
    <section className="flex flex-col gap-4 rounded-card border-2 border-brun bg-blanc p-4 min-[760px]:p-5">
      <h2 className="m-0 font-label text-24 font-bold">{titre}</h2>
      {children}
      <div>
        <Button icon={CheckIcon} onClick={onEnregistrer} disabled={envoi}>
          {envoi ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </div>
    </section>
  );
}

function Horaires({ initiaux }: { initiaux: Horaire[] }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [h, setH] = useState(initiaux.map((x) => ({ ...x, ouverture: hm(x.ouverture), fermeture: hm(x.fermeture) })));
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoi, demarrer] = useTransition();
  const maj = (jour: number, champs: Partial<Horaire>) => setH((l) => l.map((x) => (x.jour === jour ? { ...x, ...champs } : x)));

  const enregistrer = () =>
    demarrer(async () => {
      const r = await enregistrerHoraires(h);
      if (!r.ok) {
        setErreurs(r.champs ?? {});
        return montrer(r.message, "erreur");
      }
      setErreurs({});
      montrer("Horaires enregistrés : le site et les créneaux de commande suivent.");
      router.refresh();
    });

  return (
    <Section titre="Horaires d'ouverture" onEnregistrer={enregistrer} envoi={envoi}>
      <p className="m-0 text-14 text-brun-80">Une fermeture avant l&apos;ouverture signifie que le service passe minuit (par exemple 10:30 → 01:00).</p>
      <div className="flex flex-col gap-2">
        {ORDRE_JOURS.map((j) => {
          const x = h.find((y) => y.jour === j)!;
          const i = h.indexOf(x);
          const erreur = erreurs[`${i}.fermeture`];
          const minuit = !x.ferme && minutes(x.fermeture) < minutes(x.ouverture);
          return (
            <div key={j} className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 border-t-2 border-creme-fonce pt-2 min-[560px]:grid-cols-[110px_120px_auto_auto]">
              <span className="font-label text-17 font-bold">{JOURS[j]}</span>
              <Switch checked={!x.ferme} onCheckedChange={(o) => maj(j, { ferme: !o })} label={x.ferme ? "Fermé" : "Ouvert"} aria-label={`${JOURS[j]} ouvert`} className="text-16" />
              <span className={cn("col-span-2 flex items-center gap-2 min-[560px]:col-span-1", x.ferme && "invisible")}>
                <input
                  type="time"
                  aria-label={`Ouverture le ${JOURS[j].toLowerCase()}`}
                  value={x.ouverture}
                  onChange={(e) => maj(j, { ouverture: e.target.value })}
                  className="h-11 rounded-control border-2 border-brun bg-blanc px-2 font-body text-16 text-brun"
                />
                <span aria-hidden>→</span>
                <input
                  type="time"
                  aria-label={`Fermeture le ${JOURS[j].toLowerCase()}`}
                  value={x.fermeture}
                  aria-invalid={erreur ? true : undefined}
                  onChange={(e) => maj(j, { fermeture: e.target.value })}
                  className={cn("h-11 rounded-control border-2 bg-blanc px-2 font-body text-16 text-brun", erreur ? "border-erreur" : "border-brun")}
                />
              </span>
              <span className={cn("col-span-2 text-14 min-[560px]:col-span-1", erreur ? "text-erreur" : "text-brun-80")}>{erreur || (minuit ? "jusqu'au lendemain" : "")}</span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function Etablissement({ initial }: { initial: Restaurant }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const [v, setV] = useState({
    adresse: initial.adresse,
    telephone: initial.telephone,
    whatsapp: initial.whatsapp ?? "",
    email: initial.email ?? "",
    temps_preparation_minutes: String(initial.temps_preparation_minutes),
    minimum_livraison: String(initial.minimum_livraison),
    livraison_offerte_des: String(initial.livraison_offerte_des),
    sauces_offertes: String(initial.sauces_offertes),
    fermeture_temporaire: initial.fermeture_temporaire,
    message_fermeture: initial.message_fermeture ?? "",
  });
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoi, demarrer] = useTransition();
  const maj = (c: Partial<typeof v>) => {
    setV((x) => ({ ...x, ...c }));
    setErreurs((e) => {
      const n = { ...e };
      for (const k of Object.keys(c)) delete n[k];
      return n;
    });
  };

  const enregistrer = () =>
    demarrer(async () => {
      const r = await enregistrerRestaurant({
        ...v,
        temps_preparation_minutes: montant(v.temps_preparation_minutes),
        minimum_livraison: montant(v.minimum_livraison),
        livraison_offerte_des: montant(v.livraison_offerte_des),
        sauces_offertes: montant(v.sauces_offertes),
      });
      if (!r.ok) {
        setErreurs(r.champs ?? {});
        return montrer(r.message, "erreur");
      }
      montrer("Paramètres enregistrés.");
      router.refresh();
    });

  return (
    <Section titre="Restaurant et règles de commande" onEnregistrer={enregistrer} envoi={envoi}>
      <div className="grid grid-cols-1 gap-4 min-[560px]:grid-cols-2">
        <div className="min-[560px]:col-span-2">
          <Input label="Adresse" value={v.adresse} onChange={(e) => maj({ adresse: e.target.value })} error={erreurs.adresse} />
        </div>
        <Input label="Téléphone" type="tel" value={v.telephone} onChange={(e) => maj({ telephone: e.target.value })} error={erreurs.telephone} />
        <Input label="WhatsApp (facultatif)" type="tel" value={v.whatsapp} onChange={(e) => maj({ whatsapp: e.target.value })} error={erreurs.whatsapp} />
        <div className="min-[560px]:col-span-2">
          <Input label="E-mail (facultatif)" type="email" value={v.email} onChange={(e) => maj({ email: e.target.value })} error={erreurs.email} />
        </div>
        <Input
          label="Temps de préparation (min)"
          inputMode="numeric"
          value={v.temps_preparation_minutes}
          onChange={(e) => maj({ temps_preparation_minutes: e.target.value })}
          error={erreurs.temps_preparation_minutes}
        />
        <Input
          label="Sauces offertes par plat"
          inputMode="numeric"
          value={v.sauces_offertes}
          onChange={(e) => maj({ sauces_offertes: e.target.value })}
          error={erreurs.sauces_offertes}
        />
        <Input
          label="Minimum en livraison (FCFA)"
          inputMode="numeric"
          value={v.minimum_livraison}
          onChange={(e) => maj({ minimum_livraison: e.target.value })}
          error={erreurs.minimum_livraison}
        />
        <Input
          label="Livraison offerte dès (FCFA)"
          inputMode="numeric"
          value={v.livraison_offerte_des}
          onChange={(e) => maj({ livraison_offerte_des: e.target.value })}
          error={erreurs.livraison_offerte_des}
          hint="0 = jamais offerte"
        />
      </div>
      <div className="flex flex-col gap-3 rounded-control bg-creme-fonce p-3">
        <Switch
          checked={v.fermeture_temporaire}
          onCheckedChange={(f) => maj({ fermeture_temporaire: f })}
          label="Fermeture temporaire (plus aucune commande immédiate)"
          className="text-16"
        />
        <Input
          label="Message affiché aux clients (facultatif)"
          value={v.message_fermeture}
          maxLength={160}
          onChange={(e) => maj({ message_fermeture: e.target.value })}
          error={erreurs.message_fermeture}
          placeholder="Fermé pour inventaire, retour demain à 10 h 30."
        />
      </div>
    </Section>
  );
}
