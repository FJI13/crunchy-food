import type { Horaire } from "./types";

const minutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** « 23 h », « 10 h 30 », « 1 h » */
export function heureLisible(t: string | number) {
  const m = (((typeof t === "number" ? t : minutes(t)) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h} h${mm ? " " + String(mm).padStart(2, "0") : ""}`;
}

export type StatutHoraires = { ouvert: boolean; libelle: string };

/**
 * Ouvert ou fermé à l'instant donné, à l'heure d'Abidjan (UTC+0).
 * Même logique que public.est_ouvert : un créneau qui finit avant son ouverture passe minuit.
 */
export function statutHoraires(horaires: Horaire[], fermetureTemporaire: boolean, maintenant = new Date()): StatutHoraires {
  const parJour = new Map(horaires.map((h) => [h.jour, h]));
  const j = maintenant.getUTCDay();
  const t = maintenant.getUTCHours() * 60 + maintenant.getUTCMinutes();
  const auj = parJour.get(j);
  const veille = parJour.get((j + 6) % 7);

  const creneau = (h: Horaire | undefined) =>
    h && !h.ferme ? { o: minutes(h.ouverture), f: minutes(h.fermeture), passeMinuit: minutes(h.fermeture) <= minutes(h.ouverture) } : null;
  const a = creneau(auj);
  const v = creneau(veille);

  const finDeVeille = !!v && v.passeMinuit && t < v.f;
  const pendantAuj = !!a && t >= a.o && (a.passeMinuit || t < a.f);
  const ouvert = !fermetureTemporaire && (finDeVeille || pendantAuj);

  if (ouvert) {
    const fin = finDeVeille ? v!.f : a!.f;
    return { ouvert, libelle: `Ouvert jusqu'à ${heureLisible(fin)}` };
  }

  // Prochaine ouverture : plus tard aujourd'hui, sinon le prochain jour ouvert.
  if (!fermetureTemporaire && a && t < a.o) return { ouvert, libelle: `Fermé · réouverture à ${heureLisible(a.o)}` };
  for (let k = 1; k <= 7; k++) {
    const h = creneau(parJour.get((j + k) % 7));
    if (h) return { ouvert, libelle: `Fermé · réouverture à ${heureLisible(h.o)}${k > 1 ? " dans " + k + " jours" : ""}` };
  }
  return { ouvert, libelle: "Fermé" };
}
