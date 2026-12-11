import "server-only";
import type { Carte, Produit } from "@/lib/carte/types";
import { ALTERNATIVES } from "@/lib/carte/alternatives";
import { formatFCFA } from "@/lib/utils";
import { estVegetarien } from "./outils";
import { CHIPS_ACCUEIL, type ItemPropose, type ReponseChef } from "./types";

// Réponses calculées sans IA (logique de la maquette ChefAssistant.dc.html), quand aucun modèle ne répond.

export const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ");

const PIMENT = ["", "léger", "relevé", "très piquant"];

/** Plat le plus précisément cité dans un texte déjà normalisé (sans accents, minuscules). */
export function trouverProduit(t: string, produits: Produit[]) {
  let best: { p: Produit; n: string } | null = null;
  for (const p of produits) {
    const n = norm(p.nom).replace(/^(le|la|les) /, "").replace(/ x\d+$/, "");
    if (n.length > 3 && t.includes(n) && (!best || n.length > best.n.length)) best = { p, n };
  }
  return best?.p;
}

const reponse = (texte: string, items?: ItemPropose[], mode: "ensemble" | "au_choix" = "ensemble", budget: number | null = null): ReponseChef => ({
  texte,
  ...(items?.length ? { proposition: { items, mode, budget } } : {}),
  source: "secours",
});

