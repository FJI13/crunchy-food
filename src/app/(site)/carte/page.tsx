import type { Metadata } from "next";
import { getCarte } from "@/lib/data/carte";
import { HAUTEUR_ENTETE } from "@/components/site/constantes";
import { Pied } from "@/components/site/pied";
import { CarteClient } from "./carte-client";

export const metadata: Metadata = {
  title: "La carte",
  description:
    "Burgers smashés, poulet croustillant, tacos, pizzas, frites, jus locaux et desserts. Prix en FCFA, livraison à Abidjan.",
};

export default async function CartePage() {
  const carte = await getCarte();
  const communes = carte.zones.filter((z) => z.active).length;
  return (
    <main id="contenu" className={`min-h-dvh bg-creme ${HAUTEUR_ENTETE}`}>
      <CarteClient
        resume={`${carte.produits.filter((p) => p.actif).length} produits · ${carte.categories.length} catégories · livrés dans ${communes} communes`}
      />
      <Pied restaurant={carte.restaurant} />
    </main>
  );
}
