"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, EnvelopeSimpleIcon, PhoneIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Champ, ChampMotDePasse, ChampTelephone, adresseSuite, montrerErreur } from "@/components/site/champs-compte";
import { useSession } from "@/components/site/session";
import { connexionSchema, champsEnErreur, type Champs } from "@/lib/compte/schema";
import { cn } from "@/lib/utils";
import { useUi } from "@/stores/panier";
import { connecter } from "../../compte/actions";

const saluer = (prenom?: string | null) => `Connecté. ${new Date().getHours() < 18 ? "Bonjour" : "Bonsoir"}${prenom ? `, ${prenom}` : ""} !`;

export function ConnexionClient() {
  const router = useRouter();
  const etat = useSession((s) => s.etat);
  const afficherToast = useUi((s) => s.afficherToast);
  const [par, setPar] = useState<"tel" | "mail">("tel");
  const [tel, setTel] = useState("");
  const [mail, setMail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreurs, setErreurs] = useState<Champs>({});
  const [erreurServeur, setErreurServeur] = useState("");
  const [envoi, demarrer] = useTransition();

  // Déjà connecté : direction l'espace compte (ou la page demandée).
  useEffect(() => {
    if (etat === "connecte" && !envoi) router.replace(adresseSuite());
  }, [etat, envoi, router]);

  const choisir = (p: "tel" | "mail") => {
    setPar(p);
    setErreurs({});
    setErreurServeur("");
  };

  const envoyer = (e: React.FormEvent) => {
    e.preventDefault();
    setErreurServeur("");
    const donnees = { par, identifiant: par === "tel" ? tel : mail, motDePasse };
    const v = connexionSchema.safeParse(donnees);
    if (!v.success) {
      const c = champsEnErreur(v.error);
      setErreurs(c);
      return montrerErreur(c, ["identifiant", "motDePasse"]);
    }
    setErreurs({});
    demarrer(async () => {
      const res = await connecter(donnees);
      if (!res.ok) {
        setErreurServeur(res.message);
        if (res.champs) setErreurs(res.champs);
        return;
      }
      await useSession.getState().charger();
      afficherToast(saluer(useSession.getState().profil?.prenom));
      router.replace(adresseSuite(res.destination));
      router.refresh();
    });
  };

  return (
    <form noValidate onSubmit={envoyer} className="flex flex-col gap-5">
      <h1 className="m-0 font-display text-56 leading-[.9] font-normal min-[760px]:text-[84px]">Bon retour.</h1>
      <p className="m-0 text-17 leading-normal">Connectez-vous pour retrouver vos adresses et recommander en deux clics.</p>

      <div role="radiogroup" aria-label="Se connecter avec" className="grid grid-cols-2 overflow-hidden rounded-control border-2 border-brun bg-blanc">
        {(
          [
            ["tel", "Téléphone", PhoneIcon],
            ["mail", "E-mail", EnvelopeSimpleIcon],
          ] as const
        ).map(([p, libelle, Icone], i) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={par === p}
            onClick={() => choisir(p)}
            className={cn(
              "flex min-h-12 cursor-pointer items-center justify-center gap-2 border-0 font-label text-17 font-bold text-brun",
              i === 1 && "border-l-2 border-brun",
              par === p ? "bg-jaune" : "bg-blanc",
            )}
          >
            <Icone weight="bold" aria-hidden />
            {libelle}
          </button>
        ))}
      </div>

      {par === "tel" ? (
        <ChampTelephone nom="identifiant" label="Numéro de téléphone" valeur={tel} onValeur={(v) => (setTel(v), setErreurs((e) => ({ ...e, identifiant: "" })))} erreur={erreurs.identifiant} />
      ) : (
        <Champ
          nom="identifiant"
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          placeholder="awa@exemple.ci"
          maxLength={120}
          valeur={mail}
          onValeur={(v) => (setMail(v), setErreurs((e) => ({ ...e, identifiant: "" })))}
          erreur={erreurs.identifiant}
        />
      )}
      <ChampMotDePasse
        nom="motDePasse"
        label="Mot de passe"
        valeur={motDePasse}
        onValeur={(v) => (setMotDePasse(v), setErreurs((e) => ({ ...e, motDePasse: "" })))}
        erreur={erreurs.motDePasse}
        coin={
          <Link href="/mot-de-passe-oublie" className="flex min-h-11 items-center text-[15px] text-brun underline decoration-jaune decoration-[3px] hover:text-orange">
            Mot de passe oublié ?
          </Link>
        }
      />

      {erreurServeur && (
        <p role="alert" className="m-0 flex items-center gap-2 rounded-control border-2 border-erreur bg-blanc px-3 py-2.5 text-16 text-erreur">
          <WarningCircleIcon size={20} weight="bold" className="shrink-0" aria-hidden />
          {erreurServeur}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth iconRight={ArrowRightIcon} disabled={envoi}>
        {envoi ? "Connexion…" : "Se connecter"}
      </Button>
      <div className="flex flex-wrap items-center gap-3 border-t-2 border-dotted border-brun pt-[18px] text-16">
        <span>Pas encore de compte ?</span>
        <Button asChild variant="ghost">
          <Link href="/inscription">Créer un compte</Link>
        </Button>
      </div>
    </form>
  );
}
