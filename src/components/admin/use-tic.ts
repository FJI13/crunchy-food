"use client";

import { useEffect, useState } from "react";

/** Heure courante (ms) rafraîchie toutes les 15 s : minuteries des commandes (maquette). */
export function useTic() {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setT(Date.now()), 15_000);
    return () => clearInterval(i);
  }, []);
  return t;
}
