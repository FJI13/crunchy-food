"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, EnvelopeSimpleIcon, PhoneIcon, WhatsappLogoIcon } from "@phosphor-icons/react";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { useTic } from "@/components/admin/use-tic";
import { quand } from "@/lib/equipe/commandes";
import { telephoneLisible } from "@/lib/compte/schema";
import { cn } from "@/lib/utils";
import { traiterMessage } from "./actions";

type Message = { id: string; nom: string; telephone: string; message: string; traite: boolean; created_at: string };
const FILTRES = { atraiter: "À traiter", traites: "Traités", tous: "Tous" } as const;

export function MessagesClient({ messages }: { messages: Message[] }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const maintenant = useTic();
  const [filtre, setFiltre] = useState<keyof typeof FILTRES>("atraiter");
  const [etat, setEtat] = useState<Record<string, boolean>>({});
  const traite = (m: Message) => etat[m.id] ?? m.traite;
  const liste = messages.filter((m) => filtre === "tous" || (filtre === "traites" ? traite(m) : !traite(m)));
  const nb = (f: keyof typeof FILTRES) => messages.filter((m) => f === "tous" || (f === "traites" ? traite(m) : !traite(m))).length;

  const basculer = async (m: Message) => {
    const v = !traite(m);
    setEtat((e) => ({ ...e, [m.id]: v }));
    const r = await traiterMessage(m.id, v);
    if (!r.ok) {
      setEtat((e) => ({ ...e, [m.id]: !v }));
      return montrer(r.message, "erreur");
    }
    montrer(v ? `Message de ${m.nom} traité.` : `Message de ${m.nom} remis à traiter.`);
    router.refresh();
  };

  return (
    <>
      <div role="radiogroup" aria-label="Messages" className="flex flex-wrap gap-2">
        {(Object.keys(FILTRES) as (keyof typeof FILTRES)[]).map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={filtre === f}
            onClick={() => setFiltre(f)}
            className={cn("min-h-11 cursor-pointer rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold text-brun", filtre === f ? "bg-jaune" : "bg-blanc")}
          >
            {FILTRES[f]} ({nb(f)})
          </button>
        ))}
      </div>
      {!liste.length && (
        <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-brun bg-blanc px-6 py-10 text-center">
          <EnvelopeSimpleIcon size={56} weight="bold" aria-hidden />
          <span className="font-label text-24 font-bold">{filtre === "atraiter" ? "Tout est traité" : "Aucun message"}</span>
          <span className="text-16">Les messages du formulaire de la page Contact arrivent ici.</span>
        </div>
      )}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {liste.map((m) => {
          const wa = m.telephone.replace(/\D/g, "");
          const fait = traite(m);
          return (
            <li key={m.id} className={cn("flex flex-col gap-2.5 rounded-card border-2 border-brun bg-blanc p-4", fait && "opacity-70")}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-label text-18 font-bold">{m.nom}</span>
                <span className="text-14 text-brun-80">{quand(m.created_at, maintenant)}</span>
              </div>
              <p className="m-0 text-17 leading-body whitespace-pre-line">{m.message}</p>
              <div className="flex flex-wrap items-center gap-2">
                <a href={`tel:+${wa}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-control border-2 border-brun bg-blanc px-3 font-label text-16 font-bold text-brun no-underline">
                  <PhoneIcon size={16} weight="bold" aria-hidden />
                  {telephoneLisible(m.telephone)}
                </a>
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-control border-2 border-brun bg-blanc px-3 font-label text-16 font-bold text-brun no-underline"
                >
                  <WhatsappLogoIcon size={16} weight="bold" aria-hidden />
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => basculer(m)}
                  aria-pressed={fait}
                  className={cn(
                    "ml-auto inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-control border-2 border-brun px-3.5 font-label text-16 font-bold text-brun",
                    fait ? "bg-creme-fonce" : "bg-jaune",
                  )}
                >
                  <CheckIcon size={16} weight="bold" aria-hidden />
                  {fait ? "Traité" : "Marquer comme traité"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
