import { getAvis, getCarte } from "@/lib/data/carte";
import { AnimationsAccueil } from "./_accueil/animations";
import { BarrePanierMobile } from "./_accueil/ilots";
import {
  AppelFinal,
  Avis,
  BandeauPromos,
  Chiffres,
  Hero,
  LaCarte,
  LeChef,
  Livraison,
  NotreCuisine,
  Promotions,
  Signatures,
  ZoneVol,
} from "./_accueil/sections";

// Accueil v4 (design/zip/Accueil v4.dc.html), sections S1 à S11.
export default async function Accueil() {
  const [carte, avis] = await Promise.all([getCarte(), getAvis(6)]);
  return (
    <main id="contenu" className="overflow-x-clip bg-creme">
      <Hero carte={carte} />
      <BandeauPromos carte={carte} />
      <ZoneVol />
      <LaCarte carte={carte} />
      <Signatures carte={carte} />
      <LeChef />
      <Livraison carte={carte} />
      <Chiffres carte={carte} />
      <Promotions carte={carte} />
      <Avis avis={avis} />
      <NotreCuisine carte={carte} />
      <AppelFinal carte={carte} />
      <BarrePanierMobile />
      <AnimationsAccueil />
    </main>
  );
}
