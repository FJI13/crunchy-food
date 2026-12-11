"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { Toast } from "@/components/ui/feedback";

type ToastAdmin = { id: number; texte: string; ton: "succes" | "erreur" | "info" };

export const useToastAdmin = create<{ toast: ToastAdmin | null; montrer: (texte: string, ton?: ToastAdmin["ton"]) => void; masquer: () => void }>()(
  (set) => ({
    toast: null,
    montrer: (texte, ton = "succes") => set({ toast: { id: Date.now(), texte, ton } }),
    masquer: () => set({ toast: null }),
  }),
);

/** Confirmation d'une action (2,4 s, maquette) ; une erreur reste 5 s. */
export function ToastAdmin() {
  const toast = useToastAdmin((s) => s.toast);
  const masquer = useToastAdmin((s) => s.masquer);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(masquer, toast.ton === "erreur" ? 5000 : 2400);
    return () => clearTimeout(t);
  }, [toast, masquer]);

  return (
    <div aria-live="polite" className="fixed right-4 bottom-4 left-4 z-120 flex justify-end min-[760px]:left-auto">
      {toast && (
        <Toast key={toast.id} tone={toast.ton} onClose={masquer}>
          {toast.texte}
        </Toast>
      )}
    </div>
  );
}
