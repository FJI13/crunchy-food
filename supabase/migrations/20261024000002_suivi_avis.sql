-- Crunchy Food · Lot C · suivi plus détaillé, avis « note seule »

-- Un avis peut être une simple note en piments (écran « Bon appétit ! ») : texte facultatif.
alter table public.avis alter column texte drop not null;
alter table public.avis drop constraint if exists avis_texte_check;
alter table public.avis add constraint avis_texte_check check (texte is null or char_length(texte) between 3 and 1000);

-- Seuls les avis avec texte sont montrés publiquement.
drop policy "lecture publique" on public.avis;
create policy "lecture publique" on public.avis for select to anon, authenticated
  using ((publie and texte is not null) or user_id = (select auth.uid()) or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

-- Suivi : montants, moyen de paiement, motif d'annulation et note (toujours sans téléphone ni adresse précise).
create or replace function public.suivi_commande(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'numero', c.numero, 'statut', c.statut, 'mode', c.mode, 'zone', z.nom,
    'zone_delai_min', z.delai_min, 'zone_delai_max', z.delai_max,
    'quartier', c.quartier, 'prenom', split_part(c.client_nom, ' ', 1),
    'sous_total', c.sous_total, 'remise', c.remise, 'frais_livraison', c.frais_livraison, 'total', c.total,
    'promo_code', c.promo_code,
    'paiement_moyen', c.paiement_moyen, 'paiement_statut', c.paiement_statut,
    'motif_annulation', c.motif_annulation,
    'programmee_pour', c.programmee_pour, 'created_at', c.created_at,
    'note', (select a.note from public.avis a where a.commande_id = c.id),
    'lignes', (select jsonb_agg(jsonb_build_object(
                 'produit_id', l.produit_id, 'nom', l.nom, 'options', l.options_texte,
                 'quantite', l.quantite, 'total', l.total, 'selection', l.selection) order by l.id)
               from public.commande_lignes l where l.commande_id = c.id),
    'historique', (select jsonb_agg(jsonb_build_object('statut', h.statut, 'at', h.created_at) order by h.created_at)
                   from public.commande_historique h where h.commande_id = c.id))
  from public.commandes c left join public.zones_livraison z on z.id = c.zone_id
  where c.suivi_token = p_token;
$$;
