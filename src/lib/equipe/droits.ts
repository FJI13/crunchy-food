// Pages de l'administration et rôles autorisés (matrice des droits de la maquette Admin).
// Ce fichier ne fait que l'affichage : la RLS et les fonctions SQL restent la vraie protection.

export type RoleEquipe = "admin" | "gerant" | "cuisine" | "livreur";

export const ROLES_LIBELLES: Record<RoleEquipe, string> = {
  admin: "Administrateur",
  gerant: "Gérant",
  cuisine: "Cuisine",
  livreur: "Livreur",
};

export type PageAdmin =
  | "dashboard"
  | "commandes"
  | "produits"
  | "categories"
  | "promos"
  | "livraison"
  | "clients"
  | "messages"
  | "avis"
  | "paiements"
  | "rapports"
  | "parametres"
  | "personnel";

type DefinitionPage = { titre: string; sousTitre: string; chemin: string; roles: RoleEquipe[] };

const DIRECTION: RoleEquipe[] = ["admin", "gerant"];

export const PAGES_ADMIN: Record<PageAdmin, DefinitionPage> = {
  dashboard: { titre: "Tableau de bord", sousTitre: "Données en direct", chemin: "/admin", roles: DIRECTION },
  commandes: {
    titre: "Commandes",
    sousTitre: "Glissez une carte vers la colonne suivante, ou utilisez son bouton.",
    chemin: "/admin/commandes",
    roles: ["admin", "gerant", "cuisine"],
  },
  produits: {
    titre: "Produits",
    sousTitre: "Disponibilité, prix et fiches de la carte.",
    chemin: "/admin/produits",
    roles: ["admin", "gerant", "cuisine"],
  },
  categories: {
    titre: "Catégories",
    sousTitre: "Glissez les lignes pour changer l'ordre sur le site.",
    chemin: "/admin/categories",
    roles: DIRECTION,
  },
  promos: {
    titre: "Promotions",
    sousTitre: "Codes saisis par les clients dans le panier.",
    chemin: "/admin/promotions",
    roles: DIRECTION,
  },
  livraison: {
    titre: "Livraison",
    sousTitre: "Communes, frais, délais et livreurs.",
    chemin: "/admin/livraison",
    roles: DIRECTION,
  },
  clients: {
    titre: "Clients",
    sousTitre: "Comptes clients et historique de commandes.",
    chemin: "/admin/clients",
    roles: DIRECTION,
  },
  // Hors maquette : boîte de réception du formulaire de contact et relecture des avis clients.
  messages: {
    titre: "Messages",
    sousTitre: "Formulaire de contact du site.",
    chemin: "/admin/messages",
    roles: DIRECTION,
  },
  avis: {
    titre: "Avis",
    sousTitre: "Relecture avant publication sur l'accueil.",
    chemin: "/admin/avis",
    roles: DIRECTION,
  },
  paiements: {
    titre: "Paiements",
    sousTitre: "Transactions mobile money, carte et espèces.",
    chemin: "/admin/paiements",
    roles: DIRECTION,
  },
  rapports: {
    titre: "Rapports",
    sousTitre: "Ventes et meilleures ventes, export CSV.",
    chemin: "/admin/rapports",
    roles: DIRECTION,
  },
  parametres: {
    titre: "Paramètres",
    sousTitre: "Horaires, coordonnées, paiements et règles de commande.",
    chemin: "/admin/parametres",
    roles: DIRECTION,
  },
  personnel: {
    titre: "Personnel",
    sousTitre: "Comptes de l'équipe et droits par rôle.",
    chemin: "/admin/personnel",
    roles: ["admin"],
  },
};

export const ORDRE_PAGES = Object.keys(PAGES_ADMIN) as PageAdmin[];

export function peutVoir(role: RoleEquipe, page: PageAdmin) {
  return PAGES_ADMIN[page].roles.includes(role);
}

/** Première page accessible : là où l'on arrive après la connexion. */
export function accueilDuRole(role: RoleEquipe) {
  if (role === "livreur") return "/livreur";
  const page = ORDRE_PAGES.find((p) => peutVoir(role, p));
  return page ? PAGES_ADMIN[page].chemin : "/";
}

/**
 * Matrice des droits (maquette Admin : RIGHTS / MATRIX), affichée en lecture seule dans Personnel.
 * Elle décrit ce que la RLS et les fonctions SQL appliquent réellement : la modifier ici ne change aucun droit.
 */
export const DROITS: { droit: string; roles: RoleEquipe[] }[] = [
  { droit: "Voir le tableau de bord", roles: ["admin", "gerant"] },
  { droit: "Accepter et préparer les commandes", roles: ["admin", "gerant", "cuisine"] },
  { droit: "Marquer un produit épuisé", roles: ["admin", "gerant", "cuisine"] },
  { droit: "Modifier produits et prix", roles: ["admin", "gerant"] },
  { droit: "Gérer les promotions", roles: ["admin", "gerant"] },
  { droit: "Gérer zones et livreurs", roles: ["admin", "gerant"] },
  { droit: "Voir les paiements", roles: ["admin", "gerant"] },
  { droit: "Annuler une commande acceptée", roles: ["admin", "gerant"] },
  { droit: "Modifier les paramètres", roles: ["admin", "gerant"] },
  { droit: "Gérer le personnel", roles: ["admin"] },
  { droit: "Voir ses livraisons", roles: ["livreur"] },
];
