import Image from "next/image";
import { HAUTEUR_ENTETE } from "@/components/site/constantes";
import { Sticker } from "@/components/ui/display";

// Connexion, inscription, mot de passe oublié : photo à gauche, formulaire à droite (maquette Compte.dc.html).
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="contenu" className={`bg-creme text-brun ${HAUTEUR_ENTETE}`}>
      <div className="grid min-[760px]:min-h-[calc(100dvh-112px)] min-[760px]:grid-cols-2">
        <div className="relative h-[200px] overflow-hidden border-b-2 border-brun bg-jaune min-[760px]:h-auto min-[760px]:border-r-2 min-[760px]:border-b-0">
          <Image src="/photos/gens-croque-gros-plan.jpg" alt="Une personne croque dans un burger" fill priority sizes="(min-width: 760px) 50vw, 100vw" className="object-cover" />
          <div className="absolute bottom-4 left-4 min-[760px]:bottom-10 min-[760px]:left-10">
            <Sticker tone="jaune" tilt={-5} className="min-[760px]:text-[28px]">
              Ça craque.
            </Sticker>
          </div>
        </div>
        <div className="flex justify-center px-4 pt-7 pb-24 min-[760px]:px-12 min-[760px]:py-16">
          <div className="flex w-full max-w-[460px] flex-col gap-5">{children}</div>
        </div>
      </div>
    </main>
  );
}
