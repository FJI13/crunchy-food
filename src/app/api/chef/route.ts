import { getCarte } from "@/lib/data/carte";
import { heureLisible, statutHoraires } from "@/lib/carte/horaires";
import type { Carte } from "@/lib/carte/types";
import { appelerCascade, CascadeEpuisee, type MessageIA } from "@/lib/chef/fournisseurs";
import { DEFINITIONS_OUTILS, executerOutil } from "@/lib/chef/outils";
import { norm, repondreSansIA, trouverProduit } from "@/lib/chef/secours";
import { demandeChefSchema, type ReponseChef } from "@/lib/chef/types";
import { formatFCFA } from "@/lib/utils";
import { ALTERNATIVES } from "@/lib/carte/alternatives";

// Assistant « Le Chef Crunchy » : modèles gratuits en cascade, outils qui lisent la carte en base, secours scripté.

const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MAX_TOURS = 5;

/** 20 messages par tranche de 10 minutes et par visiteur (mémoire du serveur). */
const visites = new Map<string, number[]>();
function limiteAtteinte(ip: string) {
  const maintenant = Date.now();
  const recents = (visites.get(ip) ?? []).filter((t) => maintenant - t < 600_000);
  recents.push(maintenant);
  visites.set(ip, recents);
  if (visites.size > 5000) visites.clear();
  return recents.length > 20;
}

/** Carte en version courte (source de vérité pour les noms, prix et disponibilités). */
function carteCourte(carte: Carte) {
  return carte.produits
    .filter((p) => p.actif)
    .map((p) => `${p.id}|${p.nom}|${p.prix}${p.disponible ? "" : "|ÉPUISÉ"}${p.piquant ? `|p${p.piquant}` : ""}`)
    .join("\n");
}

/** Fiches réelles des plats cités dans le dernier message : le modèle répond à partir de ces données, pas de mémoire. */
function fichesCitees(carte: Carte, texte: string) {
  const cites = new Set<string>();
  const t = norm(texte);
  const p = trouverProduit(t, carte.produits.filter((x) => x.actif));
  if (p) cites.add(p.id);
  for (const x of carte.produits) if (x.actif && t.includes(norm(x.nom).replace(/^(le|la|les) /, ""))) cites.add(x.id);
  return [...cites].slice(0, 4).map((id) => {
    const x = carte.produits.find((y) => y.id === id)!;
    return JSON.stringify({
      id: x.id,
      nom: x.nom,
      prix: x.prix,
      disponible: x.disponible,
      description: x.description,
      ingredients: x.ingredients,
      allergenes: x.allergenes.length ? x.allergenes : "aucun allergène majeur déclaré",
      piquant: x.piquant,
      kcal: x.kcal,
      ...(!x.disponible && ALTERNATIVES[x.id] ? { alternative_conseillee: ALTERNATIVES[x.id] } : {}),
    });
  });
}

function consigne(carte: Carte, statut: { ouvert: boolean; libelle: string }, maintenant: Date, fiches: string[]) {
  const r = carte.restaurant;
  const promos = carte.promotions
    .filter((p) => p.active)
    .map((p) => `${p.code ?? "sans code"} : ${p.titre} (${p.condition ?? ""})`)
    .join(" ; ");
  return `Tu es « le Chef Crunchy », l'assistant de commande de Crunchy Food, fast-food à Abidjan (Cocody Deux-Plateaux).
Nous sommes ${JOURS[maintenant.getUTCDay()]}, il est ${heureLisible(maintenant.getUTCHours() * 60 + maintenant.getUTCMinutes())} à Abidjan. Restaurant : ${statut.libelle}.${statut.ouvert ? "" : " Le client peut préparer son panier : la commande sera programmée à la réouverture."}
Règles de la maison : livraison dans ${carte.zones.filter((z) => z.active).length} communes, commande minimum ${formatFCFA(r.minimum_livraison)} en livraison (pas de minimum en retrait au comptoir), livraison offerte dès ${formatFCFA(r.livraison_offerte_des)}. Promotions : ${promos}.

Comment tu travailles :
- Tu réponds en français, tu vouvoies, ton chaleureux et court : 3 phrases maximum, sans emoji, sans tiret long, prix au format « 3 000 FCFA ».
- Tu ne connais QUE la carte : appelle toujours chercher_plats ou details_plat avant de citer un plat, un prix, un ingrédient ou un allergène. N'invente jamais un plat ni un prix.
- Pour suggérer des plats à commander, appelle proposer_plats (identifiants exacts renvoyés par les outils, quantités). Le client cochera et validera lui-même : tu ne passes jamais la commande et tu ne parles jamais de paiement à sa place.
- Si le client donne un budget, le total proposé ne doit jamais le dépasser (passe-le dans budget). Pour un groupe, prévois à manger et une boisson par personne.
- Un plat épuisé ne se propose pas : propose une alternative proche (alternative_conseillee si elle est indiquée, sinon même catégorie, piment et prix voisins) avec proposer_plats.
- Dès que tu conseilles un ou plusieurs plats à commander, termine par proposer_plats (mode au_choix si le client doit choisir entre plusieurs options).
- Le plat le moins cher de la carte est ${(() => { const m = carte.produits.filter((p) => p.actif && p.disponible).sort((a, b) => a.prix - b.prix)[0]; return m ? `${m.nom} à ${formatFCFA(m.prix)}` : "inconnu"; })()} : ne dis jamais qu'il n'y a rien sans avoir vérifié avec chercher_plats.
- Pour les allergies, cite exactement les allergènes renvoyés par details_plat.
- Si la demande n'a rien à voir avec la cuisine ou la commande, dis gentiment que tu ne connais que ta cuisine et propose de l'aider à choisir.

CARTE COMPLÈTE (id|nom|prix en FCFA|ÉPUISÉ si indisponible|p = piment de 1 à 3). N'existe que ce qui est dans cette liste :
${carteCourte(carte)}
${fiches.length ? `\nFICHES EXACTES DES PLATS CITÉS PAR LE CLIENT (seule source autorisée pour les ingrédients et allergènes, ne rien ajouter) :\n${fiches.join("\n")}` : ""}`;
}

