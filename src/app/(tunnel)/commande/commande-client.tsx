"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/site/session";
import { telephoneLisible } from "@/lib/compte/schema";
import type { Icon } from "@phosphor-icons/react";
import {
  CaretDownIcon,
  CaretUpIcon,
  CheckCircleIcon,
  CircleIcon,
  ClockIcon,
  DeviceMobileIcon,
  LockSimpleIcon,
  MapPinIcon,
  MoneyIcon,
  MoonIcon,
  MopedIcon,
  RadioButtonIcon,
  ShieldCheckIcon,
  StorefrontIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ChefLoader } from "@/components/ui/brand";
import { useCarte, useTotaux } from "@/components/site/carte-provider";
import { ImageProduit } from "@/components/site/image-produit";
import { statutHoraires } from "@/lib/carte/horaires";
import { creneaux, heureDe } from "@/lib/carte/creneaux";
import { LOGOS_PAIEMENT } from "@/lib/commande/logos";
import { MOYENS, panierSchema, type Moyen } from "@/lib/commande/schema";
import { useMaintenant } from "@/lib/use-maintenant";
import { cn, formatFCFA } from "@/lib/utils";
import { usePanier, usePanierPret } from "@/stores/panier";
import { passerCommande } from "../actions";

/** Moyens sans logo officiel : une icône. */
const ICONE_MOYEN: Partial<Record<Moyen, Icon>> = { especes: MoneyIcon };
const ORDRE_CHAMPS = ["client.nom", "quartier", "repere", "client.telephone", "numero_paiement"];

const champCls = (erreur?: string) =>
  cn(
    "box-border min-h-[52px] rounded-control border-2 bg-blanc px-3.5 font-body text-16 text-brun",
    erreur ? "border-erreur" : "border-brun",
  );

function Erreur({ id, texte }: { id: string; texte?: string }) {
  if (!texte) return null;
  return (
    <span id={id} className="flex items-center gap-1.5 text-[15px] text-erreur">
      <WarningCircleIcon weight="bold" aria-hidden />
      {texte}
    </span>
  );
}

function Bloc({ n, titre, children }: { n: number; titre: string; children: React.ReactNode }) {
  return (
    <section
      data-block={n}
      aria-labelledby={`bloc-${n}`}
      className="flex flex-col gap-4 rounded-card border-2 border-brun bg-blanc px-3.5 py-[18px] shadow-hard min-[760px]:p-6"
    >
      <div className="flex items-center gap-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control border-2 border-brun bg-jaune font-display text-[30px] leading-none">
          {n}
        </span>
        <h2 id={`bloc-${n}`} className="m-0 font-label text-[26px] font-bold">
          {titre}
        </h2>
      </div>
      {children}
    </section>
  );
}

function Choix({
  actif,
  onClick,
  titre,
  sous,
  droite,
  disabled,
}: {
  actif: boolean;
  onClick: () => void;
  titre: string;
  sous?: string;
  droite?: string;
  disabled?: boolean;
}) {
  const Ic = actif ? RadioButtonIcon : CircleIcon;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={actif}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "box-border grid min-h-14 w-full cursor-pointer grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 rounded-control border-2 border-brun px-3.5 py-2.5 text-left text-brun disabled:cursor-not-allowed disabled:opacity-50",
        actif ? "bg-jaune shadow-hard-sm" : "bg-blanc",
      )}
    >
      <Ic size={22} weight={actif ? "fill" : "bold"} aria-hidden />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-label text-18 font-bold">{titre}</span>
        {sous && <span className="text-[15px] text-brun-80">{sous}</span>}
      </span>
      {droite && <span className="font-label text-16 font-bold whitespace-nowrap">{droite}</span>}
    </button>
  );
}

