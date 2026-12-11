"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CheckCircleIcon, ClockCounterClockwiseIcon, MopedIcon, PauseCircleIcon, PhoneIcon, SignOutIcon } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { changerDispo, deconnecterLivreur } from "@/app/livreur/actions";

type Props = {
  prenom: string;
  initiales: string;
  disponible: boolean;
  telephoneRestaurant: string;
  /** Liste des livraisons : montre le choix Disponible / En pause. */
  choixDispo?: boolean;
  /** Barre du bas (masquée sur les écrans d'action : encaissement, confirmation). */
  onglets?: boolean;
  children: React.ReactNode;
};

/* Signal sonore d'une nouvelle course (débloqué au premier geste, comme dans l'administration). */
let audio: AudioContext | null = null;
const debloquer = () => {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  } catch {}
};
function bip() {
  if (!audio || audio.state !== "running") return;
  [660, 990, 1320].forEach((f, i) => {
    const t = audio!.currentTime + i * 0.14;
    const o = audio!.createOscillator();
    const g = audio!.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(audio!.destination);
    o.start(t);
    o.stop(t + 0.13);
  });
}

/** Écoute ses courses (RLS : livreur_id = soi) ; une nouvelle attribution sonne et recharge l'écran. */
function useVeille(nbCourses: number) {
  const router = useRouter();
  const avant = useRef(nbCourses);
  useEffect(() => {
    if (nbCourses > avant.current) bip();
    avant.current = nbCourses;
  }, [nbCourses]);
  useEffect(() => {
    const sb = createClient();
    let ferme = false;
    let attente: ReturnType<typeof setTimeout> | undefined;
    const canal = sb.channel("courses-livreur").on("postgres_changes", { event: "*", schema: "public", table: "commandes" }, () => {
      clearTimeout(attente);
      attente = setTimeout(() => router.refresh(), 400);
    });
    sb.auth.getSession().then(async ({ data }) => {
      if (ferme) return;
      if (data.session) await sb.realtime.setAuth(data.session.access_token);
      canal.subscribe();
    });
    const secours = setInterval(() => router.refresh(), 60_000);
    window.addEventListener("pointerdown", debloquer);
    return () => {
      ferme = true;
      clearTimeout(attente);
      clearInterval(secours);
      sb.removeChannel(canal);
      window.removeEventListener("pointerdown", debloquer);
    };
  }, [router]);
}

export function Coque({ prenom, initiales, disponible, telephoneRestaurant, choixDispo, onglets = true, children, nbCourses = 0 }: Props & { nbCourses?: number }) {
  const chemin = usePathname();
  const [dispo, setDispo] = useState(disponible);
  const [erreur, setErreur] = useState("");
  const [envoi, demarrer] = useTransition();
  useVeille(nbCourses);
  // Valeur serveur changée (par le gérant) : on la suit.
  const [source, setSource] = useState(disponible);
  if (source !== disponible) {
    setSource(disponible);
    setDispo(disponible);
  }

  const choisir = (v: boolean) =>
    demarrer(async () => {
      setDispo(v);
      setErreur("");
      const r = await changerDispo(v);
      if (!r.ok) {
        setDispo(!v);
        setErreur(r.message);
      }
    });

  const tel = `tel:${telephoneRestaurant.replace(/[^\d+]/g, "")}`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col">
      <header className="sticky top-0 z-40 flex flex-col gap-2.5 border-b-2 border-brun bg-brun px-4 py-3 text-creme">
        <div className="flex items-center gap-3">
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-jaune font-label text-18 font-bold text-brun">
            {initiales}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-label text-18 font-bold">
              {prenom} · {dispo ? "Disponible" : "En pause"}
            </span>
            <span className="text-14 text-creme/80">Crunchy Food · espace livreur</span>
          </span>
          <form action={deconnecterLivreur}>
            <button
              type="submit"
              aria-label="Se déconnecter"
              className="flex size-12 cursor-pointer items-center justify-center rounded-control border-2 border-creme bg-transparent text-creme"
            >
              <SignOutIcon size={22} weight="bold" aria-hidden />
            </button>
          </form>
        </div>
        {choixDispo && (
          <div role="radiogroup" aria-label="Disponibilité" className="grid grid-cols-2 gap-2">
            {(
              [
                [true, "Disponible", CheckCircleIcon],
                [false, "En pause", PauseCircleIcon],
              ] as const
            ).map(([v, l, Glyphe]) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={dispo === v}
                disabled={envoi}
                onClick={() => choisir(v)}
                className={cn(
                  "flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-control border-2 font-label text-18 font-bold",
                  dispo === v ? "border-jaune bg-jaune text-brun" : "border-creme bg-transparent text-creme",
                )}
              >
                <Glyphe size={22} weight="fill" aria-hidden />
                {l}
              </button>
            ))}
          </div>
        )}
        {erreur && (
          <span role="alert" className="font-label text-16 font-bold text-jaune">
            {erreur}
          </span>
        )}
      </header>

      <div className={cn("flex flex-1 flex-col", onglets && "pb-[84px]")}>{children}</div>

      {onglets && (
        <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-[480px] grid-cols-3 border-t-2 border-brun bg-blanc">
          {(
            [
              ["/livreur", "Livraisons", MopedIcon],
              ["/livreur/historique", "Historique", ClockCounterClockwiseIcon],
            ] as const
          ).map(([href, l, Glyphe]) => {
            const actif = href === "/livreur" ? chemin === "/livreur" || chemin.startsWith("/livreur/course") : chemin === href;
            return (
              <Link
                key={href}
                href={href}
                prefetch={false}
                aria-current={actif ? "page" : undefined}
                className={cn("flex h-[72px] flex-col items-center justify-center gap-1 font-label text-16 font-bold text-brun no-underline", actif && "bg-jaune")}
              >
                <Glyphe size={26} weight={actif ? "fill" : "bold"} aria-hidden />
                {l}
              </Link>
            );
          })}
          <a href={tel} className="flex h-[72px] flex-col items-center justify-center gap-1 font-label text-16 font-bold text-brun no-underline">
            <PhoneIcon size={26} weight="bold" aria-hidden />
            Restaurant
          </a>
        </nav>
      )}
    </div>
  );
}
