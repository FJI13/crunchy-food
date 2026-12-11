import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCarte } from "@/lib/data/carte";
import { getEquipe } from "@/lib/equipe/session";
import { ConnexionLivreur } from "./connexion-livreur";

export const metadata: Metadata = { title: "Connexion" };

async function DejaConnecte() {
  const membre = await getEquipe();
  if (membre?.role === "livreur") redirect("/livreur");
  return null;
}

export default async function PageConnexionLivreur() {
  const { restaurant } = await getCarte();
  return (
    <>
      <Suspense fallback={null}>
        <DejaConnecte />
      </Suspense>
      <ConnexionLivreur telephoneRestaurant={restaurant.telephone} />
    </>
  );
}
