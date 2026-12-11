"use client";

import { useCallback, useEffect, useState } from "react";
import gsap from "gsap";
import { ChefLoader } from "@/components/ui/brand";
import { useReducedMotion } from "@/components/motion/motion-provider";

/*
  Mouvement de l'accueil (annotations M1 à M12 de la maquette Accueil v4).
  Tout passe par des attributs data-* posés dans le rendu serveur :
  la page reste lisible et complète sans JavaScript ni animation.
*/

const MESSAGES = ["On pane le poulet…", "On presse le bissap…", "On coupe les frites…"];
const qa = <T extends Element = HTMLElement>(s: string) => Array.from(document.querySelectorAll<T>(s));
const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
const visible = (el: Element) => (el as HTMLElement).offsetParent !== null || getComputedStyle(el).position === "fixed";

function stickIn(el: HTMLElement, delai = 0) {
  el.style.opacity = "1";
  el.animate(
    [
      { opacity: 0, transform: "scale(.2) rotate(-20deg)" },
      { opacity: 1, transform: "scale(1) rotate(0deg)" },
    ],
    { duration: 540, delay: delai, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "backwards" },
  );
}

/** M2 + M6 : chute du burger, titres qui montent, stickers du hero. */
function intro() {
  qa("[data-drop]").filter(visible).forEach((d) => {
    d.style.opacity = "1";
    d.animate(
      [
        { transform: "translateY(-110vh) rotate(-10deg)" },
        { transform: "translateY(0) rotate(0deg)" },
      ],
      { duration: 700, delay: 250, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "backwards" },
    );
    const f = d.querySelector<HTMLElement>("[data-float]");
    setTimeout(
      () =>
        f?.animate([{ transform: "translateY(0)" }, { transform: "translateY(-16px) rotate(-1.5deg)" }], {
          duration: 2600,
          easing: "ease-in-out",
          iterations: Infinity,
          direction: "alternate",
        }),
      950,
    );
  });
  qa("[data-hero-t]").filter(visible).forEach((el, k) => {
    el.style.opacity = "1";
    el.animate([{ opacity: 0, transform: "translateY(60px)" }, { opacity: 1, transform: "none" }], {
      duration: 700,
      delay: 300 + k * 120,
      easing: "cubic-bezier(.2,.8,.2,1)",
      fill: "backwards",
    });
  });
  qa("[data-stick-hero]").filter(visible).forEach((el, k) => stickIn(el, 1000 + k * 120));
}

