import { getCarte } from "@/lib/data/carte";
import { CarteProvider } from "@/components/site/carte-provider";
import { SessionSync } from "@/components/site/session";
import { Entete } from "@/components/site/entete";
import { PanierTiroir } from "@/components/site/panier-tiroir";
import { FicheProduit } from "@/components/site/fiche-produit";
import { ToastAjout } from "@/components/site/toast-ajout";
import { ChefAssistant } from "@/components/site/chef-assistant";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const carte = await getCarte();
  return (
    <CarteProvider carte={carte}>
      <SessionSync />
      <a
        href="#contenu"
        className="sr-only z-200 rounded-control bg-jaune px-4 py-2 font-label font-bold focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Aller au contenu
      </a>
      <Entete />
      {children}
      <FicheProduit />
      <PanierTiroir />
      <ChefAssistant />
      <ToastAjout />
    </CarteProvider>
  );
}
