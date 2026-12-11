import type { Metadata } from "next";
import { InscriptionClient } from "./inscription-client";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Créez votre compte Crunchy Food : adresses enregistrées, historique, favoris et commande en deux clics.",
  robots: { index: false, follow: true },
};

export default function Inscription() {
  return <InscriptionClient />;
}