/**
 * IP de confiance. Sur Vercel, `x-real-ip` et le DERNIER maillon de `x-forwarded-for` sont posés
 * par la plateforme et écrasent ce que le client envoie ; le premier maillon de `x-forwarded-for`
 * est, lui, fourni par le client (falsifiable), donc on ne l'utilise pas.
 * (Limite par instance : un compteur partagé type Vercel KV / Upstash suivra au Lot H.)
 */
function ipClient(request: Request) {
  const reel = request.headers.get("x-real-ip")?.trim();
  if (reel) return reel;
  const chaine = request.headers.get("x-forwarded-for");
  if (chaine) {
    const maillons = chaine.split(",").map((s) => s.trim()).filter(Boolean);
    if (maillons.length) return maillons[maillons.length - 1];
  }
  return "local";
}

export async function POST(request: Request) {
  const ip = ipClient(request);
  if (limiteAtteinte(ip))
    return Response.json({ texte: "Doucement, le Chef est débordé. Réessayez dans quelques minutes.", source: "limite" } satisfies ReponseChef, { status: 429 });

  let corps: unknown;
  try {
    corps = await request.json();
  } catch {
    return Response.json({ erreur: "Requête illisible." }, { status: 400 });
  }
  const analyse = demandeChefSchema.safeParse(corps);
  if (!analyse.success) return Response.json({ erreur: "Message invalide." }, { status: 400 });
  const historique = analyse.data.messages;
  const dernier = [...historique].reverse().find((m) => m.role === "user")?.content ?? "";

  const carte = await getCarte();
  const maintenant = new Date();
  const statut = statutHoraires(carte.horaires, carte.restaurant.fermeture_temporaire, maintenant);
  const noteFerme = statut.ouvert ? "" : ` Nous sommes fermés : ${statut.libelle.replace("Fermé · ", "")}, votre commande sera programmée.`;

  const messages: MessageIA[] = [{ role: "system", content: consigne(carte, statut, maintenant, fichesCitees(carte, dernier)) }, ...historique];
  let index = 0;
  try {
    for (let tour = 0; tour < MAX_TOURS; tour++) {
      // Même modèle pendant les appels d'outils ; s'il tombe, le suivant reprend la conversation telle quelle.
      const { reponse, index: utilise } = await appelerCascade(messages, DEFINITIONS_OUTILS, index, tour === 0 ? "required" : "auto");
      index = utilise;
      if (!reponse.appels.length) {
        return Response.json({ texte: reponse.contenu, source: reponse.modele } satisfies ReponseChef);
      }
      messages.push({ role: "assistant", content: reponse.contenu || null, tool_calls: reponse.appels });
      for (const appel of reponse.appels) {
        const res = executerOutil(appel.function.name, appel.function.arguments, carte);
        if (res.type === "proposition") {
          return Response.json({
            texte: res.message,
            proposition: { items: res.items, mode: res.mode, budget: res.budget },
            source: reponse.modele,
          } satisfies ReponseChef);
        }
        messages.push({ role: "tool", tool_call_id: appel.id, content: res.contenu });
      }
    }
  } catch (e) {
    if (!(e instanceof CascadeEpuisee)) console.error("chef", e);
  }
  // Aucun modèle n'a abouti : réponse calculée à partir de la carte.
  return Response.json(repondreSansIA(dernier, carte, carte.restaurant.minimum_livraison, noteFerme));
}
