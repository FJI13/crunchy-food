"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/**
 * true si l'utilisateur demande moins d'animations.
 * Côté serveur on suppose « réduit » : aucune animation ne démarre avant l'hydratation.
 */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
}

const LenisContext = createContext<Lenis | null>(null);

/** Instance Lenis (null si mouvement réduit), pour scrollTo par exemple. */
export function useLenis() {
  return useContext(LenisContext);
}

/**
 * Défilement doux (Lenis) synchronisé avec GSAP ScrollTrigger.
 * Désactivé entièrement quand prefers-reduced-motion est actif.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (reduced) return;
    const instance = new Lenis({
      autoRaf: false,
      // Les panneaux (panier, fiche, menu) défilent nativement, sans entraîner la page derrière.
      prevent: (node) => !!node.closest('[role="dialog"], [data-lenis-prevent]'),
    });
    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- l'instance n'existe qu'après le montage
    setLenis(instance);
    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      setLenis(null);
    };
  }, [reduced]);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
