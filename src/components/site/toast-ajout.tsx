"use client";

import { useEffect, useRef } from "react";
import { ThumbsUpIcon } from "@phosphor-icons/react";
import { ChefAvatar } from "@/components/ui/brand";
import { pouceLeve } from "@/lib/anim";
import { useUi } from "@/stores/panier";

/** « Double Smash ajouté » : le chef lève le pouce, 1,6 s. */
export function ToastAjout() {
  const toast = useUi((s) => s.toast);
  const masquer = useUi((s) => s.masquerToast);
  const pouce = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!toast) return;
    pouceLeve(pouce.current);
    const t = setTimeout(masquer, 1600);
    return () => clearTimeout(t);
  }, [toast, masquer]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-120 -translate-x-1/2">
      {toast && (
        <div
          key={toast.id}
          className="flex items-center gap-3 rounded-card border-2 border-brun bg-brun py-2 pr-[18px] pl-2 whitespace-nowrap text-creme shadow-hard-jaune"
        >
          <span className="relative size-12 overflow-hidden rounded-full border-2 border-creme bg-creme">
            <ChefAvatar size={44} />
          </span>
          <span ref={pouce} className="inline-flex text-jaune">
            <ThumbsUpIcon size={28} weight="fill" aria-hidden />
          </span>
          <span className="font-label text-18 font-bold">{toast.texte}</span>
        </div>
      )}
    </div>
  );
}
