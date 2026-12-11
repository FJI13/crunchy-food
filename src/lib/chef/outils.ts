import "server-only";
import type { Carte, Produit } from "@/lib/carte/types";
import { formatFCFA } from "@/lib/utils";
import type { ItemPropose } from "./types";

// Outils donnés au modèle : ils lisent la carte en base. Le modèle ne manipule que des identifiants.

const sansAccents = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const VIANDE = /steak|poulet|boeuf|thon|bacon|viande|merguez|cordon|pepperoni|choukouya|wings|pilon|tender|bucket|chicken|burger|tacos|poisson/;
export const estVegetarien = (p: Produit) => !VIANDE.test(sansAccents([p.nom, p.description, p.ingredients.join(" "), p.allergenes.join(" ")].join(" ")));

export const DEFINITIONS_OUTILS = [
  {
    type: "function",
    function: {
      name: "chercher_plats",
      description:
        "Cherche des plats sur la carte Crunchy Food. Renvoie id, nom, catégorie, prix en FCFA, disponibilité, piquant (0 à 3). À appeler avant toute proposition.",
      parameters: {
        type: "object",
        properties: {
          texte: { type: "string", description: "Mot à chercher dans le nom, la description ou les ingrédients (ex. « garba », « fromage »)." },
          categorie: { type: "string", enum: ["burgers", "poulet", "tacos", "pizzas", "menus", "accompagnements", "boissons", "desserts"] },
          budget_max: { type: "integer", description: "Prix maximum d'un plat, en FCFA." },
          piquant_max: { type: "integer", description: "0 = pas pimenté, 3 = très piquant." },
          vegetarien: { type: "boolean" },
          du_pays: { type: "boolean", description: "Saveurs ivoiriennes (attiéké, garba, alloco, choukouya…)." },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "details_plat",
      description: "Détail d'un plat : ingrédients, allergènes, piquant, calories, tailles et disponibilité.",
      parameters: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    },
  },
  {
    type: "function",
    function: {
      name: "proposer_plats",
      description:
        "Propose au client des plats à ajouter à son panier (il cochera et validera lui-même). Le serveur calcule le total réel. Refusé si un plat est inconnu ou épuisé, ou si le total dépasse le budget du client.",
      parameters: {
        type: "object",
        properties: {
          message: { type: "string", description: "Ton message au client, en français, 3 phrases maximum." },
          items: {
            type: "array",
            items: {
              type: "object",
              properties: { id: { type: "string" }, quantite: { type: "integer", minimum: 1, maximum: 20 } },
              required: ["id", "quantite"],
            },
          },
          mode: { type: "string", enum: ["ensemble", "au_choix"], description: "ensemble : un repas complet ; au_choix : plusieurs options, le client en choisit." },
          budget: { type: "integer", description: "Budget total annoncé par le client, en FCFA, s'il en a donné un." },
        },
        required: ["message", "items", "mode"],
      },
    },
  },
];

function resume(p: Produit, carte: Carte) {
  return {
    id: p.id,
    nom: p.nom,
    categorie: carte.categories.find((c) => c.id === p.categorie_id)?.nom ?? p.categorie_id,
    prix: p.prix,
    disponible: p.disponible,
    piquant: p.piquant,
    ...(p.sticker ? { etiquette: p.sticker } : {}),
    description: p.description,
  };
}

export type ResultatOutil =
  | { type: "donnees"; contenu: string }
  | { type: "proposition"; message: string; items: ItemPropose[]; mode: "ensemble" | "au_choix"; budget: number | null };

export function executerOutil(nom: string, argsTexte: string, carte: Carte): ResultatOutil {
  let a: Record<string, unknown> = {};
  try {
    a = JSON.parse(argsTexte || "{}");
  } catch {
    return { type: "donnees", contenu: JSON.stringify({ erreur: "Arguments illisibles (JSON attendu)." }) };
  }
  const actifs = carte.produits.filter((p) => p.actif);

  if (nom === "chercher_plats") {
    const texte = typeof a.texte === "string" ? sansAccents(a.texte) : "";
    const liste = actifs
      .filter(
        (p) =>
          (!texte || sansAccents([p.nom, p.description, p.ingredients.join(" ")].join(" ")).includes(texte)) &&
          (typeof a.categorie !== "string" || p.categorie_id === a.categorie) &&
          (typeof a.budget_max !== "number" || p.prix <= a.budget_max) &&
          (typeof a.piquant_max !== "number" || p.piquant <= a.piquant_max) &&
          (a.vegetarien !== true || estVegetarien(p)) &&
          (a.du_pays !== true || p.sticker === "Du pays" || /attieke|garba|alloco|choukouya|bissap|gnamakoudji|bouye/.test(sansAccents(p.nom + " " + (p.description ?? "")))),
      )
      .sort((x, y) => Number(y.disponible) - Number(x.disponible) || y.prix - x.prix)
      .slice(0, 15)
      .map((p) => resume(p, carte));
    return { type: "donnees", contenu: JSON.stringify(liste.length ? liste : { resultat: "Aucun plat ne correspond." }) };
  }

  if (nom === "details_plat") {
    const p = actifs.find((x) => x.id === a.id);
    if (!p) return { type: "donnees", contenu: JSON.stringify({ erreur: `Plat inconnu : ${String(a.id)}. Utilise chercher_plats.` }) };
    return {
      type: "donnees",
      contenu: JSON.stringify({
        ...resume(p, carte),
        ingredients: p.ingredients,
        allergenes: p.allergenes.length ? p.allergenes : "aucun allergène majeur déclaré",
        kcal: p.kcal,
        tailles: p.tailles.map((t) => `${t.nom} (+${formatFCFA(t.prix_sup)})`),
      }),
    };
  }

  if (nom === "proposer_plats") {
    const brut = Array.isArray(a.items) ? a.items : [];
    const items: ItemPropose[] = [];
    const erreurs: string[] = [];
    for (const it of brut.slice(0, 12)) {
      const id = String((it as { id?: unknown })?.id ?? "");
      const quantite = Math.min(20, Math.max(1, Math.round(Number((it as { quantite?: unknown })?.quantite) || 1)));
      const p = actifs.find((x) => x.id === id);
      if (!p) erreurs.push(`« ${id} » n'existe pas sur la carte`);
      else if (!p.disponible) erreurs.push(`${p.nom} est épuisé aujourd'hui`);
      else {
        const deja = items.find((x) => x.id === id);
        if (deja) deja.quantite = Math.min(20, deja.quantite + quantite);
        else items.push({ id, quantite });
      }
    }
    if (!items.length && !erreurs.length) erreurs.push("aucun plat proposé");
    const mode = a.mode === "au_choix" ? "au_choix" : "ensemble";
    const budget = typeof a.budget === "number" && a.budget > 0 ? Math.round(a.budget) : null;
    const prix = (it: ItemPropose) => (actifs.find((x) => x.id === it.id)?.prix ?? 0) * it.quantite;
    const total = mode === "ensemble" ? items.reduce((s, it) => s + prix(it), 0) : Math.max(0, ...items.map(prix));
    if (budget && total > budget) erreurs.push(`le total (${formatFCFA(total)}) dépasse le budget du client (${formatFCFA(budget)})`);
    if (erreurs.length)
      return { type: "donnees", contenu: JSON.stringify({ refuse: true, raisons: erreurs, consigne: "Corrige ta proposition et rappelle proposer_plats." }) };
    const message = typeof a.message === "string" && a.message.trim() ? a.message.trim().slice(0, 700) : "Voici ma proposition.";
    return { type: "proposition", message, items, mode, budget };
  }

  return { type: "donnees", contenu: JSON.stringify({ erreur: `Outil inconnu : ${nom}` }) };
}
