"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  CheckIcon,
  HeartIcon,
  HouseIcon,
  LockSimpleIcon,
  MapPinIcon,
  MopedIcon,
  PaperPlaneRightIcon,
  PencilSimpleIcon,
  PepperIcon,
  PlusIcon,
  ReceiptIcon,
  SignOutIcon,
  StarIcon,
  TrashIcon,
  UserIcon,
  WarningCircleIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ChefAvatar } from "@/components/ui/brand";
import { Sticker } from "@/components/ui/display";
import { Checkbox } from "@/components/ui/forms";
import { ProductCard } from "@/components/ui/product-card";
import { useCarte } from "@/components/site/carte-provider";
import { Champ, ChampMotDePasse, Erreur, champCls, montrerErreur } from "@/components/site/champs-compte";
import { useAjouter } from "@/components/site/fiche-produit";
import { useSession } from "@/components/site/session";
import { FONDS_PHOTO, TON_STICKER } from "@/lib/carte/config";
import { SELECTION_VIDE, type Selection } from "@/lib/carte/types";
import { adresseSchema, avisSchema, champsEnErreur, motDePasseSchema, profilSchema, telephoneLisible, type Champs, type Resultat } from "@/lib/compte/schema";
import type { Json } from "@/lib/supabase/types";
import { useMaintenant } from "@/lib/use-maintenant";
import { cn, formatFCFA } from "@/lib/utils";
import { usePanier, useUi } from "@/stores/panier";
import {
  adresseParDefaut,
  basculerFavori,
  changerMotDePasse,
  deconnecter,
  enregistrerAdresse,
  enregistrerProfil,
  publierAvis,
  supprimerAdresse,
} from "./actions";

// Maquette design/zip/Compte.dc.html (vue « compte »).

export type Onglet = "profil" | "adresses" | "commandes" | "favoris" | "avis";

type Statut = "nouvelle" | "acceptee" | "preparation" | "prete" | "livraison" | "livree" | "annulee";

export type DonneesCompte = {
  profil: { prenom: string | null; nom: string | null; telephone: string | null; email: string | null; promos_sms: boolean; created_at: string };
  adresses: { id: string; libelle: string; zone_id: string; quartier: string; repere: string | null; par_defaut: boolean }[];
  commandes: {
    id: string;
    numero: number;
    statut: Statut;
    total: number;
    created_at: string;
    suivi_token: string;
    lignes: { nom: string; produit_id: string | null; quantite: number; selection: Json }[];
  }[];
  favoris: string[];
  avisDonnes: string[];
};

const ONGLETS: [Onglet | "deconnexion", string, Icon][] = [
  ["profil", "Profil", UserIcon],
  ["adresses", "Mes adresses", MapPinIcon],
  ["commandes", "Mes commandes", ReceiptIcon],
  ["favoris", "Mes favoris", HeartIcon],
  ["avis", "Laisser un avis", PepperIcon],
  ["deconnexion", "Déconnexion", SignOutIcon],
];

const STATUTS: Record<Statut, string> = {
  nouvelle: "Reçue",
  acceptee: "Acceptée",
  preparation: "En préparation",
  prete: "Prête",
  livraison: "En livraison",
  livree: "Livrée",
  annulee: "Annulée",
};

const dateLongue = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Abidjan" }).format(new Date(iso));
const moisAnnee = (iso: string) => new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Abidjan" }).format(new Date(iso));
const articles = (c: DonneesCompte["commandes"][number]) => c.lignes.map((l) => `${l.quantite} × ${l.nom}`).join(", ");

function selectionDe(j: Json): Selection {
  const o = (j && typeof j === "object" && !Array.isArray(j) ? j : {}) as Record<string, unknown>;
  const liste = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : []);
  return {
    taille: typeof o.taille === "number" ? o.taille : SELECTION_VIDE.taille,
    viande: typeof o.viande === "number" ? o.viande : SELECTION_VIDE.viande,
    sauces: liste(o.sauces),
    supplements: liste(o.supplements),
  };
}

function MessageServeur({ texte }: { texte: string }) {
  if (!texte) return null;
  return (
    <p role="alert" className="m-0 flex items-center gap-2 rounded-control border-2 border-erreur bg-blanc px-3 py-2.5 text-16 text-erreur">
      <WarningCircleIcon size={20} weight="bold" className="shrink-0" aria-hidden />
      {texte}
    </p>
  );
}

