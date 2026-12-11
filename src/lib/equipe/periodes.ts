// Périodes des rapports, en dates d'Abidjan (UTC+0) au format AAAA-MM-JJ.

export const PERIODES = {
  "7j": "7 derniers jours",
  "30j": "30 derniers jours",
  mois: "Ce mois-ci",
  "mois-dernier": "Mois dernier",
} as const;
export type Periode = keyof typeof PERIODES | "libre";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Bornes incluses d'une période ; « libre » = dates saisies (sinon 7 jours). */
export function bornes(periode: string | undefined, debut: string | undefined, fin: string | undefined, maintenant: number) {
  const auj = new Date(Math.floor(maintenant / 86400000) * 86400000);
  const jour = (n: number) => iso(new Date(auj.getTime() + n * 86400000));
  switch (periode) {
    case "30j":
      return { periode: "30j" as Periode, debut: jour(-29), fin: jour(0) };
    case "mois":
      return { periode: "mois" as Periode, debut: iso(new Date(Date.UTC(auj.getUTCFullYear(), auj.getUTCMonth(), 1))), fin: jour(0) };
    case "mois-dernier":
      return {
        periode: "mois-dernier" as Periode,
        debut: iso(new Date(Date.UTC(auj.getUTCFullYear(), auj.getUTCMonth() - 1, 1))),
        fin: iso(new Date(Date.UTC(auj.getUTCFullYear(), auj.getUTCMonth(), 0))),
      };
    case "libre":
      if (debut && fin && DATE.test(debut) && DATE.test(fin) && debut <= fin) return { periode: "libre" as Periode, debut, fin };
      return { periode: "7j" as Periode, debut: jour(-6), fin: jour(0) };
    default:
      return { periode: "7j" as Periode, debut: jour(-6), fin: jour(0) };
  }
}
