"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

type BoutonCopierProps = {
  code: string;
  libelle?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
};

/** Copier un code promo (repli si le presse-papier est bloqué), puis « Copié » avec une coche pendant 1,8 s. */
export function BoutonCopier({ code, libelle = "Copier", variant = "secondary", size = "sm" }: BoutonCopierProps) {
  const [copie, setCopie] = useState(false);
  const minuterie = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(minuterie.current), []);

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      ta.remove();
    }
    setCopie(true);
    clearTimeout(minuterie.current);
    minuterie.current = setTimeout(() => setCopie(false), 1800);
  };
  return (
    <Button variant={variant} size={size} fullWidth icon={copie ? CheckIcon : CopyIcon} onClick={copier} aria-label={`Copier le code ${code}`}>
      <span aria-live="polite">{copie ? "Copié" : libelle}</span>
    </Button>
  );
}
