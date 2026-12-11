import { statutHoraires } from "./horaires";
import type { Horaire } from "./types";

const QUART = 15 * 60_000;

/**
 * Créneaux de 15 min où le restaurant sera ouvert, à partir de maintenant + 45 min
 * (ou de la prochaine ouverture s'il est fermé). 12 au maximum, comme la maquette.
 * Le serveur revérifie chaque créneau (est_ouvert).
 */
export function creneaux(horaires: Horaire[], fermetureTemporaire: boolean, maintenant: Date, max = 12): Date[] {
  const debut = Math.ceil((maintenant.getTime() + 45 * 60_000) / QUART) * QUART;
  const res: Date[] = [];
  // On cherche sur 48 h au plus.
  for (let t = debut; t < debut + 48 * 3_600_000 && res.length < max; t += QUART) {
    const d = new Date(t);
    if (statutHoraires(horaires, fermetureTemporaire, d).ouvert) res.push(d);
  }
  return res;
}

/** « 20 h 45 » à l'heure d'Abidjan (UTC+0). */
export function heureDe(d: Date) {
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  return `${h} h${m ? " " + String(m).padStart(2, "0") : ""}`;
}
