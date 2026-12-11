import type { Metadata } from "next";
import { CommandeClient } from "./commande-client";

export const metadata: Metadata = {
  title: "Votre commande",
  robots: { index: false, follow: false },
};

export default function CommandePage() {
  return <CommandeClient />;
}
