"use client";

import { useId, useState } from "react";
import { EyeIcon, EyeSlashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { forceMotDePasse } from "@/lib/compte/schema";
import { cn } from "@/lib/utils";

// Champs des formulaires du compte (maquette design/zip/Compte.dc.html) : labels reliés, erreurs sous le champ.

export const champCls = (erreur?: string) =>
  cn(
    "box-border min-h-[52px] w-full rounded-control border-2 bg-blanc px-3.5 font-body text-16 text-brun",
    erreur ? "border-erreur" : "border-brun",
  );

export function Erreur({ id, texte }: { id: string; texte?: string }) {
  if (!texte) return null;
  return (
    <span id={id} className="flex items-center gap-1.5 text-[15px] text-erreur">
      <WarningCircleIcon weight="bold" className="shrink-0" aria-hidden />
      {texte}
    </span>
  );
}

type ChampProps = Omit<React.ComponentProps<"input">, "onChange" | "value"> & {
  nom: string;
  label: React.ReactNode;
  valeur: string;
  onValeur: (v: string) => void;
  erreur?: string;
  aide?: string;
};

export function Champ({ nom, label, valeur, onValeur, erreur, aide, className, ...props }: ChampProps) {
  const id = useId();
  const desc = [erreur && `err-${nom}`, aide && `aide-${nom}`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-label text-16 font-bold">
        {label}
      </label>
      <input
        id={id}
        data-field={nom}
        name={nom}
        value={valeur}
        onChange={(e) => onValeur(e.target.value)}
        aria-invalid={!!erreur || undefined}
        aria-describedby={desc}
        className={champCls(erreur)}
        {...props}
      />
      <Erreur id={`err-${nom}`} texte={erreur} />
      {aide && (
        <span id={`aide-${nom}`} className="text-[15px] text-brun-80">
          {aide}
        </span>
      )}
    </div>
  );
}

/** Téléphone avec le préfixe +225 affiché à gauche. */
export function ChampTelephone({ nom, label, valeur, onValeur, erreur, aide }: Omit<ChampProps, "type">) {
  const id = useId();
  const desc = [erreur && `err-${nom}`, aide && `aide-${nom}`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-16 font-bold">
        {label}
      </label>
      <span className={cn("flex overflow-hidden rounded-control border-2 bg-blanc", erreur ? "border-erreur" : "border-brun")}>
        <span aria-hidden className="flex items-center border-r-2 border-brun bg-creme-fonce px-3 font-label text-17 font-bold">
          +225
        </span>
        <input
          id={id}
          data-field={nom}
          name={nom}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="07 08 12 34 56"
          maxLength={20}
          value={valeur}
          onChange={(e) => onValeur(e.target.value)}
          aria-invalid={!!erreur || undefined}
          aria-describedby={desc}
          className="min-h-12 min-w-0 flex-1 border-0 bg-transparent px-3 font-label text-18 font-bold tracking-[.03em] text-brun outline-0"
        />
      </span>
      <Erreur id={`err-${nom}`} texte={erreur} />
      {aide && (
        <span id={`aide-${nom}`} className="text-[15px] text-brun-80">
          {aide}
        </span>
      )}
    </div>
  );
}

const LIBELLES = ["", "Trop court", "Faible", "Correct", "Solide"];
const COULEURS = ["bg-creme-fonce", "bg-erreur", "bg-orange", "bg-jaune", "bg-succes"];

/** Mot de passe avec l'œil pour l'afficher, et la jauge de force (4 segments) si demandée. */
export function ChampMotDePasse({
  nom,
  label,
  valeur,
  onValeur,
  erreur,
  jauge,
  autoComplete = "current-password",
  coin,
}: {
  nom: string;
  label: string;
  valeur: string;
  onValeur: (v: string) => void;
  erreur?: string;
  jauge?: boolean;
  autoComplete?: string;
  /** Élément à droite du label (ex. « Mot de passe oublié ? »). */
  coin?: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const force = forceMotDePasse(valeur);
  const desc = [erreur && `err-${nom}`, jauge && `jauge-${nom}`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-label text-16 font-bold">
          {label}
        </label>
        {coin}
      </span>
      <span className={cn("flex rounded-control border-2 bg-blanc", erreur ? "border-erreur" : "border-brun")}>
        <input
          id={id}
          data-field={nom}
          name={nom}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          maxLength={72}
          value={valeur}
          onChange={(e) => onValeur(e.target.value)}
          aria-invalid={!!erreur || undefined}
          aria-describedby={desc}
          className="min-h-12 min-w-0 flex-1 rounded-control border-0 bg-transparent px-3.5 font-body text-16 text-brun outline-0"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="flex w-12 shrink-0 cursor-pointer items-center justify-center rounded-r-[4px] border-0 border-l-2 border-brun bg-creme p-0 text-brun"
        >
          {visible ? <EyeSlashIcon size={22} weight="bold" aria-hidden /> : <EyeIcon size={22} weight="bold" aria-hidden />}
        </button>
      </span>
      {jauge && (
        <>
          <span aria-hidden className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={cn("h-2 rounded-[4px] border-2 border-brun", valeur && i <= force ? COULEURS[force] : "bg-blanc")} />
            ))}
          </span>
          <span id={`jauge-${nom}`} className="flex justify-between gap-3 text-[15px]">
            <span className={cn("font-label font-bold", !valeur ? "text-brun-80" : force < 3 ? "text-erreur" : "text-succes")}>
              {valeur ? LIBELLES[force] : "Force du mot de passe"}
            </span>
            <span className="text-brun-80">8 caractères min., dont un chiffre</span>
          </span>
        </>
      )}
      <Erreur id={`err-${nom}`} texte={erreur} />
    </div>
  );
}

/** Défile jusqu'au premier champ en erreur et lui donne le focus. */
export function montrerErreur(champs: Record<string, string>, ordre: string[]) {
  const premier = ordre.find((k) => champs[k]);
  const el = premier && document.querySelector<HTMLElement>(`[data-field="${premier}"]`);
  if (!el) return;
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior: reduit ? "auto" : "smooth" });
  el.focus({ preventScroll: true });
}

/** Adresse de retour après connexion (?suite=/commande), limitée au site. */
export function adresseSuite(defaut = "/compte") {
  const s = new URLSearchParams(window.location.search).get("suite");
  return s && s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : defaut;
}
