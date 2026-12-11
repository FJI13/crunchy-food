// Génère supabase/seed.sql à partir des données simulées du projet
// (../assets/donnees/menu.json et restaurant.json). Rejouable : on conflict do update.
// Usage : node scripts/generer-seed.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ici = dirname(fileURLToPath(import.meta.url));
const donnees = join(ici, "..", "..", "assets", "donnees");
const menu = JSON.parse(readFileSync(join(donnees, "menu.json"), "utf8"));
const resto = JSON.parse(readFileSync(join(donnees, "restaurant.json"), "utf8"));

const q = (v) => (v == null ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a, type = "text") => `array[${(a ?? []).map(q).join(", ")}]::${type}[]`;
const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Catégories qui proposent sauces / suppléments (maquette : SAUCE_CATS, SUPP_CATS).
const SAUCE_CATS = ["burgers", "poulet", "tacos", "accompagnements"];
const SUPP_CATS = ["burgers", "tacos"];

const out = ["-- Généré par scripts/generer-seed.mjs. Données SIMULÉES, à remplacer avant la mise en ligne.", "begin;", ""];
const upsert = (table, cols, rows, key = "id") => {
  if (!rows.length) return;
  const maj = cols.filter((c) => !key.split(",").map((k) => k.trim()).includes(c));
  out.push(
    `insert into public.${table} (${cols.join(", ")}) values\n  ${rows.map((r) => `(${r.join(", ")})`).join(",\n  ")}\n` +
      `on conflict (${key}) do ${maj.length ? `update set ${maj.map((c) => `${c} = excluded.${c}`).join(", ")}` : "nothing"};`,
    "",
  );
};

// Restaurant
upsert(
  "restaurant",
  ["id", "nom", "accroche", "adresse", "telephone", "whatsapp", "email", "reseaux", "temps_preparation_minutes", "minimum_livraison", "livraison_offerte_des"],
  [[1, q(resto.nom), q(resto.accroche), q(resto.adresse), q(resto.telephone), q(resto.whatsapp), q(resto.email), `${q(JSON.stringify(resto.reseaux))}::jsonb`, resto.temps_preparation_minutes, resto.commande_minimum_livraison_fcfa, 15000]],
);

// Horaires : 0 = dimanche (maquette __H)
const H = { 0: ["12:00", "23:00"], 1: ["10:30", "23:00"], 2: ["10:30", "23:00"], 3: ["10:30", "23:00"], 4: ["10:30", "23:00"], 5: ["10:30", "01:00"], 6: ["10:30", "01:00"] };
upsert("horaires", ["jour", "ouverture", "fermeture"], Object.entries(H).map(([j, [o, f]]) => [j, q(o), q(f)]), "jour");

// Zones
upsert(
  "zones_livraison",
  ["id", "nom", "frais", "delai_min", "delai_max", "ordre"],
  resto.zones_livraison.map((z, i) => {
    const [a, b] = z.delai_minutes.split("-").map(Number);
    return [q(slug(z.zone)), q(z.zone), z.frais_fcfa, a, b, i];
  }),
);

// Carte
upsert(
  "categories",
  ["id", "nom", "accroche", "photo", "ordre", "accepte_sauces", "accepte_supplements"],
  menu.categories.map((c, i) => [q(c.id), q(c.nom), q(c.accroche), q(c.photo), i, SAUCE_CATS.includes(c.id), SUPP_CATS.includes(c.id)]),
);
upsert("sauces", ["id", "nom", "prix", "piquant", "ordre"], menu.sauces.map((s, i) => [q(s.id), q(s.nom), s.prix, s.piquant ?? 0, i]));
upsert("supplements", ["id", "nom", "prix", "ordre"], menu.supplements.map((s, i) => [q(s.id), q(s.nom), s.prix, i]));

const ordreParCat = {};
upsert(
  "produits",
  ["id", "categorie_id", "nom", "description", "prix", "prix_barre", "ingredients", "allergenes", "piquant", "kcal", "photo", "sticker", "signature", "disponible", "ordre"],
  menu.produits.map((p) => {
    ordreParCat[p.categorie] = (ordreParCat[p.categorie] ?? -1) + 1;
    return [q(p.id), q(p.categorie), q(p.nom), q(p.description), p.prix, q(p.prix_barre ?? null), arr(p.ingredients), arr(p.allergenes), p.piquant ?? 0, q(p.kcal ?? null), q(p.photo ?? null), q(p.sticker ?? null), !!p.signature, p.disponible !== false, ordreParCat[p.categorie]];
  }),
);

const options = [];
for (const p of menu.produits) {
  (p.options?.taille ?? []).forEach((t, i) => options.push([q(p.id), q("taille"), i, q(t.nom), t.prix]));
  (p.options?.viande ?? []).forEach((v, i) => options.push([q(p.id), q("viande"), i, q(v), 0]));
}
upsert("produit_options", ["produit_id", "groupe", "position", "nom", "prix_sup"], options, "produit_id, groupe, position");

// Promotions (règles détaillées de la maquette admin : PROMOS)
const REGLES = {
  CRUNCH10: { minimum: 5000, debut: "2026-09-01", fin: null, jours: [0, 1, 2, 3, 4, 5, 6], once: true },
  MARDIPOULET: { minimum: 0, debut: "2026-09-01", fin: null, jours: [2], once: false, produit: "bucket-8" },
  LIVRAISONOFFERTE: { minimum: 15000, debut: "2026-10-01", fin: "2026-12-31", jours: [0, 1, 2, 3, 4, 5, 6], once: false },
};
out.push("delete from public.promotions where code is null;", "");
upsert(
  "promotions",
  ["code", "titre", "condition", "type", "valeur", "minimum", "produit_id", "debut", "fin", "jours", "une_fois_par_compte"],
  resto.promotions
    .filter((p) => p.code)
    .map((p) => {
      const r = REGLES[p.code];
      return [q(p.code), q(p.titre), q(p.condition), `${q(p.type)}::public.type_promo`, p.valeur, r.minimum, q(r.produit ?? null), q(r.debut), q(r.fin), arr(r.jours, "smallint"), r.once];
    }),
  "code",
);
for (const p of resto.promotions.filter((x) => !x.code)) {
  out.push(
    `insert into public.promotions (titre, condition, type, valeur, jours) values (${q(p.titre)}, ${q(p.condition)}, ${q(p.type)}::public.type_promo, ${p.valeur}, ${arr([1, 2, 3, 4, 5], "smallint")});`,
    "",
  );
}

// Avis simulés (sans compte ni commande)
out.push("delete from public.avis where user_id is null and commande_id is null;", "");
out.push(
  `insert into public.avis (auteur_nom, quartier, plat, note, texte, created_at) values\n  ${resto.avis
    .map((a) => `(${q(a.nom)}, ${q(a.quartier)}, ${q(a.plat)}, ${a.note}, ${q(a.texte)}, ${q(a.date + "T12:00:00Z")}::timestamptz)`)
    .join(",\n  ")};`,
  "",
);

out.push("commit;", "");
const cible = join(ici, "..", "supabase", "seed.sql");
writeFileSync(cible, out.join("\n"));
console.log(`seed.sql : ${menu.categories.length} catégories, ${menu.produits.length} produits, ${options.length} options, ${menu.sauces.length} sauces, ${menu.supplements.length} suppléments, ${resto.zones_livraison.length} zones, ${resto.promotions.length} promotions, ${resto.avis.length} avis`);
