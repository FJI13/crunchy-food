"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/forms";
import { Champ, ChampMotDePasse, ChampTelephone, adresseSuite, montrerErreur } from "@/components/site/champs-compte";
import { useSession } from "@/components/site/session";
import { champsEnErreur, inscriptionSchema, type Champs } from "@/lib/compte/schema";
import { useUi } from "@/stores/panier";
import { inscrire } from "../../compte/actions";

const ORDRE = ["prenom", "nom", "telephone", "email", "motDePasse"];

export function InscriptionClient() {
  const router = useRouter();
  const etat = useSession((s) => s.etat);
  const afficherToast = useUi((s) => s.afficherToast);
  const [v, setV] = useState({ prenom: "", nom: "", telephone: "", email: "", motDePasse: "" });
  const [promosSms, setPromosSms] = useState(true);
  const [erreurs, setErreurs] = useState<Champs>({});
  const [erreurServeur, setErreurServeur] = useState("");
  const [envoi, demarrer] = useTransition();

  useEffect(() => {
    if (etat === "connecte" && !envoi) router.replace(adresseSuite());
  }, [etat, envoi, router]);

  const champ = (k: keyof typeof v) => ({
    nom: k,
    valeur: v[k],
    erreur: erreurs[k],
    onValeur: (x: string) => {
      setV((s) => ({ ...s, [k]: x }));
      setErreurs((e) => ({ ...e, [k]: "" }));
    },
  });

  const envoyer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErreurServeur("");
    const piege = String(new FormData(e.currentTarget).get("site") ?? "");
    const donnees = { ...v, promosSms };
    const ok = inscriptionSchema.safeParse(donnees);
    if (!ok.success) {
      const c = champsEnErreur(ok.error);
      setErreurs(c);
      return montrerErreur(c, ORDRE);
    }
    setErreurs({});
    demarrer(async () => {
      const res = await inscrire(donnees, piege);
      if (!res.ok) {
        setErreurServeur(res.message);
        if (res.champs) {
          setErreurs(res.champs);
          montrerErreur(res.champs, ORDRE);
        }
        return;
      }
      await useSession.getState().charger();
      afficherToast("Compte créé. Bienvenue !");
      router.replace(adresseSuite());
      router.refresh();
    });
  };

  return (
    <form noValidate onSubmit={envoyer} className="flex flex-col gap-5">
      <Link href="/connexion" className="flex min-h-11 items-center gap-2 self-start font-label text-17 font-bold text-brun no-underline hover:text-orange">
        <ArrowLeftIcon weight="bold" aria-hidden />
        J&apos;ai déjà un compte
      </Link>
      <h1 className="m-0 font-display text-56 leading-[.9] font-normal min-[760px]:text-[84px]">Créer un compte.</h1>
      {/* Piège à robots : invisible pour les personnes, ignoré par les lecteurs d'écran. */}
      <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px opacity-0" />
      <div className="grid gap-4 min-[760px]:grid-cols-2">
        <Champ {...champ("prenom")} label="Prénom" autoComplete="given-name" maxLength={60} />
        <Champ {...champ("nom")} label="Nom" autoComplete="family-name" maxLength={80} />
      </div>
      <ChampTelephone {...champ("telephone")} label="Téléphone" aide="Le livreur vous appelle à ce numéro." />
      <Champ {...champ("email")} label="E-mail" type="email" autoComplete="email" placeholder="awa@exemple.ci" maxLength={120} />
      <ChampMotDePasse {...champ("motDePasse")} label="Mot de passe" jauge autoComplete="new-password" />
      <Checkbox
        checked={promosSms}
        onCheckedChange={(c) => setPromosSms(c === true)}
        label="Recevoir les promos par SMS"
        hint="Une à deux fois par mois. Désinscription en répondant STOP."
      />
      {erreurServeur && (
        <p role="alert" className="m-0 flex items-center gap-2 rounded-control border-2 border-erreur bg-blanc px-3 py-2.5 text-16 text-erreur">
          <WarningCircleIcon size={20} weight="bold" className="shrink-0" aria-hidden />
          {erreurServeur}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth iconRight={ArrowRightIcon} disabled={envoi}>
        {envoi ? "Création…" : "Créer mon compte"}
      </Button>
    </form>
  );
}
