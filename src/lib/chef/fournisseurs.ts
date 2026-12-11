import "server-only";

// Cascade de 7 modèles gratuits (DECISIONS.md, 2026-10-25) : Groq d'abord (quota par modèle), puis OpenRouter.

type Fournisseur = { nom: "groq" | "openrouter"; url: string; cle: string | undefined };

const GROQ: Fournisseur = { nom: "groq", url: "https://api.groq.com/openai/v1/chat/completions", cle: process.env.GROQ_API_KEY };
const OPENROUTER: Fournisseur = { nom: "openrouter", url: "https://openrouter.ai/api/v1/chat/completions", cle: process.env.OPENROUTER_API_KEY };

export const MODELES: { fournisseur: Fournisseur; id: string }[] = [
  { fournisseur: GROQ, id: "qwen/qwen3.8-27b" },
  { fournisseur: GROQ, id: "openai/gpt-oss-120b" },
  { fournisseur: GROQ, id: "openai/gpt-oss-20b" },
  { fournisseur: OPENROUTER, id: "nvidia/nemotron-3-ultra-550b-a55b:free" },
  { fournisseur: OPENROUTER, id: "nvidia/nemotron-3.5-super-vl:free" },
  { fournisseur: OPENROUTER, id: "google/gemma-4-31b-it:free" },
  { fournisseur: OPENROUTER, id: "openrouter/free" },
];

export type MessageIA =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: AppelOutil[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type AppelOutil = { id: string; type: "function"; function: { name: string; arguments: string } };

export type ReponseModele = { contenu: string; appels: AppelOutil[]; modele: string };

/** Modèles mis de côté (quota atteint, saturé, retiré) jusqu'à une date. Mémoire du serveur. */
const pause = new Map<string, number>();

export class CascadeEpuisee extends Error {}

/** Délai avant de réessayer un modèle en 429 : en-tête retry-after ou x-ratelimit-reset-*, sinon 60 s. */
function delaiPause(r: Response) {
  const s = Number(r.headers.get("retry-after"));
  if (s > 0) return s * 1000;
  const reset = r.headers.get("x-ratelimit-reset-requests") ?? "";
  const m = reset.match(/(?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?/);
  if (m && m[0]) return ((+(m[1] ?? 0) * 60 + +(m[2] ?? 0)) * 60 + +(m[3] ?? 0)) * 1000 || 60_000;
  return 60_000;
}

/**
 * Un tour de conversation avec le premier modèle disponible de la cascade, à partir de `depart`.
 * Renvoie la réponse et l'index du modèle utilisé (pour rester sur le même modèle pendant les appels d'outils).
 */
export async function appelerCascade(
  messages: MessageIA[],
  outils: unknown[],
  depart = 0,
  /** « required » au premier tour : le modèle consulte la carte avant de répondre. */
  choixOutil: "auto" | "required" = "auto",
): Promise<{ reponse: ReponseModele; index: number }> {
  for (let i = depart; i < MODELES.length; i++) {
    const { fournisseur, id } = MODELES[i];
    if (!fournisseur.cle || (pause.get(id) ?? 0) > Date.now()) continue;
    try {
      const r = await fetch(fournisseur.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${fournisseur.cle}`,
          "Content-Type": "application/json",
          ...(fournisseur.nom === "openrouter" ? { "X-Title": "Crunchy Food" } : {}),
        },
        body: JSON.stringify({ model: id, messages, tools: outils, tool_choice: choixOutil, temperature: 0.3, max_tokens: 900 }),
        signal: AbortSignal.timeout(15_000),
      });
      if (r.status === 429) {
        pause.set(id, Date.now() + delaiPause(r));
        continue;
      }
      if (r.status === 401 || r.status === 403 || r.status === 404) {
        pause.set(id, Date.now() + 6 * 3600_000);
        continue;
      }
      if (!r.ok) {
        pause.set(id, Date.now() + 30_000);
        continue;
      }
      const j = await r.json();
      const msg = j.choices?.[0]?.message;
      if (!msg || j.error) {
        pause.set(id, Date.now() + 30_000);
        continue;
      }
      // Certains modèles renvoient leur raisonnement entre balises : on ne garde que la réponse.
      const contenu = String(msg.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      const appels: AppelOutil[] = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
      if (!contenu && !appels.length) {
        pause.set(id, Date.now() + 30_000);
        continue;
      }
      // Appel d'outil écrit en texte (JSON) au lieu du format prévu : inutilisable, on passe au modèle suivant.
      if (!appels.length && /^\[?\s*\[?\s*\{[\s\S]*"(name|function)"\s*:/.test(contenu)) continue;
      return { reponse: { contenu, appels, modele: j.model ?? id }, index: i };
    } catch {
      pause.set(id, Date.now() + 30_000);
    }
  }
  throw new CascadeEpuisee("Aucun modèle disponible");
}