/** M1 : loader « On allume la friteuse », première visite de la session seulement, 1,2 s. */
function Loader({ onFin }: { onFin: () => void }) {
  const [msg, setMsg] = useState(0);
  const [part, setPart] = useState(false);
  useEffect(() => {
    const iv = setInterval(() => setMsg((m) => (m + 1) % MESSAGES.length), 380);
    const t1 = setTimeout(() => {
      clearInterval(iv);
      setPart(true);
    }, 1200);
    const t2 = setTimeout(onFin, 1700);
    return () => {
      clearInterval(iv);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onFin]);
  return (
    <div
      aria-hidden
      className="fixed inset-0 z-100 flex flex-col items-center justify-center gap-8 bg-jaune px-4 text-center text-brun transition-transform duration-[480ms] ease-[cubic-bezier(.87,0,.13,1)]"
      style={{ transform: part ? "translateY(-100%)" : "none" }}
    >
      <div className="font-display text-[clamp(48px,10vw,75px)] leading-[.9]">On allume la friteuse.</div>
      <ChefLoader message={MESSAGES[msg]} size={140} />
      <div className="h-6 w-[min(360px,80vw)] overflow-hidden rounded-control border-2 border-brun bg-creme shadow-hard-sm">
        <div className="h-full origin-left animate-[cf-huile_1100ms_cubic-bezier(.2,.8,.2,1)_forwards] bg-orange" />
      </div>
    </div>
  );
}

export function AnimationsAccueil() {
  const reduit = useReducedMotion();
  const [loader, setLoader] = useState(false);
  const [pret, setPret] = useState(false);

  // Décide du loader une fois dans le navigateur (sessionStorage).
  useEffect(() => {
    if (reduit) return;
    let deja = true;
    try {
      deja = sessionStorage.getItem("cf-loader") === "1";
      sessionStorage.setItem("cf-loader", "1");
    } catch {}
    qa("[data-drop],[data-hero-t],[data-stick-hero]").forEach((el) => (el.style.opacity = "0"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dépend du stockage de session, inconnu au rendu serveur
    if (deja) setPret(true);
    else setLoader(true);
  }, [reduit]);

  useEffect(() => {
    if (pret) intro();
  }, [pret]);

  // Scène du hero dessinée sur 1440 px, mise à l'échelle de la fenêtre (comme la maquette).
  useEffect(() => {
    const ajuster = () => {
      const scene = q("[data-stage]");
      const cadre = q("[data-hero-outer]");
      if (!scene || !cadre) return;
      const s = Math.min(1, window.innerWidth / 1440);
      // Le centrage vient de la classe -translate-x-1/2 (propriété `translate`) : ici seulement l'échelle.
      scene.style.transform = `scale(${s})`;
      scene.style.height = `${cadre.offsetHeight / s}px`;
    };
    ajuster();
    window.addEventListener("resize", ajuster);
    return () => window.removeEventListener("resize", ajuster);
  }, []);

  const finLoader = useCallback(() => {
    setLoader(false);
    setPret(true);
  }, []);

  // Apparitions au défilement, compteurs, coucou du chef.
  useEffect(() => {
    if (reduit) return;
    const io = new IntersectionObserver(
      (entrees) =>
        entrees.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          if (el.dataset.stick !== undefined) stickIn(el, Number(el.dataset.stick) || 0);
          else if (el.dataset.coulure !== undefined) {
            el.style.transform = "none";
            el.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 900, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
          } else if (el.dataset.reveal !== undefined) {
            el.style.opacity = "1";
            el.animate([{ opacity: 0, transform: "translateY(48px)" }, { opacity: 1, transform: "none" }], {
              duration: 700,
              easing: "cubic-bezier(.2,.8,.2,1)",
              fill: "backwards",
            });
          } else if (el.dataset.count !== undefined) {
            el.querySelectorAll<HTMLElement>("[data-roll]").forEach((r, k) => {
              const d = Number(r.dataset.roll);
              (r.firstElementChild as HTMLElement).animate([{ transform: "translateY(0)" }, { transform: `translateY(${-(10 + d) * 1.1}em)` }], {
                duration: 1400,
                delay: k * 120,
                easing: "cubic-bezier(.2,.8,.2,1)",
                fill: "backwards",
              });
            });
          } else if (el.dataset.wave !== undefined) {
            el.animate(
              [
                { transform: "rotate(0)" },
                { transform: "rotate(-12deg)", offset: 0.1 },
                { transform: "rotate(10deg)", offset: 0.2 },
                { transform: "rotate(-8deg)", offset: 0.3 },
                { transform: "rotate(0)", offset: 0.4 },
                { transform: "rotate(0)" },
              ],
              { duration: 3000, iterations: Infinity, easing: "cubic-bezier(.34,1.56,.64,1)" },
            );
          }
        }),
      { threshold: 0.25 },
    );
    qa("[data-stick],[data-reveal]").forEach((el) => {
      el.style.opacity = "0";
      io.observe(el);
    });
    qa("[data-coulure]").forEach((el) => {
      el.style.transform = "scaleY(0)";
      io.observe(el);
    });
    qa("[data-count],[data-wave]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reduit]);

  // Boucle d'images (synchronisée avec Lenis via le ticker GSAP).
  useEffect(() => {
    const routes = qa<SVGPathElement>("[data-route-mask]").map((p) => {
      const L = p.getTotalLength();
      p.style.strokeDasharray = String(L);
      p.style.strokeDashoffset = reduit ? "0" : String(L);
      return { p, L, carte: p.closest("[data-map]") as HTMLElement | null };
    });
    const scoots = qa<SVGPathElement>("[data-route-scoot]").map((p) => ({
      p,
      L: p.getTotalLength(),
      g: p.closest("svg")?.querySelector<SVGGElement>("[data-scoot]") ?? null,
      carte: p.closest("[data-map]") as HTMLElement | null,
    }));
    if (reduit) {
      scoots.forEach(({ p, L, g }) => {
        const pt = p.getPointAtLength(L);
        g?.setAttribute("transform", `translate(${pt.x},${pt.y})`);
      });
      return;
    }

    let dernierY = window.scrollY;
    let mx = 0;
    let rot = 0;
    const tick = () => {
      const y = window.scrollY;
      const v = y - dernierY;
      dernierY = y;
      const W = window.innerWidth;
      const H = window.innerHeight;
      const desktop = W >= 760;

      // M2 : burger qui monte, grossit et tourne sur les 700 premiers px ; « Ça » et « craque. » en parallaxe.
      const p = Math.min(1, Math.max(0, y / 700));
      const burger = q("[data-burger-scroll]");
      if (burger) burger.style.transform = `translateY(${-p * 140}px) scale(${1 + p * 0.12}) rotate(${p * 8}deg)`;
      const craque = q("[data-craque]");
      if (craque) craque.style.transform = `translateY(${-p * 50}px)`;
      const ca = q("[data-ca]");
      if (ca) ca.style.transform = `translateY(${p * 90}px)`;

      // Parallaxe : pilon et milkshake détourés traversent entre S2 et S3.
      const zone = q("[data-flyzone]");
      if (zone && desktop) {
        const t = zone.getBoundingClientRect().top;
        const fp = Math.min(1, Math.max(0, (H - t) / (H + 500)));
        qa("[data-fly]").forEach((el) => {
          const dir = Number(el.dataset.fly);
          const x = dir > 0 ? -400 + fp * (W + 800) : W + 400 - fp * (W + 800) - el.offsetWidth;
          el.style.transform = `translate(${x}px,${-fp * 260}px) rotate(${dir * fp * 60}deg)`;
        });
      }

      // M11 : bandeau promos, accéléré par la vitesse de défilement.
      qa("[data-marquee]").forEach((tr) => {
        if (!visible(tr)) return;
        mx -= 1.2 + Math.min(Math.abs(v), 80) * 0.25;
        const moitie = tr.scrollWidth / 2;
        if (moitie && -mx >= moitie) mx += moitie;
        tr.style.transform = `translateX(${mx}px)`;
      });

      // Pizza qui tourne, plus vite quand on défile.
      const spin = q("[data-spin]");
      if (spin) {
        rot = (rot + 0.18 + Math.min(Math.abs(v), 80) * 0.06) % 360;
        spin.style.transform = `rotate(${rot}deg)`;
      }

      // M5 : S3 épinglée, défilement horizontal des 8 panneaux.
      const sec = q("[data-hscroll]");
      const track = q("[data-track]");
      if (sec && track && desktop) {
        const r = sec.getBoundingClientRect();
        const max = r.height - H;
        const hp = max > 0 ? Math.min(1, Math.max(0, -r.top / max)) : 0;
        const n = track.children.length;
        track.style.transform = `translateX(${-hp * (n - 1) * W}px)`;
        const barre = q("[data-hprog]");
        if (barre) barre.style.transform = `scaleX(${hp})`;
      }

      // S6 : trajets qui se dessinent, scooter qui roule (desktop seulement, comme la maquette).
      routes.forEach(({ p: path, L, carte }, i) => {
        if (!carte || !visible(carte)) return;
        if (!desktop) {
          path.style.strokeDashoffset = "0";
          return;
        }
        const r = carte.getBoundingClientRect();
        const prog = Math.min(1, Math.max(0, (H * 0.9 - r.top) / (r.height * 0.9)));
        const pi = Math.min(1, Math.max(0, prog * 1.4 - (i % 8) * 0.05));
        path.style.strokeDashoffset = String(L * (1 - pi));
      });
      scoots.forEach(({ p: path, L, g, carte }) => {
        if (!carte || !g || !visible(carte)) return;
        const r = carte.getBoundingClientRect();
        const prog = desktop ? Math.min(1, Math.max(0, (H * 0.9 - r.top) / (r.height * 0.9))) : 1;
        const pt = path.getPointAtLength(L * Math.min(1, prog * 1.15));
        g.setAttribute("transform", `translate(${pt.x},${pt.y})`);
      });

      // S10 : photo de cuisine en parallaxe (15 %).
      const plxSec = q("[data-plx-sec]");
      const plx = q("[data-plx]");
      if (plxSec && plx && desktop) {
        const r = plxSec.getBoundingClientRect();
        if (r.bottom > 0 && r.top < H) plx.style.transform = `translateY(${r.top * -0.15}px)`;
      }

      // Barre de navigation qui se resserre après 40 px.
      const nav = q("header nav");
      if (nav && desktop) nav.style.height = y > 40 ? "60px" : "";
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      const nav = q("header nav");
      if (nav) nav.style.height = "";
    };
  }, [reduit]);

  if (!loader) return null;
  return <Loader onFin={finLoader} />;
}