const carteCls = "rounded-card border-2 border-brun bg-blanc shadow-hard";
const titreCls = "m-0 font-label text-32 font-bold";

/** Formulaire branché sur une action serveur : erreurs sous les champs, message général, rafraîchissement. */
function useFormulaire(ordre: string[]) {
  const router = useRouter();
  const afficherToast = useUi((s) => s.afficherToast);
  const [erreurs, setErreurs] = useState<Champs>({});
  const [erreurServeur, setErreurServeur] = useState("");
  const [envoi, demarrer] = useTransition();
  const soumettre = (verif: { success: boolean; error?: Parameters<typeof champsEnErreur>[0] }, action: () => Promise<Resultat>, succes: string, ensuite?: () => void) => {
    setErreurServeur("");
    if (!verif.success && verif.error) {
      const c = champsEnErreur(verif.error);
      setErreurs(c);
      return montrerErreur(c, ordre);
    }
    setErreurs({});
    demarrer(async () => {
      const res = await action();
      if (!res.ok) {
        setErreurServeur(res.message);
        if (res.champs) {
          setErreurs(res.champs);
          montrerErreur(res.champs, ordre);
        }
        return;
      }
      afficherToast(succes);
      ensuite?.();
      router.refresh();
    });
  };
  const effacer = (k: string) => setErreurs((e) => ({ ...e, [k]: "" }));
  return { erreurs, erreurServeur, envoi, soumettre, effacer };
}

/* Profil -------------------------------------------------------------------- */

function Profil({ profil }: { profil: DonneesCompte["profil"] }) {
  const [v, setV] = useState({
    prenom: profil.prenom ?? "",
    nom: profil.nom ?? "",
    telephone: telephoneLisible(profil.telephone),
    email: profil.email ?? "",
  });
  const [promosSms, setPromosSms] = useState(profil.promos_sms);
  const f = useFormulaire(["prenom", "nom", "telephone", "email"]);
  const champ = (k: keyof typeof v) => ({ nom: k, valeur: v[k], erreur: f.erreurs[k], onValeur: (x: string) => (setV((s) => ({ ...s, [k]: x })), f.effacer(k)) });

  const [mdp, setMdp] = useState({ nouveau: "", confirmation: "" });
  const g = useFormulaire(["nouveau", "confirmation"]);

  return (
    <>
      <h2 className={titreCls}>Profil</h2>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const d = { ...v, promosSms };
          f.soumettre(profilSchema.safeParse(d), () => enregistrerProfil(d), "Profil enregistré.", () => useSession.getState().charger());
        }}
        className={cn(carteCls, "grid gap-[18px] px-3.5 py-[18px] min-[760px]:grid-cols-2 min-[760px]:p-6")}
      >
        <Champ {...champ("prenom")} label="Prénom" autoComplete="given-name" maxLength={60} />
        <Champ {...champ("nom")} label="Nom" autoComplete="family-name" maxLength={80} />
        <Champ {...champ("telephone")} label="Téléphone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} className="[&_input]:font-label [&_input]:text-18 [&_input]:font-bold" />
        <Champ {...champ("email")} label="E-mail" type="email" autoComplete="email" maxLength={120} />
        <div className="col-span-full flex flex-col gap-3">
          <MessageServeur texte={f.erreurServeur} />
        </div>
        <div className="col-span-full flex flex-wrap items-center gap-4 border-t-2 border-dotted border-brun pt-4">
          <Button type="submit" size="lg" icon={CheckIcon} disabled={f.envoi}>
            {f.envoi ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Checkbox checked={promosSms} onCheckedChange={(c) => setPromosSms(c === true)} label="Recevoir les promos par SMS" />
        </div>
      </form>

      <h2 className={cn(titreCls, "mt-4 text-24")}>Mot de passe</h2>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          g.soumettre(motDePasseSchema.safeParse(mdp), () => changerMotDePasse(mdp), "Mot de passe modifié.", () => setMdp({ nouveau: "", confirmation: "" }));
        }}
        className={cn(carteCls, "grid items-start gap-[18px] px-3.5 py-[18px] min-[760px]:grid-cols-2 min-[760px]:p-6")}
      >
        <ChampMotDePasse
          nom="nouveau"
          label="Nouveau mot de passe"
          jauge
          autoComplete="new-password"
          valeur={mdp.nouveau}
          onValeur={(x) => (setMdp((s) => ({ ...s, nouveau: x })), g.effacer("nouveau"))}
          erreur={g.erreurs.nouveau}
        />
        <ChampMotDePasse
          nom="confirmation"
          label="Confirmer le mot de passe"
          autoComplete="new-password"
          valeur={mdp.confirmation}
          onValeur={(x) => (setMdp((s) => ({ ...s, confirmation: x })), g.effacer("confirmation"))}
          erreur={g.erreurs.confirmation}
        />
        <div className="col-span-full flex flex-col gap-3">
          <MessageServeur texte={g.erreurServeur} />
          <div>
            <Button type="submit" variant="secondary" icon={LockSimpleIcon} disabled={g.envoi}>
              {g.envoi ? "Modification…" : "Changer le mot de passe"}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}

