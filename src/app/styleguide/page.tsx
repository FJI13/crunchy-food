import type { Metadata } from "next";
import { Styleguide } from "./styleguide";

export const metadata: Metadata = {
  title: "Système de design",
  robots: { index: false, follow: false },
};

export default function StyleguidePage() {
  return <Styleguide />;
}