export function CommandeClient() {
  const carte = useCarte();
  const router = useRouter();
  const pret = usePanierPret();
  const lignes = usePanier((s) => s.lignes);
  const setMode = usePanier((s) => s.setMode);
  const setZone = usePanier((s) => s.setZone);
  const t = useTotaux();
  const maintenant = useMaintenant();
  const [envoi, demarrer] = useTransition();

  // null = reprend le profil / l'adresse par défaut du client connecté tant qu'il n'a rien saisi.
  const session = useSession();
  const adresseDefaut = session.etat === "connecte" ? session.adresse : null;
  const [nomSaisi, setNom] = useState<string | null>(null);
  const [telephoneSaisi, setTelephone] = useState<string | null>(null);
  const [quartierSaisi, setQuartier] = useState<string | null>(null);
  const [repereSaisi, setRepere] = useState<string | null>(null);
  const nom = nomSaisi ?? [session.profil?.prenom, session.profil?.nom].filter(Boolean).join(" ");
  const telephone = telephoneSaisi ?? (session.profil?.telephone ? telephoneLisible(session.profil.telephone) : "");
  const quartier = quartierSaisi ?? adresseDefaut?.quartier ?? "";
  const repere = repereSaisi ?? adresseDefaut?.repere ?? "";
  const [plusTard, setPlusTard] = useState(false);
  const [creneau, setCreneau] = useState<string | null>(null);
  const [moyen, setMoyen] = useState<Moyen>("orange_money");
  // null = reprend le téléphone de contact tant que le client ne l'a pas modifié.
  const [numeroSaisi, setNumeroPaiement] = useState<string | null>(null);
  const numeroPaiement = numeroSaisi ?? telephone;
  const [erreurs, setErreurs] = useState<Partial<Record<string, string>>>({});
  const [erreurServeur, setErreurServeur] = useState<string | null>(null);
  const [recapOuvert, setRecapOuvert] = useState(false);

  // Commune de l'adresse par défaut, si le panier n'en a pas encore.
  const zoneDefaut = adresseDefaut?.zone_id;
  useEffect(() => {
    if (zoneDefaut && !usePanier.getState().zoneId && carte.zones.some((z) => z.id === zoneDefaut && z.active)) setZone(zoneDefaut);
  }, [zoneDefaut, carte.zones, setZone]);

  const { restaurant, horaires } = carte;
  const liv = t.mode === "livraison";
  const statut = maintenant ? statutHoraires(horaires, restaurant.fermeture_temporaire, maintenant) : null;
  const ferme = statut ? !statut.ouvert : false;
  const liste = maintenant ? creneaux(horaires, restaurant.fermeture_temporaire, maintenant) : [];
  const programme = ferme || plusTard;
  const choisi = programme ? (creneau ?? liste[0]?.toISOString() ?? null) : null;
  const reouverture = liste[0] ? heureDe(liste[0]) : "";
  const delai = liv && t.zone ? `${t.zone.delai_min} à ${t.zone.delai_max} min` : `${restaurant.temps_preparation_minutes} min`;
  const quand = choisi
    ? ferme
      ? `Programmée pour ${heureDe(new Date(choisi))}.`
      : `${liv ? "Livrée vers" : "Prête à"} ${heureDe(new Date(choisi))}.`
    : `${liv ? "Livrée en" : "Prête en"} ${delai}.`;
  const espece = moyen === "especes";
  const effacer = (cle: string) => setErreurs((e) => ({ ...e, [cle]: undefined }));

  if (pret && lignes.length === 0) {
    return (
      <main className="mx-auto flex max-w-[620px] flex-col items-center gap-5 px-4 py-16 text-center text-brun">
        <h1 className="m-0 font-display text-56 leading-[.95] font-normal">Votre panier est vide.</h1>
        <p className="m-0 text-17">Ajoutez un plat depuis la carte pour commander.</p>
        <Button asChild size="lg">
          <Link href="/carte">Voir la carte</Link>
        </Button>
      </main>
    );
  }
  if (!pret) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <ChefLoader message="Le chef prépare votre panier…" />
      </main>
    );
  }

  const payer = () => {
    setErreurServeur(null);
    const envoye = {
      client: { nom, telephone },
      mode: t.mode,
      zone_id: liv ? (t.zone?.id ?? null) : null,
      quartier: liv ? quartier.trim() || null : null,
      repere: liv ? repere.trim() || null : null,
      paiement: moyen,
      numero_paiement: MOYENS[moyen].mobile ? numeroPaiement : null,
      promo: t.codeAEnvoyer,
      programmee_pour: choisi,
      lignes: lignes.map((l) => ({
        produit_id: l.produitId,
        quantite: l.quantite,
        taille: l.selection.taille,
        viande: l.selection.viande,
        sauces: l.selection.sauces,
        supplements: l.selection.supplements,
      })),
    };
    const verif = panierSchema.safeParse(envoye);
    if (!verif.success) {
      const e: Record<string, string> = {};
      for (const i of verif.error.issues) e[i.path.join(".")] ??= i.message;
      setErreurs(e);
      const premier = ORDRE_CHAMPS.find((k) => e[k]);
      const el = premier && document.querySelector<HTMLElement>(`[data-field="${premier}"]`);
      if (el) {
        const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: reduit ? "auto" : "smooth" });
        el.focus({ preventScroll: true });
      }
      return;
    }
    setErreurs({});
    demarrer(async () => {
      const res = await passerCommande(verif.data);
      if (res.ok) router.push(`/suivi/${res.token}`);
      else {
        setErreurServeur(res.message);
        if (res.champs) setErreurs(res.champs);
      }
    });
  };

  const libellePayer = `${ferme ? "Programmer et payer" : espece ? "Commander" : "Payer"} ${formatFCFA(t.total)}`;
  const BoutonPayer = (
    <Button size="lg" fullWidth icon={LockSimpleIcon} onClick={payer} disabled={envoi}>
      {envoi ? "Envoi en cours…" : libellePayer}
    </Button>
  );
  const AlerteServeur = erreurServeur && (
    <p role="alert" className="m-0 flex items-start gap-2 rounded-control border-2 border-erreur bg-blanc px-3 py-2 text-16 text-erreur">
      <WarningCircleIcon size={20} weight="fill" aria-hidden className="mt-0.5 shrink-0" />
      {erreurServeur}
    </p>
  );

  return (
    <>
      <main className="mx-auto box-border max-w-site px-4 pt-5 pb-8 text-brun min-[760px]:px-8 min-[760px]:pt-10 min-[760px]:pb-24">
        {ferme && (
          <div role="status" className="mb-6 flex items-center gap-3.5 rounded-card bg-brun px-[18px] py-3.5 text-17 leading-[1.4] text-creme">
            <MoonIcon size={28} weight="bold" aria-hidden className="shrink-0 text-jaune" />
            <span>
              <strong className="font-label text-[20px] text-jaune">Fermé maintenant, réouverture à {reouverture}.</strong>
              <br />
              Vous pouvez commander dès maintenant : votre commande sera programmée pour {reouverture}.
            </span>
          </div>
        )}
        <h1 className="m-0 mb-6 font-display text-[clamp(56px,7vw,100px)] leading-[.9] font-normal">Votre commande.</h1>

        <div className="grid items-start gap-10 min-[760px]:grid-cols-[minmax(0,1fr)_420px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Bloc n={1} titre="Livraison ou retrait">
              <div role="radiogroup" aria-label="Mode" className="grid grid-cols-2 overflow-hidden rounded-control border-2 border-brun">
                {(
                  [
                    ["livraison", "Livraison", MopedIcon],
                    ["retrait", "Retrait", StorefrontIcon],
                  ] as const
                ).map(([m, l, Ic], i) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={t.mode === m}
                    onClick={() => {
                      setMode(m);
                      if (m === "retrait" && moyen === "especes") setMoyen("orange_money");
                    }}
                    className={cn(
                      "flex min-h-[52px] cursor-pointer items-center justify-center gap-2 border-0 font-label text-18 font-bold text-brun",
                      t.mode === m ? "bg-jaune" : "bg-blanc",
                      i === 1 && "border-l-2 border-brun",
                    )}
                  >
                    <Ic size={20} weight="bold" aria-hidden />
                    {l}
                  </button>
                ))}
              </div>

              {liv ? (
                <div className="grid gap-4 min-[760px]:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-16 font-bold">Commune</span>
                    <span className="relative block">
                      <select
                        value={t.zone?.id}
                        onChange={(e) => setZone(e.target.value)}
                        className="min-h-[52px] w-full appearance-none rounded-control border-2 border-brun bg-blanc pr-11 pl-3.5 font-body text-16 text-brun"
                      >
                        {carte.zones
                          .filter((z) => z.active)
                          .map((z) => (
                            <option key={z.id} value={z.id}>
                              {z.nom} · {formatFCFA(z.frais)} · {z.delai_min} à {z.delai_max} min
                            </option>
                          ))}
                      </select>
                      <CaretDownIcon
                        size={18}
                        weight="bold"
                        aria-hidden
                        className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
                      />
                    </span>
                    {t.zone && (
                      <span className="flex items-center gap-1.5 font-label text-[15px] font-bold">
                        <MopedIcon weight="bold" aria-hidden />
                        Frais {t.livraisonOfferte ? "offerts" : formatFCFA(t.zone.frais)} · livré en {t.zone.delai_min} à {t.zone.delai_max} min
                      </span>
                    )}
                  </label>
                  <div className="flex flex-col gap-1.5">
                    <label className="contents">
                      <span className="font-label text-16 font-bold">Quartier</span>
                      <input
                        data-field="quartier"
                        value={quartier}
                        onChange={(e) => {
                          setQuartier(e.target.value);
                          effacer("quartier");
                        }}
                        placeholder="Riviera Palmeraie"
                        autoComplete="address-level3"
                        aria-invalid={!!erreurs.quartier || undefined}
                        aria-describedby={erreurs.quartier ? "err-quartier" : undefined}
                        className={champCls(erreurs.quartier)}
                      />
                    </label>
                    <Erreur id="err-quartier" texte={erreurs.quartier} />
                  </div>
                  <div className="col-span-full flex flex-col gap-1.5">
                    <label className="contents">
                      <span className="font-label text-16 font-bold">
                        Repère pour le livreur <span className="text-erreur">*</span>
                      </span>
                      <textarea
                        data-field="repere"
                        value={repere}
                        onChange={(e) => {
                          setRepere(e.target.value);
                          effacer("repere");
                        }}
                        rows={2}
                        placeholder="Derrière la pharmacie, portail vert, 2e étage"
                        aria-invalid={!!erreurs.repere || undefined}
                        aria-describedby={erreurs.repere ? "err-repere" : undefined}
                        className={cn(champCls(erreurs.repere), "resize-y py-3 leading-[1.45]")}
                      />
                    </label>
                    <Erreur id="err-repere" texte={erreurs.repere} />
                  </div>
                </div>
              ) : (
                <div className="grid items-center gap-4 rounded-control border-2 border-brun bg-creme p-3 min-[760px]:grid-cols-[180px_minmax(0,1fr)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- petite vignette */}
                  <img
                    src="/photos/restaurant-comptoir-orange.jpg"
                    alt="Le comptoir du restaurant"
                    className="box-border block h-[120px] w-full rounded-control border-2 border-brun object-cover"
                  />
                  <div className="flex flex-col gap-1 text-16 leading-[1.45]">
                    <strong className="font-label text-18">{restaurant.adresse.split(",").slice(0, 2).join(",")}</strong>
                    <span>Prêt en {restaurant.temps_preparation_minutes} min. Aucun frais.</span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.adresse)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-11 items-center gap-1.5 font-label font-bold"
                    >
                      <MapPinIcon weight="bold" aria-hidden />
                      Itinéraire
                    </a>
                  </div>
                </div>
              )}

              <div className="grid gap-4 min-[760px]:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="contents">
                    <span className="font-label text-16 font-bold">Nom</span>
                    <input
                      data-field="client.nom"
                      value={nom}
                      onChange={(e) => {
                        setNom(e.target.value);
                        effacer("client.nom");
                      }}
                      autoComplete="name"
                      placeholder="Awa Coulibaly"
                      aria-invalid={!!erreurs["client.nom"] || undefined}
                      aria-describedby={erreurs["client.nom"] ? "err-nom" : undefined}
                      className={champCls(erreurs["client.nom"])}
                    />
                  </label>
                  <Erreur id="err-nom" texte={erreurs["client.nom"]} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="contents">
                    <span className="font-label text-16 font-bold">Téléphone</span>
                    <input
                      data-field="client.telephone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={telephone}
                      onChange={(e) => {
                        setTelephone(e.target.value);
                        effacer("client.telephone");
                        if (numeroSaisi === null) effacer("numero_paiement");
                      }}
                      placeholder="+225 07 08 12 34 56"
                      aria-invalid={!!erreurs["client.telephone"] || undefined}
                      aria-describedby="aide-tel"
                      className={cn(champCls(erreurs["client.telephone"]), "font-label text-18 font-bold tracking-[.03em]")}
                    />
                  </label>
                  <Erreur id="err-tel" texte={erreurs["client.telephone"]} />
                  <span id="aide-tel" className="text-[15px] text-brun-80">
                    {liv ? "Le livreur vous appelle à ce numéro." : "Nous vous prévenons à ce numéro quand c'est prêt."}
                  </span>
                </div>
              </div>
            </Bloc>

            <Bloc n={2} titre="Créneau">
              <div role="radiogroup" aria-label="Créneau" className="flex flex-col gap-2.5">
                <Choix
                  actif={!programme}
                  disabled={ferme}
                  onClick={() => {
                    setPlusTard(false);
                    setCreneau(null);
                  }}
                  titre={`Dès que possible (${delai})`}
                  sous={ferme ? "Indisponible : le restaurant est fermé." : liv && t.zone ? `Livraison à ${t.zone.nom}.` : "Retrait au comptoir."}
                />
                <Choix
                  actif={programme}
                  onClick={() => setPlusTard(true)}
                  titre={ferme && choisi ? `Programmée pour ${heureDe(new Date(choisi))}` : "Choisir une heure"}
                  sous="Lundi au jeudi 10 h 30 à 23 h · vendredi et samedi 10 h 30 à 1 h · dimanche 12 h à 23 h"
                />
              </div>
              {programme && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Heure">
                  {liste.map((d) => {
                    const iso = d.toISOString();
                    const on = choisi === iso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          setPlusTard(true);
                          setCreneau(iso);
                        }}
                        className={cn(
                          "min-h-11 min-w-[84px] cursor-pointer rounded-control border-2 border-brun px-3 font-label text-17 font-bold text-brun",
                          on ? "bg-jaune shadow-hard-sm" : "bg-blanc",
                        )}
                      >
                        {heureDe(d)}
                      </button>
                    );
                  })}
                </div>
              )}
            </Bloc>

            <Bloc n={3} titre="Paiement">
              <div role="radiogroup" aria-label="Moyen de paiement" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,150px),1fr))] gap-2.5">
                {(Object.keys(MOYENS) as Moyen[]).map((k) => {
                  const on = moyen === k;
                  const dis = k === "especes" && !liv;
                  const Ic = ICONE_MOYEN[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={dis}
                      onClick={() => setMoyen(k)}
                      className={cn(
                        "relative box-border flex min-h-[108px] cursor-pointer flex-col items-stretch gap-2.5 rounded-control border-2 border-brun p-2.5 text-left text-brun disabled:cursor-not-allowed disabled:opacity-50",
                        on ? "bg-jaune shadow-hard-sm" : "bg-blanc",
                      )}
                    >
                      <span aria-hidden className="flex h-11 items-center justify-center gap-2 rounded-control border-2 border-brun bg-blanc px-2">
                        {LOGOS_PAIEMENT[k].length
                          ? LOGOS_PAIEMENT[k].map((l) => (
                              // eslint-disable-next-line @next/next/no-img-element -- logos vectoriels de petite taille
                              <img key={l.src} src={l.src} alt="" width={l.largeur} height={l.hauteur} className={cn("block w-auto max-w-full object-contain", l.carre ? "h-9" : "h-7")} />
                            ))
                          : Ic && <Ic size={22} weight="bold" />}
                      </span>
                      <span className="pr-[22px] font-label text-17 leading-[1.15] font-bold">
                        {dis ? "Espèces (livraison seulement)" : MOYENS[k].nom}
                      </span>
                      {on ? (
                        <CheckCircleIcon size={20} weight="fill" aria-hidden className="absolute right-2.5 bottom-3" />
                      ) : (
                        <CircleIcon size={20} weight="bold" aria-hidden className="absolute right-2.5 bottom-3" />
                      )}
                    </button>
                  );
                })}
              </div>
              {MOYENS[moyen].mobile && (
                <div className="flex max-w-[420px] flex-col gap-1.5">
                  <label className="contents">
                    <span className="font-label text-16 font-bold">Numéro {MOYENS[moyen].nom}</span>
                    <input
                      data-field="numero_paiement"
                      type="tel"
                      inputMode="tel"
                      value={numeroPaiement}
                      onChange={(e) => {
                        setNumeroPaiement(e.target.value);
                        effacer("numero_paiement");
                      }}
                      placeholder="+225 07 08 12 34 56"
                      aria-invalid={!!erreurs.numero_paiement || undefined}
                      aria-describedby={erreurs.numero_paiement ? "err-paiement" : undefined}
                      className={cn(champCls(erreurs.numero_paiement), "font-label text-18 font-bold tracking-[.03em]")}
                    />
                  </label>
                  <Erreur id="err-paiement" texte={erreurs.numero_paiement} />
                  <span className="flex items-center gap-2 text-16">
                    <DeviceMobileIcon size={20} weight="bold" aria-hidden />
                    Vous recevrez une demande de validation sur ce téléphone.
                  </span>
                </div>
              )}
              {moyen === "carte" && (
                <span className="flex items-center gap-2 text-16">
                  <ShieldCheckIcon size={20} weight="bold" aria-hidden />
                  Vous validerez le paiement sur la page sécurisée de votre banque.
                </span>
              )}
              {espece && (
                <span className="flex items-center gap-2 text-16">
                  <MoneyIcon size={20} weight="bold" aria-hidden />
                  Vous payez le livreur à la réception.
                </span>
              )}
            </Bloc>
          </div>

          <aside className="min-[760px]:sticky min-[760px]:top-24">
            <div className="overflow-hidden rounded-card border-2 border-brun bg-blanc shadow-hard">
              <button
                type="button"
                onClick={() => setRecapOuvert((o) => !o)}
                aria-expanded={recapOuvert}
                className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 border-0 bg-brun px-[18px] text-left font-label text-[20px] font-bold text-creme min-[760px]:pointer-events-none"
              >
                <span>
                  Récapitulatif · {t.nombre} article{t.nombre > 1 ? "s" : ""}
                </span>
                <span className="min-[760px]:hidden">
                  {recapOuvert ? <CaretUpIcon size={20} weight="bold" aria-hidden /> : <CaretDownIcon size={20} weight="bold" aria-hidden />}
                </span>
              </button>
              <ul className={cn("m-0 list-none px-[18px] pt-1.5 pb-0", !recapOuvert && "max-[759px]:hidden")}>
                {t.details.map((l) => (
                  <li
                    key={l.uid}
                    className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-start gap-3 border-b-2 border-dotted border-brun py-3"
                  >
                    <span className="relative block size-14 overflow-hidden rounded-[10px] border-2 border-brun bg-creme-fonce">
                      <ImageProduit produit={l.produit} fill sizes="56px" />
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-label text-17 leading-[1.15] font-bold">
                        {l.quantite} × {l.produit.nom}
                      </span>
                      {l.options && <span className="text-[15px] leading-[1.4] text-brun-80">{l.options}</span>}
                    </span>
                    <span className="font-label text-16 font-bold whitespace-nowrap">{formatFCFA(l.total)}</span>
                  </li>
                ))}
              </ul>
              <dl className="m-0 flex flex-col gap-2 px-[18px] pt-3.5 pb-[18px] text-17">
                <div className="flex justify-between gap-3">
                  <dt>Sous-total</dt>
                  <dd className="m-0 font-label font-bold">{formatFCFA(t.sousTotal)}</dd>
                </div>
                {t.remise > 0 && (
                  <div className="flex justify-between gap-3 text-succes">
                    <dt>Réduction {t.code}</dt>
                    <dd className="m-0 font-label font-bold">-{formatFCFA(t.remise)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt>{liv && t.zone ? `Livraison · ${t.zone.nom}` : "Retrait au restaurant"}</dt>
                  <dd className="m-0 font-label font-bold">{t.frais ? formatFCFA(t.frais) : "Offerte"}</dd>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-3 border-t-2 border-brun pt-2.5">
                  <dt className="font-label text-[20px] font-bold">Total</dt>
                  <dd className="m-0 font-label text-[40px] leading-none font-bold min-[760px]:text-56">{formatFCFA(t.total)}</dd>
                </div>
                <span className="flex items-center gap-1.5 text-[15px] text-brun-80">
                  <ClockIcon weight="bold" aria-hidden />
                  {quand}
                </span>
                {t.sousMinimum && (
                  <span className="text-[15px] text-erreur">
                    Commande minimum en livraison : {formatFCFA(restaurant.minimum_livraison)}.
                  </span>
                )}
                <div className="mt-2 flex flex-col gap-2 max-[759px]:hidden">
                  {AlerteServeur}
                  {BoutonPayer}
                  <span className="text-center text-[15px] text-brun-80">En payant, vous acceptez de recevoir des SMS de suivi.</span>
                </div>
              </dl>
            </div>
          </aside>
        </div>
        <div className="h-[150px] min-[760px]:hidden" />
      </main>

      <div className="fixed inset-x-0 bottom-0 z-60 flex flex-col gap-1.5 border-t-2 border-brun bg-blanc px-4 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] min-[760px]:hidden">
        {AlerteServeur}
        {BoutonPayer}
        <span className="text-center text-14 text-brun-80">En payant, vous acceptez de recevoir des SMS de suivi.</span>
      </div>
    </>
  );
}
