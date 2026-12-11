// Partagé serveur / client (pas de "use client" ici : les valeurs doivent rester lisibles côté serveur).

export const LIENS = [
  { href: "/", label: "Accueil" },
  { href: "/carte", label: "La carte" },
  { href: "/promotions", label: "Promos" },
  { href: "/notre-histoire", label: "Notre histoire" },
  { href: "/contact", label: "Contact" },
];

/** Espace sous l'en-tête fixe : 92 px en mobile, 112 px en desktop (bandeau + barre). */
export const HAUTEUR_ENTETE = "pt-[92px] min-[760px]:pt-[112px]";
