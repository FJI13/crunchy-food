import type { Metadata } from "next";
import { ConnexionClient } from "./connexion-client";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous pour retrouver vos adresses et recommander en deux clics.",
  robots: { index: false, follow: true },
};

export default function Connexion() {
  return <ConnexionClient />;
}