export function repondreSansIA(message: string, carte: Carte, minimumLivraison: number, noteFerme: string): ReponseChef {
  const t = norm(message);
  const P = carte.produits.filter((p) => p.actif);
  const dispo = P.filter((p) => p.disponible);
  const nums = (t.replace(/(\d)[ . ](?=\d{3})/g, "$1").match(/\d+/g) ?? []).map(Number);
  const m = t.match(/on est (\d+)|pour (\d+)|(\d+) (personnes|pers|amis|potes)/);
  const personnes = m ? Number(m.slice(1).find(Boolean)) : 0;
  const budget = nums.filter((n) => n >= 100 && n !== personnes).pop() ?? 0;
  const doux = /pas trop piment|pas trop pique|sans piment|pas pimente|doux/.test(t);

  if (/(passe|passer|confirme|valide|lance).*(commande)|payer|paiement|encaisse/.test(t))
    return { texte: "Je ne passe pas la commande et je ne touche pas au paiement. Tout se vérifie et se valide dans votre panier.", panier: true, source: "secours" };

  const p = trouverProduit(t, P);
  if (p && /contient|ingredient|allerg|gluten|lactose|lait|dedans|quoi|poisson|oeuf/.test(t)) {
    let txt = `${p.nom} : ${p.ingredients.length ? p.ingredients.join(", ") + "." : (p.description ?? "")}\nAllergènes : ${p.allergenes.length ? p.allergenes.join(", ") : "aucun allergène majeur déclaré"}.`;
    if (/gluten/.test(t)) txt += p.allergenes.includes("gluten") ? "\nOui, il contient du gluten." : "\nNon, pas de gluten déclaré.";
    if (p.piquant) txt += `\nPiment : ${PIMENT[p.piquant]}.`;
    if (!p.disponible) txt += "\nAttention, il est épuisé aujourd'hui.";
    return reponse(txt, p.disponible ? [{ id: p.id, quantite: 1 }] : undefined);
  }
  if (p && !p.disponible) {
    const alts = (ALTERNATIVES[p.id] ? [carte.produits.find((x) => x.id === ALTERNATIVES[p.id])] : [])
      .concat(dispo.filter((x) => x.categorie_id === p.categorie_id && x.id !== p.id && Math.abs(x.piquant - p.piquant) <= 1).sort((a, b) => Math.abs(a.prix - p.prix) - Math.abs(b.prix - p.prix)))
      .filter((x, i, arr): x is Produit => !!x && x.disponible && arr.findIndex((y) => y?.id === x.id) === i)
      .slice(0, 2);
    return reponse(
      `${p.nom} est épuisé aujourd'hui, désolé. ${alts.length ? "Deux plats proches, à prix voisin :\n" + alts.map((a) => `• ${a.nom}, ${formatFCFA(a.prix)}`).join("\n") : ""}`,
      alts.map((a) => ({ id: a.id, quantite: 1 })),
      "au_choix",
    );
  }
  if (p) return reponse(`${p.nom}, ${formatFCFA(p.prix)}. ${p.description ?? ""}${noteFerme}`, [{ id: p.id, quantite: 1 }]);

  if (personnes) {
    const n = Math.min(personnes, 20);
    const par = (id: string) => dispo.find((x) => x.id === id);
    let lignes: ItemPropose[] = [
      { id: "bucket-8", quantite: Math.max(1, Math.round(n / 4)) },
      { id: doux ? "pizza-margherita" : "pizza-chicken-bbq", quantite: 1 },
      { id: "frites", quantite: Math.ceil(n / 2) },
      { id: "bissap", quantite: n },
    ].filter((l) => par(l.id));
    const total = (ls: ItemPropose[]) => ls.reduce((s, l) => s + (par(l.id)?.prix ?? 0) * l.quantite, 0);
    if (budget) {
      const frites = lignes.find((l) => l.id === "frites");
      while (frites && total(lignes) > budget && frites.quantite > 1) frites.quantite--;
      if (total(lignes) > budget) lignes = lignes.filter((l) => !l.id.startsWith("pizza"));
    }
    const tot = total(lignes);
    return reponse(
      `Pour ${n}${doux ? ", sans trop de piment" : ""} : de quoi partager et une boisson chacun. Total ${formatFCFA(tot)}${budget ? `, il vous reste ${formatFCFA(budget - tot)}` : ""}.${tot >= carte.restaurant.livraison_offerte_des ? ` La livraison est offerte à partir de ${formatFCFA(carte.restaurant.livraison_offerte_des)}.` : ""}${noteFerme}`,
      lignes,
      "ensemble",
      budget || null,
    );
  }

  if (budget) {
    if (budget < minimumLivraison) {
      const ok = dispo.filter((x) => x.prix <= budget).sort((a, b) => b.prix - a.prix);
      if (!ok.length) {
        const moins = [...dispo].sort((a, b) => a.prix - b.prix)[0];
        return reponse(`Avec ${formatFCFA(budget)}, je n'ai rien sur la carte : le moins cher est ${moins?.nom.toLowerCase()} à ${formatFCFA(moins?.prix ?? 0)}.`);
      }
      const it = ok[0];
      return reponse(
        `Avec ${formatFCFA(budget)}, je peux vous proposer ${it.nom.toLowerCase()} à ${formatFCFA(it.prix)}.\nPour la livraison, la commande minimum est de ${formatFCFA(minimumLivraison)} : il faudra compléter, ou venir le chercher au restaurant.`,
        [{ id: it.id, quantite: 1 }],
        "ensemble",
        budget,
      );
    }
    const plats = dispo.filter((x) => !["boissons", "desserts"].includes(x.categorie_id) && !x.prix_barre);
    const boissons = dispo.filter((x) => x.categorie_id === "boissons" && x.id !== "eau" && x.prix <= 1500);
    const duos = plats
      .flatMap((f) => boissons.map((d) => ({ f, d, total: f.prix + d.prix })))
      .filter((c) => c.total <= budget)
      .sort((a, b) => b.total - a.total);
    const c = duos[0];
    if (!c) {
      const seul = plats.filter((x) => x.prix <= budget).sort((a, b) => b.prix - a.prix)[0];
      if (seul) return reponse(`Avec ${formatFCFA(budget)} : ${seul.nom}, ${formatFCFA(seul.prix)}.${noteFerme}`, [{ id: seul.id, quantite: 1 }], "ensemble", budget);
      return reponse("Je n'ai pas trouvé de plat dans ce budget.");
    }
    return reponse(
      `Avec ${formatFCFA(budget)}, on mange bien : ${c.f.nom} et ${c.d.nom.toLowerCase()}. Total ${formatFCFA(c.total)}${budget - c.total ? `, il vous reste ${formatFCFA(budget - c.total)}` : ", pile dans le budget"}.${noteFerme}`,
      [
        { id: c.f.id, quantite: 1 },
        { id: c.d.id, quantite: 1 },
      ],
      "ensemble",
      budget,
    );
  }

  const liste = (ps: Produit[], intro: string) => {
    const choix = ps.slice(0, 3);
    return reponse(`${intro}\n${choix.map((x) => `• ${x.nom}, ${formatFCFA(x.prix)}`).join("\n")}`, choix.map((x) => ({ id: x.id, quantite: 1 })), "au_choix");
  };
  if (doux) return liste(dispo.filter((x) => x.piquant === 0 && !["boissons", "desserts", "accompagnements"].includes(x.categorie_id)), "Sans piment du tout, mes valeurs sûres :");
  if (/pays|local|ivoir|abidjan|garba|attieke/.test(t)) return liste(dispo.filter((x) => x.sticker === "Du pays"), "Du pays, avec les saveurs d'ici :");
  if (/vege|veggie|sans viande/.test(t)) return liste(dispo.filter((x) => estVegetarien(x) && !["boissons", "desserts"].includes(x.categorie_id)), "Sans viande ni poisson sur la carte :");
  if (/dessert|sucre|glace/.test(t)) return liste(dispo.filter((x) => x.categorie_id === "desserts"), "Pour finir sur une note sucrée :");

  return {
    texte: "Ça, je ne saurais pas vous dire, moi je ne connais que ma cuisine. En revanche, donnez-moi un budget ou une envie et je vous trouve le bon plat.",
    chips: CHIPS_ACCUEIL.slice(0, 4),
    source: "secours",
  };
}
