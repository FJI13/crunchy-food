"use client";

import { attribuerLivreur, avancerCommande } from "@/app/admin/commandes/actions";
import { etapeSuivante, numeroCommande, STATUTS, type CommandeAdmin, type Statut } from "@/lib/equipe/commandes";
import { useToastAdmin } from "./toast-admin";
import { useCommandesAdmin } from "./veille-commandes";

/** Avance une commande d'une étape : affichage immédiat, puis base ; retour en arrière si refusé. */
export async function avancer(c: Pick<CommandeAdmin, "id" | "numero" | "statut" | "mode">, vers?: Statut) {
  const cible = vers ?? etapeSuivante(c)?.statut;
  if (!cible) return false;
  const { modifier, charger } = useCommandesAdmin.getState();
  const { montrer } = useToastAdmin.getState();
  const avant = c.statut;
  modifier(c.id, { statut: cible });
  const r = await avancerCommande(c.id, cible);
  if (!r.ok) {
    modifier(c.id, { statut: avant });
    montrer(r.message, "erreur");
  } else {
    montrer(`${numeroCommande(c.numero)} · ${STATUTS[cible].libelle.toLowerCase()}.`);
  }
  await charger();
  return r.ok;
}

export async function choisirLivreur(c: Pick<CommandeAdmin, "id" | "numero" | "livreur_id">, livreur: string | null) {
  const { modifier, charger, livreurs } = useCommandesAdmin.getState();
  const { montrer } = useToastAdmin.getState();
  const avant = c.livreur_id;
  modifier(c.id, { livreur_id: livreur });
  const r = await attribuerLivreur(c.id, livreur);
  if (!r.ok) {
    modifier(c.id, { livreur_id: avant });
    montrer(r.message, "erreur");
  } else {
    const nom = livreurs.find((l) => l.id === livreur)?.nom;
    montrer(nom ? `${nom} livre ${numeroCommande(c.numero)}.` : `Livreur retiré de ${numeroCommande(c.numero)}.`);
  }
  await charger();
}
