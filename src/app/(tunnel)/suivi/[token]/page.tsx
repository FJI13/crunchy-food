import { Suspense } from "react";
import type { Metadata } from "next";
import { ChefLoader } from "@/components/ui/brand";
import { SuiviClient } from "./suivi-client";

export const metadata: Metadata = {
  title: "Suivi de commande",
  robots: { index: false, follow: false },
};

async function Contenu({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SuiviClient token={token} simulation={process.env.PAIEMENT_SIMULE === "1"} />;
}

export default function SuiviPage({ params }: PageProps<"/suivi/[token]">) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[60vh] items-center justify-center">
          <ChefLoader message="Le chef retrouve votre commande…" />
        </main>
      }
    >
      <Contenu params={params} />
    </Suspense>
  );
}
