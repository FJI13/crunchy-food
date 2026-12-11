import { HardHatIcon } from "@phosphor-icons/react/ssr";
import { PAGES_ADMIN, type PageAdmin } from "@/lib/equipe/droits";

/** Contenu d'une page d'administration : titre (52 px), sous-titre, puis le contenu. */
export function PageAdmin({ page, sousTitre, children }: { page: PageAdmin; sousTitre?: string; children: React.ReactNode }) {
  const def = PAGES_ADMIN[page];
  return (
    <main id="contenu" className="flex min-w-0 flex-col gap-5 p-4 min-[760px]:p-6">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
        <h1 className="m-0 font-display text-42 leading-[.95] font-normal min-[760px]:text-[52px]">{def.titre}</h1>
        <span className="text-16 text-brun-80">{sousTitre ?? def.sousTitre}</span>
      </div>
      {children}
    </main>
  );
}

/** Emplacement d'une page pas encore construite (étapes suivantes du Lot G). */
export function EnPreparation({ etape }: { etape: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-brun bg-blanc px-6 py-10 text-center">
      <HardHatIcon size={56} weight="bold" aria-hidden />
      <span className="font-label text-24 font-bold">Page en préparation</span>
      <span className="max-w-[460px] text-16">Elle arrive à l&apos;étape {etape} du lot Administration.</span>
    </div>
  );
}
