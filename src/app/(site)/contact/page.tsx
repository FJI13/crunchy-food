import type { Metadata } from "next";
import { EnvelopeSimpleIcon, MapPinIcon, NavigationArrowIcon, PhoneIcon } from "@phosphor-icons/react/ssr";
import { getCarte } from "@/lib/data/carte";
import { HAUTEUR_ENTETE } from "@/components/site/constantes";
import { Pied } from "@/components/site/pied";
import { Button } from "@/components/ui/button";
import { FormulaireContact, HorairesDirect } from "./contact-client";

export const metadata: Metadata = {
  title: "Contact",
  description: "Appelez, écrivez sur WhatsApp ou passez au comptoir : Boulevard Latrille, Cocody Deux-Plateaux, Abidjan.",
};

// Maquette design/zip/Pages.dc.html (page « contact »).
const grandBouton =
  "cf-press box-border flex min-h-[112px] items-center gap-5 rounded-card border-2 border-brun px-6 py-5 text-brun no-underline shadow-hard-lg hover:text-brun min-[760px]:min-h-[148px]";
const pastille = "flex size-[72px] shrink-0 items-center justify-center rounded-full border-2 border-brun";

export default async function Contact() {
  const carte = await getCarte();
  const r = carte.restaurant;
  const tel = r.telephone.replace(/\s/g, "");
  const wa = (r.whatsapp ?? "").replace(/\D/g, "");
  const [rue, quartier, ...ville] = r.adresse.split(",").map((s) => s.trim());

  return (
    <main id="contenu" className={`bg-creme text-brun ${HAUTEUR_ENTETE}`}>
      <div className="mx-auto box-border flex max-w-site flex-col gap-6 px-4 pt-8 pb-16 min-[760px]:gap-14 min-[760px]:px-8 min-[760px]:pt-16 min-[760px]:pb-28">
        <h1 className="m-0 font-display text-[64px] leading-[.86] font-normal min-[760px]:text-[clamp(88px,9vw,133px)]">On vous écoute.</h1>

        <div className="grid gap-5 min-[760px]:grid-cols-2">
          <a href={`tel:${tel}`} className={`${grandBouton} bg-jaune`}>
            <span className={`${pastille} bg-blanc`}>
              <PhoneIcon size={36} weight="bold" aria-hidden />
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="font-display text-[44px] leading-[.9] min-[760px]:text-[64px]">Appeler</span>
              <span className="font-label text-[20px] font-bold">{r.telephone}</span>
            </span>
          </a>
          {wa && (
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={`${grandBouton} bg-blanc`}>
              <span className={`${pastille} bg-creme`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- logo Simple Icons (réseaux) */}
                <img src="https://cdn.simpleicons.org/whatsapp/3A1D0D" alt="" width={36} height={36} className="block" />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="font-display text-[44px] leading-[.9] min-[760px]:text-[64px]">WhatsApp</span>
                <span className="font-label text-[20px] font-bold">{r.whatsapp}</span>
              </span>
            </a>
          )}
        </div>

        <div className="grid items-start gap-6 min-[760px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] min-[760px]:gap-14">
          <div className="flex flex-col gap-5">
            <div className="overflow-hidden rounded-card border-2 border-brun bg-creme-fonce shadow-hard">
              <svg viewBox="0 0 560 300" role="img" aria-label={`Plan stylisé : Crunchy Food sur le ${rue}, ${quartier}`} className="block h-auto w-full">
                <path d="M -20 230 C 120 200 220 250 330 215 C 430 185 500 200 580 170" fill="none" stroke="#3A1D0D" strokeWidth={36} strokeLinecap="round" />
                <path d="M -20 230 C 120 200 220 250 330 215 C 430 185 500 200 580 170" fill="none" stroke="#FFFFFF" strokeWidth={32} strokeLinecap="round" />
                <path d="M 250 -20 C 262 80 240 160 268 320" fill="none" stroke="#3A1D0D" strokeWidth={24} strokeLinecap="round" />
                <path d="M 250 -20 C 262 80 240 160 268 320" fill="none" stroke="#FFFFFF" strokeWidth={20} strokeLinecap="round" />
                <g className="font-label" fontWeight={700} fontSize={15} fill="#5A3A26">
                  <text x={420} y={168}>Bd Latrille</text>
                  <text x={60} y={80}>Deux-Plateaux</text>
                  <text x={330} y={60}>Vers Riviera</text>
                </g>
                <circle cx={300} cy={150} r={22} fill="#E85D04" stroke="#3A1D0D" strokeWidth={3} />
                <circle cx={300} cy={150} r={8} fill="#FFF8EC" />
                <text
                  x={300}
                  y={112}
                  textAnchor="middle"
                  className="font-label"
                  fontWeight={700}
                  fontSize={18}
                  fill="#3A1D0D"
                  stroke="#F3E6CF"
                  strokeWidth={6}
                  paintOrder="stroke"
                >
                  Crunchy Food
                </text>
              </svg>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span className="flex flex-[1_1_240px] gap-2.5 text-17 leading-[1.45]">
                <MapPinIcon size={24} weight="bold" className="mt-0.5 shrink-0" aria-hidden />
                <span>
                  <strong className="font-label text-18">
                    {rue}, {quartier}
                  </strong>
                  <br />
                  {ville.join(", ")}
                </span>
              </span>
              <Button asChild variant="secondary">
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.adresse)}`} target="_blank" rel="noopener noreferrer">
                  <NavigationArrowIcon size={20} weight="bold" aria-hidden />
                  Itinéraire
                </a>
              </Button>
            </div>

            <HorairesDirect horaires={carte.horaires} fermetureTemporaire={r.fermeture_temporaire} />

            {r.email && (
              <span className="flex items-center gap-2 text-16">
                <EnvelopeSimpleIcon weight="bold" aria-hidden />
                <a href={`mailto:${r.email}`} className="text-brun hover:text-orange">
                  {r.email}
                </a>
              </span>
            )}
          </div>

          <div className="relative rounded-card border-2 border-brun bg-blanc px-3.5 py-[18px] shadow-hard min-[760px]:p-7">
            <FormulaireContact />
          </div>
        </div>
      </div>
      <Pied restaurant={r} />
    </main>
  );
}
