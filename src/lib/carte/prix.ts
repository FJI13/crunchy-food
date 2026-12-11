/*
  Calcul des prix pour l'AFFICHAGE (fiche, panier, commande).
  Mêmes règles que public.passer_commande, qui reste seule juge du montant final.
*/
import { formatFCFA } from "@/lib/utils";
import type { Carte, Produit, Promotion, Selection, Zone } from "./types";

export function prixLigne(carte: Carte, p: Produit, sel: Selection) {
  const parts: string[] = [];
  let unit = p.prix;

  if (p.tailles.length) {
    const t = p.tailles[sel.taille] ?? p.tailles[0];
    unit += t.prix_sup;
    parts.push(t.nom);
  }
  if (p.viandes.length) parts.push(p.viandes[sel.viande] ?? p.viandes[0]);

  const sauces = carte.sauces.filter((s) => sel.sauces.includes(s.id));
  if (sauces.length) {
    // Les N plus chères sont offertes.
    const prix = sauces.map((s) => s.prix).sort((a, b) => b - a);
    unit += prix.slice(carte.restaurant.sauces_offertes).reduce((a, b) => a + b, 0);
    parts.push(sauces.map((s) => s.nom).join(", "));
  }

  const supps = carte.supplements.filter((s) => sel.supplements.includes(s.id));
  if (supps.length) {
    unit += supps.reduce((a, s) => a + s.prix, 0);
    parts.push("+ " + supps.map((s) => s.nom.replace(/ \(.*\)/, "")).join(", "));
  }

  return { unit, options: parts.join(" · ") };
}

export type LignePanier = { uid: string; produitId: string; selection: Selection; quantite: number };

export type Mode = "livraison" | "retrait";

/** Jour de la semaine à Abidjan (UTC+0) : 0 = dimanche. */
export const jourAbidjan = (d: Date) => d.getUTCDay();

export type ResultatPromo =
  | { etat: "aucun" }
  | { etat: "inconnu"; message: string }
  | { etat: "applique"; code: string; description: string; applicable: boolean };

/** Évalue un code promo sur le panier (message du même ton que la maquette). */
export function evaluerPromo(
  promo: Promotion | undefined,
  code: string | null,
  sousTotal: number,
  mode: Mode,
  quantiteProduit: (id: string) => number,
  maintenant: Date,
): ResultatPromo {
  if (!code) return { etat: "aucun" };
  const jour = maintenant.toISOString().slice(0, 10);
  if (!promo || !promo.active || (promo.debut && jour < promo.debut) || (promo.fin && jour > promo.fin)) {
    return { etat: "inconnu", message: "Ce code n'existe pas. Vérifiez l'orthographe." };
  }
  if (!promo.jours.includes(jourAbidjan(maintenant))) {
    const jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
    const quand = promo.jours.length === 1 ? `le ${jours[promo.jours[0]]} seulement` : "certains jours seulement";
    return { etat: "inconnu", message: `${code} est valable ${quand}.` };
  }
  const assez = sousTotal >= promo.minimum;
  switch (promo.type) {
    case "pourcentage":
      return {
        etat: "applique",
        code,
        applicable: assez,
        description: assez ? `-${promo.valeur} % sur le sous-total` : `-${promo.valeur} % dès ${formatFCFA(promo.minimum)}`,
      };
    case "prix_fixe": {
      const p = promo.produit_id ? quantiteProduit(promo.produit_id) : 0;
      return { etat: "applique", code, applicable: p > 0 && assez, description: promo.titre.replace(/^Le \w+, /, "") };
    }
    case "livraison":
      return {
        etat: "applique",
        code,
        applicable: mode === "livraison" && assez,
        description: mode === "livraison" ? "livraison offerte" : "livraison offerte (pas en retrait)",
      };
    default:
      return { etat: "inconnu", message: "Ce code ne s'utilise pas dans le panier." };
  }
}

export function totauxPanier(
  carte: Carte,
  lignes: LignePanier[],
  mode: Mode,
  zone: Zone | undefined,
  code: string | null,
  /** null tant que l'heure n'est pas connue (rendu serveur) : le code promo n'est pas encore évalué. */
  maintenant: Date | null,
) {
  const produits = new Map(carte.produits.map((p) => [p.id, p]));
  const details = lignes.flatMap((l) => {
    const p = produits.get(l.produitId);
    if (!p) return [];
    const { unit, options } = prixLigne(carte, p, l.selection);
    return [{ ...l, produit: p, unit, options, total: unit * l.quantite }];
  });

  const nombre = details.reduce((a, l) => a + l.quantite, 0);
  const sousTotal = details.reduce((a, l) => a + l.total, 0);
  const qte = (id: string) => details.filter((l) => l.produitId === id).reduce((a, l) => a + l.quantite, 0);

  const promo = code ? carte.promotions.find((p) => p.code === code) : undefined;
  const resultatPromo: ResultatPromo = maintenant
    ? evaluerPromo(promo, code, sousTotal, mode, qte, maintenant)
    : { etat: "aucun" };
  const promoOk = resultatPromo.etat === "applique" && resultatPromo.applicable && promo;

  let remise = 0;
  if (promoOk && promo.type === "pourcentage") remise = Math.round((sousTotal * promo.valeur) / 100);
  if (promoOk && promo.type === "prix_fixe" && promo.produit_id) {
    const p = produits.get(promo.produit_id);
    remise = p ? Math.max(p.prix - promo.valeur, 0) * qte(p.id) : 0;
  }

  const { livraison_offerte_des: seuil, minimum_livraison: minimum } = carte.restaurant;
  const livraisonOfferte = sousTotal >= seuil || !!(promoOk && promo.type === "livraison");
  const frais = mode === "livraison" ? (livraisonOfferte ? 0 : (zone?.frais ?? 0)) : 0;
  const sousMinimum = mode === "livraison" && nombre > 0 && sousTotal < minimum;

  return {
    details,
    nombre,
    sousTotal,
    remise,
    frais,
    total: sousTotal - remise + frais,
    livraisonOfferte,
    resteLivraisonOfferte: Math.max(0, seuil - sousTotal),
    sousMinimum,
    resteMinimum: Math.max(0, minimum - sousTotal),
    resultatPromo,
    /** Code à envoyer au serveur : seulement s'il s'applique vraiment. */
    codeAEnvoyer: promoOk ? code : null,
  };
}
