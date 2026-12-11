"use client";

import { useEffect } from "react";

/**
 * Les éléments [data-apparition] encore sous l'écran entrent en fondu (200 ms, 16 px) quand ils atteignent 80 % de la hauteur.
 * Rien n'est masqué avant le JavaScript ni en mouvement réduit : seuls les éléments pas encore visibles sont préparés.
 */
export function Apparition() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-apparition]")).filter(
      (e) => e.getBoundingClientRect().top > window.innerHeight * 0.8,
    );
    const io = new IntersectionObserver(
      (entrees) =>
        entrees.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          el.style.opacity = "";
          el.animate([{ opacity: 0, translate: "0 16px" }, { opacity: 1, translate: "0 0" }], {
            duration: 200,
            easing: "cubic-bezier(.2,.8,.2,1)",
          });
        }),
      { rootMargin: "0px 0px -20% 0px" },
    );
    els.forEach((el) => {
      el.style.opacity = "0";
      io.observe(el);
    });
    return () => {
      io.disconnect();
      els.forEach((el) => (el.style.opacity = ""));
    };
  }, []);
  return null;
}