/* Adresses ------------------------------------------------------------------ */

type FormAdresse = { id: string | null; libelle: string; zoneId: string; quartier: string; repere: string };

function Adresses({ adresses }: { adresses: DonneesCompte["adresses"] }) {
  const router = useRouter();
  const { zones } = useCarte();
  const actives = zones.filter((z) => z.active);
  const afficherToast = useUi((s) => s.afficherToast);
  const [form, setForm] = useState<FormAdresse | null>(null);
  const [confirmer, setConfirmer] = useState<string | null>(null);
  const [occupe, demarrer] = useTransition();
  const f = useFormulaire(["libelle", "quartier", "repere"]);

  const ouvrir = (a?: DonneesCompte["adresses"][number]) => {
    setConfirmer(null);
    setForm(
      a
        ? { id: a.id, libelle: a.libelle, zoneId: a.zone_id, quartier: a.quartier, repere: a.repere ?? "" }
        : { id: null, libelle: "", zoneId: actives[0]?.id ?? "", quartier: "", repere: "" },
    );
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>("[data-addr-form]");
      if (!el) return;
      const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior: reduit ? "auto" : "smooth" });
      el.querySelector<HTMLElement>("input")?.focus({ preventScroll: true });
    }, 30);
  };
  const agir = (action: () => Promise<Resultat>, succes: string) =>
    demarrer(async () => {
      const res = await action();
      afficherToast(res.ok ? succes : res.message);
      setConfirmer(null);
      if (res.ok) {
        useSession.getState().charger();
        router.refresh();
      }
    });

  const champ = (k: "libelle" | "quartier" | "repere") => ({
    nom: k,
    valeur: form?.[k] ?? "",
    erreur: f.erreurs[k],
    onValeur: (x: string) => (setForm((s) => (s ? { ...s, [k]: x } : s)), f.effacer(k)),
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={titreCls}>Mes adresses</h2>
        <Button variant="secondary" icon={PlusIcon} onClick={() => ouvrir()}>
          Ajouter une adresse
        </Button>
      </div>
      {adresses.length === 0 && !form && <p className="m-0 text-17">Aucune adresse enregistrée. Ajoutez-en une pour commander plus vite.</p>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-5">
        {adresses.map((a) => {
          const z = zones.find((x) => x.id === a.zone_id);
          const Icone = /bureau|travail/i.test(a.libelle) ? BriefcaseIcon : /maison|chez/i.test(a.libelle) ? HouseIcon : MapPinIcon;
          return (
            <article key={a.id} aria-label={a.libelle} className={cn(carteCls, "relative flex flex-col gap-3 p-[18px]")}>
              <div className="flex items-start gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-control border-2 border-brun bg-jaune">
                  <Icone size={24} weight="bold" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-label text-[22px] leading-[1.1] font-bold">
                    {a.libelle} · {a.quartier}
                  </span>
                  <span className="text-[15px] text-brun-80">{z?.nom}</span>
                </span>
                {a.par_defaut && (
                  <Sticker tone="orange" tilt={4} size="sm">
                    Par défaut
                  </Sticker>
                )}
              </div>
              <div className="flex flex-col gap-1.5 border-t-2 border-dotted border-brun pt-2.5 text-16 leading-[1.45]">
                {a.repere && (
                  <span className="flex gap-2">
                    <MapPinIcon weight="bold" className="mt-[3px] shrink-0" aria-hidden />
                    {a.repere}
                  </span>
                )}
                {z && (
                  <span className="flex items-center gap-2">
                    <MopedIcon weight="bold" aria-hidden />
                    Frais {formatFCFA(z.frais)} · {z.delai_min} à {z.delai_max} min
                  </span>
                )}
              </div>
              {confirmer === a.id ? (
                <div role="alertdialog" aria-label="Confirmer la suppression" className="flex flex-col gap-2.5 rounded-control border-2 border-erreur bg-creme p-3">
                  <span className="font-label text-17 font-bold">Supprimer « {a.libelle} » ?</span>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" onClick={() => setConfirmer(null)}>
                      Annuler
                    </Button>
                    <Button variant="danger" icon={TrashIcon} disabled={occupe} onClick={() => agir(() => supprimerAdresse(a.id), "Adresse supprimée.")}>
                      Supprimer
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid auto-cols-fr grid-flow-col gap-2">
                  {!a.par_defaut && (
                    <button
                      type="button"
                      disabled={occupe}
                      onClick={() => agir(() => adresseParDefaut(a.id), `« ${a.libelle} » est votre adresse par défaut.`)}
                      className="flex min-h-[52px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border-2 border-brun bg-blanc px-2 py-1.5 text-center font-label text-[15px] leading-[1.15] font-bold text-brun min-[760px]:flex-row min-[760px]:gap-1.5"
                    >
                      <StarIcon size={20} weight="bold" aria-hidden />
                      <span className="min-[760px]:hidden">Par défaut</span>
                      <span className="max-[759px]:hidden">Définir par défaut</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => ouvrir(a)}
                    className="flex min-h-[52px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border-2 border-brun bg-blanc px-2 py-1.5 font-label text-[15px] leading-[1.15] font-bold text-brun min-[760px]:flex-row min-[760px]:gap-1.5"
                  >
                    <PencilSimpleIcon size={20} weight="bold" aria-hidden />
                    Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmer(a.id)}
                    aria-label={`Supprimer ${a.libelle}`}
                    className="flex min-h-[52px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border-2 border-brun bg-blanc px-2 py-1.5 font-label text-[15px] leading-[1.15] font-bold text-erreur min-[760px]:flex-row min-[760px]:gap-1.5"
                  >
                    <TrashIcon size={20} weight="bold" aria-hidden />
                    Supprimer
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {form && (
        <form
          data-addr-form=""
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            f.soumettre(adresseSchema.safeParse(form), () => enregistrerAdresse(form), "Adresse enregistrée.", () => {
              setForm(null);
              useSession.getState().charger();
            });
          }}
          className={cn(carteCls, "grid gap-4 px-3.5 py-[18px] min-[760px]:grid-cols-2 min-[760px]:p-6")}
        >
          <h3 className="col-span-full m-0 font-label text-24 font-bold">{form.id ? "Modifier l'adresse" : "Nouvelle adresse"}</h3>
          <Champ {...champ("libelle")} label="Nom de l'adresse" placeholder="Maison, Bureau, Chez maman…" maxLength={40} />
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="font-label text-16 font-bold">Commune</span>
            <select value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })} className={cn(champCls(), "cursor-pointer")}>
              {actives.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.nom} · {formatFCFA(z.frais)}
                </option>
              ))}
            </select>
          </label>
          <Champ {...champ("quartier")} label="Quartier" placeholder="Riviera 3" maxLength={120} />
          <Champ {...champ("repere")} label="Repère pour le livreur" placeholder="Derrière la pharmacie, portail vert" maxLength={300} />
          <div className="col-span-full flex flex-col gap-3">
            <MessageServeur texte={f.erreurServeur} />
            <div className="flex flex-wrap gap-2.5">
              <Button type="submit" icon={CheckIcon} disabled={f.envoi}>
                Enregistrer
              </Button>
              <Button variant="ghost" onClick={() => setForm(null)}>
                Annuler
              </Button>
            </div>
          </div>
        </form>
      )}
    </>
  );
}

