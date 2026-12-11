import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { membreAvecRole } from "@/lib/equipe/session";
import { MOYENS } from "@/lib/commande/schema";
import { STATUTS, PAIEMENT_STATUTS } from "@/lib/equipe/commandes";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Cellule CSV : entre guillemets, guillemets doublés ; une formule (=, +, -, @) est neutralisée pour Excel. */
function cellule(v: string | number | null) {
  const t = v == null ? "" : String(v);
  const sur = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t;
  return `"${sur.replace(/"/g, '""')}"`;
}

/**
 * Export des commandes d'une période (CSV, séparateur « ; » et BOM UTF-8 : ouvert tel quel par Excel en français).
 * Gérant et administrateur ; lecture soumise à la RLS.
 */
export async function GET(request: NextRequest) {
  if (!(await membreAvecRole(["admin", "gerant"]))) return new NextResponse("Accès réservé.", { status: 403 });
  const debut = request.nextUrl.searchParams.get("debut") ?? "";
  const fin = request.nextUrl.searchParams.get("fin") ?? "";
  if (!DATE.test(debut) || !DATE.test(fin) || debut > fin) return new NextResponse("Période invalide.", { status: 400 });

  const finExclue = new Date(Date.parse(fin + "T00:00:00Z") + 86400000).toISOString();
  const { data, error } = await (await createClient())
    .from("commandes")
    .select("numero, created_at, statut, mode, client_nom, client_telephone, quartier, sous_total, remise, frais_livraison, total, promo_code, paiement_moyen, paiement_statut, zone:zones_livraison(nom), lignes:commande_lignes(nom, quantite)")
    .gte("created_at", debut + "T00:00:00Z")
    .lt("created_at", finExclue)
    .order("created_at")
    .limit(10000);
  if (error) return new NextResponse("Export impossible.", { status: 500 });

  const entete = ["N°", "Date", "Heure", "Statut", "Mode", "Commune", "Quartier", "Client", "Téléphone", "Articles", "Sous-total", "Remise", "Code promo", "Livraison", "Total", "Paiement", "État du paiement"];
  const lignes = data.map((c) => {
    const date = new Date(c.created_at);
    return [
      `CF-${c.numero}`,
      date.toISOString().slice(0, 10),
      date.toISOString().slice(11, 16),
      STATUTS[c.statut].libelle,
      c.mode === "retrait" ? "Retrait" : "Livraison",
      (c.zone as { nom: string } | null)?.nom ?? "",
      c.quartier ?? "",
      c.client_nom,
      c.client_telephone,
      c.lignes.map((l) => `${l.quantite} × ${l.nom}`).join(", "),
      c.sous_total,
      c.remise,
      c.promo_code ?? "",
      c.frais_livraison,
      c.total,
      MOYENS[c.paiement_moyen].nom,
      PAIEMENT_STATUTS[c.paiement_statut],
    ]
      .map(cellule)
      .join(";");
  });
  const csv = "﻿" + [entete.map(cellule).join(";"), ...lignes].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crunchy-food-commandes-${debut}-au-${fin}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
