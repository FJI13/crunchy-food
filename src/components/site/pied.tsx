import Link from "next/link";
import type { Restaurant } from "@/lib/carte/types";

const LIENS_PIED = [
  { href: "/notre-histoire", label: "Notre histoire" },
  { href: "/promotions", label: "Promotions" },
  { href: "/contact", label: "Contact" },
  { href: "/compte", label: "Mon compte" },
];

/** Pied de page sobre (pages intérieures). L'accueil a son grand pied de page. */
export function Pied({ restaurant }: { restaurant: Restaurant }) {
  return (
    <footer className="bg-brun px-4 py-7 text-creme min-[760px]:px-8">
      <div className="mx-auto flex max-w-site flex-wrap items-center justify-between gap-x-8 gap-y-3 text-16">
        <span>{restaurant.adresse.split(",").slice(0, 2).join(",")}</span>
        <nav aria-label="Liens du pied de page" className="flex flex-wrap gap-x-5 gap-y-1">
          {LIENS_PIED.map((l) => (
            <Link key={l.href} href={l.href} className="flex min-h-11 items-center text-creme underline hover:text-jaune">
              {l.label}
            </Link>
          ))}
        </nav>
        <a
          href={`tel:${restaurant.telephone.replace(/\s/g, "")}`}
          className="flex min-h-11 items-center font-label text-18 font-bold text-creme no-underline hover:text-jaune"
        >
          {restaurant.telephone}
        </a>
      </div>
    </footer>
  );
}