/* Commandes ----------------------------------------------------------------- */

function Commandes({ commandes, avisDonnes, versAvis }: { commandes: DonneesCompte["commandes"]; avisDonnes: string[]; versAvis: (id: string) => void }) {
  const carte = useCarte();
  const ajouter = usePanier((s) => s.ajouter);
  const ouvrirPanier = useUi((s) => s.ouvrirPanier);
  const afficherToast = useUi((s) => s.afficherToast);
  const enCours = commandes.find((c) => c.statut !== "livree" && c.statut !== "annulee");
  const passees = commandes.filter((c) => c !== enCours);

  const recommander = (c: DonneesCompte["commandes"][number]) => {
    let ajoutes = 0;
    for (const l of c.lignes) {
      const p = carte.produits.find((x) => x.id === l.produit_id);
      if (!p || !p.actif || !p.disponible) continue;
      ajouter(p.id, selectionDe(l.selection), l.quantite);
      ajoutes++;
    }
    if (!ajoutes) return afficherToast("Ces plats ne sont plus disponibles.");
    afficherToast(ajoutes < c.lignes.length ? "Ajouté, sauf les plats épuisés." : `CF-${c.numero} ajoutée au panier`);
    ouvrirPanier();
  };

  if (!commandes.length)
    return (
      <>
        <h2 className={titreCls}>Mes commandes</h2>
        <div className={cn(carteCls, "flex flex-col items-center gap-4 px-6 py-10 text-center")}>
          <div className="relative size-[140px]">
            <div className="size-[140px] overflow-hidden rounded-full border-4 border-brun bg-jaune shadow-hard">
              <ChefAvatar size={132} />
            </div>
            <span className="absolute -bottom-1.5 -left-3.5 flex size-[60px] -rotate-10 items-center justify-center rounded-[12px] border-2 border-brun bg-blanc">
              <ReceiptIcon size={32} weight="bold" aria-hidden />
            </span>
          </div>
          <h3 className="m-0 font-display text-[48px] leading-[.95] font-normal">Pas encore de commande.</h3>
          <p className="m-0 text-17">Votre premier burger vous attend sur la carte.</p>
          <Button asChild size="lg">
            <Link href="/carte">
              Voir la carte
              <ArrowRightIcon size={24} weight="bold" aria-hidden />
            </Link>
          </Button>
        </div>
      </>
    );

  return (
    <>
      <h2 className={titreCls}>Mes commandes</h2>
      {enCours && (
        <div className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-4 rounded-card border-2 border-brun bg-jaune p-[18px] shadow-hard min-[760px]:grid-cols-[56px_minmax(0,1fr)_auto]">
          <span className="flex size-14 items-center justify-center rounded-full border-2 border-brun bg-blanc">
            <MopedIcon size={28} weight="fill" aria-hidden />
          </span>
          <span className="flex min-w-0 flex-col gap-1">
            <span className="font-label text-[15px] font-bold">
              En cours · CF-{enCours.numero} · {dateLongue(enCours.created_at)}
            </span>
            <span className="font-label text-24 leading-[1.1] font-bold">{STATUTS[enCours.statut]}</span>
            <span className="text-16">
              {articles(enCours)} · {formatFCFA(enCours.total)}
            </span>
          </span>
          <Link
            href={`/suivi/${enCours.suivi_token}`}
            className="col-span-full flex min-h-[52px] items-center justify-center gap-2 rounded-control border-2 border-brun bg-brun px-[18px] font-label text-18 font-bold text-creme no-underline hover:text-jaune min-[760px]:col-auto"
          >
            Suivre
            <ArrowRightIcon weight="bold" aria-hidden />
          </Link>
        </div>
      )}
      <div className="flex flex-col gap-3.5">
        {passees.map((c) => {
          const livree = c.statut === "livree";
          const Icone = livree ? CheckCircleIcon : c.statut === "annulee" ? XCircleIcon : ReceiptIcon;
          return (
            <article
              key={c.id}
              aria-label={`Commande CF-${c.numero}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 rounded-card border-2 border-brun bg-blanc px-[18px] py-4 min-[760px]:grid-cols-[minmax(0,1fr)_auto_auto]"
            >
              <span className="flex min-w-0 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2.5">
                  <span className="font-label text-[19px] font-bold">CF-{c.numero}</span>
                  <span className="text-[15px] text-brun-80">{dateLongue(c.created_at)}</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-control border-2 border-brun px-2.5 py-0.5 font-label text-14 font-bold",
                      livree ? "bg-succes text-blanc" : c.statut === "annulee" ? "bg-erreur text-blanc" : "bg-creme-fonce text-brun",
                    )}
                  >
                    <Icone weight="fill" aria-hidden />
                    {STATUTS[c.statut]}
                  </span>
                </span>
                <span className="text-16 leading-[1.45]">{articles(c)}</span>
              </span>
              <span className="font-label text-[22px] font-bold whitespace-nowrap">{formatFCFA(c.total)}</span>
              <div className="col-span-full flex flex-wrap gap-2 min-[760px]:col-auto">
                <Button variant="secondary" icon={ArrowCounterClockwiseIcon} onClick={() => recommander(c)}>
                  Recommander
                </Button>
                {livree && !avisDonnes.includes(c.id) && (
                  <Button variant="ghost" icon={PepperIcon} onClick={() => versAvis(c.id)}>
                    Laisser un avis
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

/* Favoris ------------------------------------------------------------------- */

function Favoris({ favoris }: { favoris: string[] }) {
  const router = useRouter();
  const carte = useCarte();
  const ajouter = useAjouter();
  const afficherToast = useUi((s) => s.afficherToast);
  const [retires, setRetires] = useState<string[]>([]);
  const liste = favoris.filter((id) => !retires.includes(id)).flatMap((id) => carte.produits.filter((p) => p.id === id && p.actif));

  const retirer = async (id: string, nom: string) => {
    setRetires((r) => [...r, id]);
    const res = await basculerFavori(id);
    if (!res.ok) {
      setRetires((r) => r.filter((x) => x !== id));
      return afficherToast("Impossible de retirer ce favori.");
    }
    useSession.getState().setFavori(id, false);
    afficherToast(`${nom} retiré des favoris`);
    router.refresh();
  };

  return (
    <>
      <h2 className={titreCls}>Mes favoris</h2>
      {!liste.length && (
        <div className="flex flex-wrap items-center gap-4 rounded-card border-2 border-brun bg-blanc p-7 text-17">
          <HeartIcon size={48} weight="duotone" className="text-orange" aria-hidden />
          <span className="flex-[1_1_220px]">Aucun favori. Touchez le cœur sur une fiche produit pour le retrouver ici.</span>
          <Button asChild>
            <Link href="/carte">
              Voir la carte
              <ArrowRightIcon size={20} weight="bold" aria-hidden />
            </Link>
          </Button>
        </div>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-6">
        {liste.map((p, i) => (
          <div key={p.id} data-pid={p.id} className="flex min-w-0 flex-col gap-2">
            <ProductCard
              name={p.nom}
              description={p.description ?? undefined}
              price={p.prix}
              was={p.prix_barre ?? undefined}
              image={p.image ?? undefined}
              sticker={!p.disponible ? "Épuisé" : (p.sticker ?? undefined)}
              stickerTone={p.sticker ? (TON_STICKER[p.sticker] ?? "orange") : "orange"}
              soldOut={!p.disponible}
              photoBg={FONDS_PHOTO[i % 3]}
              onClick={() => useUi.getState().ouvrirFiche(p.id)}
              onAdd={() => ajouter(p, undefined, 1, document.querySelector(`[data-pid="${p.id}"] img`))}
            />
            <button
              type="button"
              onClick={() => retirer(p.id, p.nom)}
              aria-label={`Retirer ${p.nom} des favoris`}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border-2 border-brun bg-blanc font-label text-16 font-bold text-brun"
            >
              <HeartIcon size={20} weight="fill" className="text-orange" aria-hidden />
              Retirer des favoris
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

/* Avis ---------------------------------------------------------------------- */

const NOTES = ["", "Pas terrible", "Moyen", "Bien", "Très bon", "Ça a bien craqué"];

function Avis({ commandes, choix }: { commandes: DonneesCompte["commandes"]; choix: string | null }) {
  const livrees = commandes.filter((c) => c.statut === "livree");
  const [commandeId, setCommandeId] = useState(choix ?? livrees[0]?.id ?? "");
  const commande = livrees.find((c) => c.id === commandeId) ?? livrees[0];
  const [plat, setPlat] = useState(commande?.lignes[0]?.nom ?? "");
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState("");
  const [envoye, setEnvoye] = useState<string | null>(null);
  const f = useFormulaire(["note", "texte"]);

  if (!livrees.length)
    return (
      <>
        <h2 className={titreCls}>Laisser un avis</h2>
        <p className="m-0 text-17">Vous pourrez donner votre avis dès qu&apos;une commande vous aura été livrée.</p>
      </>
    );

  if (envoye)
    return (
      <>
        <h2 className={titreCls}>Laisser un avis</h2>
        <div role="status" className={cn(carteCls, "flex flex-wrap items-center gap-[18px] p-6")}>
          <div className="size-24 shrink-0 overflow-hidden rounded-full border-[3px] border-brun bg-jaune">
            <ChefAvatar size={90} />
          </div>
          <span className="flex flex-[1_1_240px] flex-col gap-1.5">
            <span className="font-display text-[44px] leading-[.95]">Merci pour l&apos;avis !</span>
            <span className="text-16">{envoye}</span>
          </span>
          <Button
            variant="ghost"
            onClick={() => {
              setEnvoye(null);
              setNote(0);
              setTexte("");
            }}
          >
            Noter un autre plat
          </Button>
        </div>
      </>
    );

  return (
    <>
      <h2 className={titreCls}>Laisser un avis</h2>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!commande) return;
          const d = { commandeId: commande.id, plat, note, texte };
          f.soumettre(avisSchema.safeParse(d), () => publierAvis(d), "Avis envoyé.", () =>
            setEnvoye(`${note} piment${note > 1 ? "s" : ""} sur 5 pour ${plat} (CF-${commande.numero}). Il apparaîtra sur le site après relecture.`),
          );
        }}
        className={cn(carteCls, "flex flex-col gap-[18px] px-3.5 py-[18px] min-[760px]:p-6")}
      >
        <div className="grid gap-4 min-[760px]:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="font-label text-16 font-bold">Commande livrée</span>
            <select
              value={commande?.id}
              onChange={(e) => {
                setCommandeId(e.target.value);
                setPlat(livrees.find((c) => c.id === e.target.value)?.lignes[0]?.nom ?? "");
              }}
              className={cn(champCls(), "cursor-pointer")}
            >
              {livrees.map((c) => (
                <option key={c.id} value={c.id}>
                  CF-{c.numero} · {dateLongue(c.created_at)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="font-label text-16 font-bold">Plat concerné</span>
            <select value={plat} onChange={(e) => setPlat(e.target.value)} className={cn(champCls(), "cursor-pointer")}>
              {[...new Set(commande?.lignes.map((l) => l.nom))].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-col gap-1.5">
          <span id="note-label" className="font-label text-16 font-bold">
            Votre note
          </span>
          <div role="radiogroup" aria-labelledby="note-label" data-field="note" tabIndex={-1} className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={note === n}
                aria-label={`${n} sur 5`}
                onClick={() => (setNote(n), f.effacer("note"))}
                className={cn("flex size-[52px] cursor-pointer items-center justify-center border-0 bg-transparent p-0", n <= note ? "text-orange" : "text-brun-80")}
              >
                <PepperIcon size={40} weight={n <= note ? "fill" : "bold"} aria-hidden />
              </button>
            ))}
          </div>
          <span className={cn("text-[15px]", f.erreurs.note ? "text-erreur" : "text-brun-80")}>
            {f.erreurs.note || (note ? `${note} sur 5 · ${NOTES[note]}` : "De 1 à 5 piments.")}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="contents">
            <span className="font-label text-16 font-bold">Votre avis</span>
            <textarea
              data-field="texte"
              rows={4}
              maxLength={400}
              value={texte}
              onChange={(e) => (setTexte(e.target.value), f.effacer("texte"))}
              placeholder="Livré chaud ? Assez croustillant ? Dites-nous tout."
              aria-invalid={!!f.erreurs.texte || undefined}
              aria-describedby={f.erreurs.texte ? "err-texte" : undefined}
              className={cn(champCls(f.erreurs.texte), "resize-y py-3 leading-normal")}
            />
          </label>
          <span className="flex justify-between gap-3 text-[15px]">
            <Erreur id="err-texte" texte={f.erreurs.texte} />
            <span className="ml-auto text-brun-80">{texte.length} / 400</span>
          </span>
        </div>
        <MessageServeur texte={f.erreurServeur} />
        <div>
          <Button type="submit" size="lg" icon={PaperPlaneRightIcon} disabled={f.envoi}>
            {f.envoi ? "Envoi…" : "Publier l'avis"}
          </Button>
        </div>
      </form>
    </>
  );
}

/* Page ---------------------------------------------------------------------- */

export function CompteClient({ donnees, ongletInitial }: { donnees: DonneesCompte; ongletInitial: Onglet }) {
  const router = useRouter();
  const afficherToast = useUi((s) => s.afficherToast);
  const maintenant = useMaintenant();
  const [onglet, setOnglet] = useState<Onglet>(ongletInitial);
  const [avisPour, setAvisPour] = useState<string | null>(null);
  const [sortie, demarrer] = useTransition();
  const p = donnees.profil;

  // L'onglet est gardé dans l'adresse (?onglet=adresses) pour pouvoir y revenir.
  useEffect(() => {
    const u = new URL(window.location.href);
    if (onglet === "profil") u.searchParams.delete("onglet");
    else u.searchParams.set("onglet", onglet);
    window.history.replaceState(window.history.state, "", u);
    // Mobile : l'onglet actif reste visible dans la barre qui défile.
    const nav = document.querySelector<HTMLElement>('nav[aria-label="Mon compte"]');
    const actif = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && actif && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: actif.offsetLeft - 16 });
  }, [onglet]);

  const aller = (o: Onglet) => {
    setOnglet(o);
    window.scrollTo({ top: 0 });
  };
  const sortir = () =>
    demarrer(async () => {
      await deconnecter();
      useSession.getState().oublier();
      afficherToast("Vous êtes déconnecté.");
      router.replace("/connexion");
      router.refresh();
    });

  const salut = maintenant && maintenant.getUTCHours() >= 18 ? "Bonsoir" : "Bonjour";
  const nb = donnees.commandes.length;

  return (
    <div className="mx-auto box-border max-w-site px-4 pt-6 pb-24 min-[760px]:px-8 min-[760px]:pt-12 min-[760px]:pb-[120px]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 min-[760px]:mb-9">
        <h1 className="m-0 font-display text-56 leading-[.9] font-normal min-[760px]:text-[84px]">
          {salut}
          {p.prenom ? `, ${p.prenom}` : ""}.
        </h1>
        <span className="text-16 text-brun-80">
          Membre depuis {moisAnnee(p.created_at)} · {nb} commande{nb > 1 ? "s" : ""}
        </span>
      </div>
      <div className="grid items-start gap-5 min-[760px]:grid-cols-[260px_minmax(0,1fr)] min-[760px]:gap-10">
        <nav
          aria-label="Mon compte"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-0.5 pb-1.5 [scrollbar-width:none] min-[760px]:sticky min-[760px]:top-[136px] min-[760px]:mx-0 min-[760px]:flex-col min-[760px]:gap-1.5 min-[760px]:overflow-visible min-[760px]:border-r-2 min-[760px]:border-dotted min-[760px]:border-brun min-[760px]:px-0 min-[760px]:pr-5"
        >
          {ONGLETS.map(([cle, libelle, Icone]) => {
            const actif = cle === onglet;
            return (
              <button
                key={cle}
                type="button"
                aria-current={actif ? "page" : undefined}
                disabled={cle === "deconnexion" && sortie}
                onClick={() => (cle === "deconnexion" ? sortir() : aller(cle))}
                className={cn(
                  "flex min-h-12 shrink-0 cursor-pointer items-center gap-2.5 rounded-control border-2 px-3.5 text-left font-label text-17 font-bold whitespace-nowrap",
                  actif ? "border-brun bg-jaune shadow-hard-sm" : "border-brun bg-blanc min-[760px]:border-transparent min-[760px]:bg-transparent",
                  cle === "deconnexion" ? "text-erreur" : "text-brun",
                )}
              >
                <Icone size={20} weight={actif ? "fill" : "bold"} aria-hidden />
                {libelle}
              </button>
            );
          })}
        </nav>
        <section className="flex min-w-0 flex-col gap-5">
          {onglet === "profil" && <Profil profil={p} />}
          {onglet === "adresses" && <Adresses adresses={donnees.adresses} />}
          {onglet === "commandes" && (
            <Commandes
              commandes={donnees.commandes}
              avisDonnes={donnees.avisDonnes}
              versAvis={(id) => {
                setAvisPour(id);
                aller("avis");
              }}
            />
          )}
          {onglet === "favoris" && <Favoris favoris={donnees.favoris} />}
          {onglet === "avis" && <Avis key={avisPour ?? "avis"} commandes={donnees.commandes} choix={avisPour} />}
        </section>
      </div>
    </div>
  );
}
