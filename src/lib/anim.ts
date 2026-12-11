"use client";

const reduit = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Le compteur du panier rebondit (360 ms). */
export function rebondPanier() {
  if (reduit()) return;
  document.querySelectorAll<HTMLElement>("[data-cart-badge]").forEach((b) =>
    b.animate([{ transform: "scale(1)" }, { transform: "scale(1.7)" }, { transform: "scale(1)" }], {
      duration: 360,
      easing: "cubic-bezier(.34,1.56,.64,1)",
    }),
  );
}

/** M7 : la photo rétrécit et vole jusqu'au panier visible (600 ms), puis le compteur rebondit. */
export function volerVersPanier(source: Element | null | undefined) {
  const img = source instanceof HTMLImageElement ? source : source?.querySelector("img");
  const panier = Array.from(document.querySelectorAll<HTMLElement>("[data-cart]")).find((e) => e.offsetParent);
  if (reduit() || !img || !panier) return rebondPanier();

  const r = img.getBoundingClientRect();
  const c = panier.getBoundingClientRect();
  const clone = img.cloneNode() as HTMLImageElement;
  clone.removeAttribute("srcset");
  clone.src = img.currentSrc || img.src;
  Object.assign(clone.style, {
    position: "fixed",
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    zIndex: "200",
    borderRadius: "16px",
    border: "2px solid #3A1D0D",
    boxSizing: "border-box",
    objectFit: "cover",
    pointerEvents: "none",
    margin: "0",
    filter: "none",
  });
  document.body.appendChild(clone);
  const dx = c.left + c.width / 2 - (r.left + r.width / 2);
  const dy = c.top + c.height / 2 - (r.top + r.height / 2);
  const s = Math.max(0.08, 40 / r.width);
  const a = clone.animate(
    [
      { transform: "translate(0,0) scale(1) rotate(0)" },
      { transform: `translate(${dx}px,${dy}px) scale(${s}) rotate(-14deg)`, opacity: 0.85 },
    ],
    { duration: 600, easing: "cubic-bezier(.65,0,.35,1)" },
  );
  a.onfinish = () => {
    clone.remove();
    rebondPanier();
  };
}

/** Le chef lève le pouce dans le toast. */
export function pouceLeve(el: Element | null) {
  if (reduit() || !el) return;
  el.animate(
    [{ transform: "rotate(-30deg) scale(.4)" }, { transform: "rotate(8deg) scale(1.2)" }, { transform: "none" }],
    { duration: 500, easing: "cubic-bezier(.34,1.56,.64,1)" },
  );
}
