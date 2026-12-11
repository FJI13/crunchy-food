// Exécute un fichier SQL sur le projet Supabase via l'API de gestion.
// Le jeton (SUPABASE_ACCESS_TOKEN) est lu dans le .env racine du Jarvis, jamais affiché.
// Usage : node scripts/appliquer-sql.mjs supabase/migrations/xxx.sql

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ici = dirname(fileURLToPath(import.meta.url));
const PROJET = "pztgjvmlktbpjalniagc";

function lireEnv(chemin) {
  try {
    return Object.fromEntries(
      readFileSync(chemin, "utf8")
        .split(/\r?\n/)
        .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
        .filter(Boolean)
        .map(([, k, v]) => [k, v.replace(/^["']|["']$/g, "")]),
    );
  } catch {
    return {};
  }
}

const jeton = process.env.SUPABASE_ACCESS_TOKEN || lireEnv(join(ici, "..", "..", "..", "..", ".env")).SUPABASE_ACCESS_TOKEN;
if (!jeton) {
  console.error("SUPABASE_ACCESS_TOKEN introuvable (.env racine du Jarvis).");
  process.exit(1);
}

const fichier = process.argv[2];
const query = fichier === "-e" ? process.argv[3] : readFileSync(fichier, "utf8");

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJET}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query }),
});
const texte = await res.text();
if (!res.ok) {
  console.error(`Échec (${res.status}) : ${texte}`);
  process.exit(1);
}
console.log(texte.length > 4000 ? texte.slice(0, 4000) + "…" : texte);
