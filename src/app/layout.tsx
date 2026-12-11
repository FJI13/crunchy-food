import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/motion/motion-provider";
import { bricolage, maidenOrange, ranga } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Crunchy Food · Ça craque.",
    template: "%s · Crunchy Food",
  },
  description:
    "Burgers smashés, poulet croustillant, tacos et pizzas à Abidjan. Commandez en ligne, livraison dans 9 communes, paiement mobile money.",
  applicationName: "Crunchy Food",
};

export const viewport: Viewport = {
  themeColor: "#FFB800",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${maidenOrange.variable} ${ranga.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
