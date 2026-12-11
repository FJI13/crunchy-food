"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BackspaceIcon, CheckIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { connecterLivreur } from "../actions";

const TOUCHES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "effacer", "0", "valider"] as const;

/** Téléphone + PIN sur un pavé de grandes touches (68 px), validation automatique au 4e chiffre. */
export function ConnexionLivreur({ telephoneRestaurant }: { telephoneRestaurant: string }) {
  const router = useRouter();
  const [tel, setTel] = useState("");
  const [pin, setPin] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, demarrer] = useTransition();

  const envoyer = (code: string) => {
    if (tel.replace(/\D/g, "").length !== 10) {
      setPin("");
      return setErreur("Numéro invalide : 10 chiffres, par exemple 07 48 21 90 13.");
    }
    if (code.length < 4) return setErreur("Saisissez les 4 chiffres du code PIN.");
    demarrer(async () => {
      const r = await connecterLivreur(tel, code);
      if (!r.ok) {
        setPin("");
        return setErreur(r.message);
      }
      router.replace("/livreur");
      router.refresh();
    });
  };

  const toucher = (k: (typeof TOUCHES)[number]) => {
    if (envoi) return;
    if (k === "effacer") return (setPin((p) => p.slice(0, -1)), setErreur(""));
    if (k === "valider") return envoyer(pin);
    if (pin.length >= 4) return;
    const suivant = pin + k;
    setPin(suivant);
    setErreur("");
    if (suivant.length === 4) envoyer(suivant);
  };

  return (
    <main id="contenu" className="mx-auto flex min-h-dvh max-w-[480px] flex-col gap-6 px-4 pt-8 pb-6">
      {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel */}
      <img src="/marque/logo-texte-ligne.svg" alt="Crunchy Food" className="h-9 w-auto self-start" />
      <h1 className="m-0 font-display text-56 leading-[.95] font-normal">Espace livreur</h1>

      <label className="flex flex-col gap-2">
        <span className="font-label text-18 font-bold">Numéro de téléphone</span>
        <span className="flex h-16 items-center gap-3 rounded-control border-2 border-brun bg-blanc px-4 focus-within:shadow-hard">
          <span className="font-label text-18 font-bold text-brun-80">+225</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            value={tel}
            onChange={(e) => (setTel(e.target.value), setErreur(""))}
            placeholder="07 48 21 90 13"
            className="min-w-0 flex-1 border-0 bg-transparent font-body text-24 text-brun outline-0"
          />
        </span>
      </label>

      <div className="flex flex-col gap-2.5">
        <span id="pin-libelle" className="font-label text-18 font-bold">
          Code PIN
        </span>
        <div role="img" aria-label={`Code PIN : ${pin.length} chiffre${pin.length > 1 ? "s" : ""} sur 4`} className="grid grid-cols-4 gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn("flex h-[60px] items-center justify-center rounded-control border-[3px] bg-blanc", erreur ? "border-erreur" : "border-brun")}
            >
              <span className={cn("size-[18px] rounded-full border-[3px] border-brun", i < pin.length ? "bg-brun" : "bg-transparent")} />
            </span>
          ))}
        </div>
        {erreur && (
          <span role="alert" className="flex items-center gap-2 font-label text-18 font-bold text-erreur">
            <WarningCircleIcon size={22} weight="bold" className="shrink-0" aria-hidden />
            {erreur}
          </span>
        )}
      </div>

      <div aria-labelledby="pin-libelle" className="grid grid-cols-3 gap-2.5">
        {TOUCHES.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => toucher(k)}
            disabled={envoi}
            aria-label={k === "effacer" ? "Effacer le dernier chiffre" : k === "valider" ? "Valider" : k}
            className={cn(
              "cf-press-sm flex h-[68px] cursor-pointer items-center justify-center rounded-control border-2 border-brun font-label text-32 font-bold text-brun disabled:opacity-50",
              k === "valider" ? "bg-jaune" : "bg-blanc",
            )}
          >
            {k === "effacer" ? <BackspaceIcon size={28} weight="bold" aria-hidden /> : k === "valider" ? <CheckIcon size={28} weight="bold" aria-hidden /> : k}
          </button>
        ))}
      </div>

      <span className="text-center text-17 leading-[1.45]">
        PIN oublié :{" "}
        <a href={`tel:${telephoneRestaurant.replace(/[^\d+]/g, "")}`} className="font-label font-bold text-brun">
          appelez le restaurant au {telephoneRestaurant}
        </a>
      </span>
    </main>
  );
}
