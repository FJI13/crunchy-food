import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon, PhoneIcon } from "@phosphor-icons/react/ssr";
import { getCarte } from "@/lib/data/carte";

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  robots: { index: false, follow: true },
};

// Pas d'envoi de code pour l'instant (décision du 2026-10-24) : le restaurant réinitialise le mot de passe.
export default async function MotDePasseOublie() {
  const { restaurant: r } = await getCarte();
  const tel = r.telephone.replace(/\s/g, "");
  const wa = (r.whatsapp ?? "").replace(/\D/g, "");
  const message = encodeURIComponent("Bonjour Crunchy Food, j'ai oublié le mot de passe de mon compte. Mon numéro : ");
  const bouton =
    "cf-press flex min-h-[88px] items-center gap-4 rounded-card border-2 border-brun px-5 py-4 text-brun no-underline shadow-hard hover:text-brun";

  return (
    <>
      <Link href="/connexion" className="flex min-h-11 items-center gap-2 self-start font-label text-17 font-bold text-brun no-underline hover:text-orange">
        <ArrowLeftIcon weight="bold" aria-hidden />
        Retour à la connexion
      </Link>
      <h1 className="m-0 font-display text-56 leading-[.9] font-normal min-[760px]:text-[84px]">Mot de passe oublié.</h1>
      <p className="m-0 text-17 leading-normal">
        Écrivez-nous ou appelez-nous avec le numéro de votre compte. Nous vérifions que c&apos;est bien vous, puis nous vous donnons un
        mot de passe provisoire à changer dans votre espace compte.
      </p>
      {wa && (
        <a href={`https://wa.me/${wa}?text=${message}`} target="_blank" rel="noopener noreferrer" className={`${bouton} bg-jaune`}>
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-brun bg-blanc">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo Simple Icons (réseaux) */}
            <img src="https://cdn.simpleicons.org/whatsapp/3A1D0D" alt="" width={28} height={28} className="block" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-display text-[40px] leading-[.9]">WhatsApp</span>
            <span className="font-label text-18 font-bold">{r.whatsapp}</span>
          </span>
        </a>
      )}
      <a href={`tel:${tel}`} className={`${bouton} bg-blanc`}>
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-brun bg-creme">
          <PhoneIcon size={28} weight="bold" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-display text-[40px] leading-[.9]">Appeler</span>
          <span className="font-label text-18 font-bold">{r.telephone}</span>
        </span>
      </a>
      <p className="m-0 border-t-2 border-dotted border-brun pt-4 text-[15px] leading-normal text-brun-80">
        Bientôt : réinitialisation en ligne avec un code envoyé par e-mail.
      </p>
    </>
  );
}
