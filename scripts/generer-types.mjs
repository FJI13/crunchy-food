// Régénère src/lib/supabase/types.ts depuis le schéma du projet Supabase (API de gestion).
// Le jeton (SUPABASE_ACCESS_TOKEN) est lu dans le .env racine du Jarvis, jamais affiché.
// Usage : node scripts/generer-types.mjs

import { readFileSync, writeFileSync } from "node:fs";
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

const rep = await fetch(`https://api.supabase.com/v1/projects/${PROJET}/types/typescript?included_schemas=public`, {
  headers: { Authorization: `Bearer ${jeton}` },
});
if (!rep.ok) {
  console.error(`Échec (${rep.status}) : ${await rep.text()}`);
  process.exit(1);
}
const { types } = await rep.json();
const cible = join(ici, "..", "src", "lib", "supabase", "types.ts");
writeFileSync(cible, types);
console.log(`Types écrits dans src/lib/supabase/types.ts (${types.length} caractères).`);
