import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Espace livreur", template: "%s · Espace livreur" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#3A1D0D" };

/** Espace livreur : mobile d'abord (390 px), une colonne de 480 px maximum, utilisable d'une main. */
export default function LivreurLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-creme font-body text-17 text-brun">{children}</div>;
}
