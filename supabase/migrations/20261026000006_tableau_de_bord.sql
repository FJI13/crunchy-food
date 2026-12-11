-- Crunchy Food · Lot G · étape 2 : tableau de bord et commandes

/*
  Une commande « compte » dans les chiffres si elle n'est pas annulée et que son
  paiement a réussi (ou se fait en espèces à la livraison). Les commandes dont le
  paiement mobile n'a jamais abouti ne sont ni des ventes ni des annulations.
  Journée = heure d'Abidjan (UTC+0).
*/
create function public.commande_comptee(c public.commandes) returns boolean
language sql immutable set search_path = '' as $$
  select c.statut <> 'annulee' and (c.paiement_statut = 'reussi' or c.paiement_moyen = 'especes');
$$;

-- Annulée ou refusée par le restaurant (hors paiement abandonné par le client).
create function public.annulee_par_restaurant(c public.commandes) returns boolean
language sql immutable set search_path = '' as $$
  select c.statut = 'annulee'
     and (c.paiement_statut = 'reussi' or c.paiement_moyen = 'especes')
     and c.motif_annulation is distinct from 'Paiement annulé par le client';
$$;

create function public.tableau_de_bord(p_maintenant timestamptz default now()) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_jour timestamptz := date_trunc('day', p_maintenant at time zone 'Africa/Abidjan') at time zone 'Africa/Abidjan';
  v_hier timestamptz := v_jour - interval '1 day';
  v_lundi timestamptz := date_trunc('week', p_maintenant at time zone 'Africa/Abidjan') at time zone 'Africa/Abidjan';
  v_res jsonb;
begin
  if not public.a_role(array['admin', 'gerant']::public.role_utilisateur[]) then
    raise exception 'Réservé au gérant et à l''administrateur.' using errcode = '42501';
  end if;

  with
  -- Les lignes d'un CTE ne sont plus du type commandes : on calcule les drapeaux sur la table.
  auj as (select c.*, public.commande_comptee(c) as comptee, public.annulee_par_restaurant(c) as annulee_resto
          from public.commandes c where c.created_at >= v_jour and c.created_at < p_maintenant),
  -- Hier à la même heure : comparaison juste en cours de journée.
  hier as (select c.*, public.commande_comptee(c) as comptee, public.annulee_par_restaurant(c) as annulee_resto
           from public.commandes c where c.created_at >= v_hier and c.created_at < p_maintenant - interval '1 day'),
  chiffres as (
    select 'auj' as quand,
           coalesce(sum(total) filter (where a.comptee), 0)::int as ca,
           count(*) filter (where a.comptee)::int as nb,
           count(*) filter (where a.annulee_resto)::int as annulees
    from auj a
    union all
    select 'hier',
           coalesce(sum(total) filter (where h.comptee), 0)::int,
           count(*) filter (where h.comptee)::int,
           count(*) filter (where h.annulee_resto)::int
    from hier h
  ),
  semaine as (
    select d::date as jour,
           coalesce((select sum(c.total) from public.commandes c
                     where public.commande_comptee(c)
                       and c.created_at >= d at time zone 'Africa/Abidjan'
                       and c.created_at < (d + interval '1 day') at time zone 'Africa/Abidjan'
                       and c.created_at < p_maintenant), 0)::int as ca,
           coalesce((select sum(c.total) from public.commandes c
                     where public.commande_comptee(c)
                       and c.created_at >= (d - interval '7 days') at time zone 'Africa/Abidjan'
                       and c.created_at < (d - interval '6 days') at time zone 'Africa/Abidjan'), 0)::int as ca_prec
    from generate_series(v_lundi at time zone 'Africa/Abidjan', (v_lundi at time zone 'Africa/Abidjan') + interval '6 days', interval '1 day') d
  ),
  top as (
    select l.produit_id, max(l.nom) as nom, sum(l.quantite)::int as quantite, sum(l.total)::int as ca
    from public.commande_lignes l join auj a on a.id = l.commande_id
    where a.comptee
    group by l.produit_id
    order by sum(l.quantite) desc, sum(l.total) desc
    limit 5
  ),
  paiements as (
    select a.paiement_moyen as moyen, count(*)::int as nb
    from auj a where a.comptee
    group by a.paiement_moyen
  ),
  zones as (
    select coalesce(z.nom, 'Retrait au comptoir') as nom, count(*)::int as nb
    from auj a left join public.zones_livraison z on z.id = a.zone_id
    where a.comptee
    group by coalesce(z.nom, 'Retrait au comptoir')
  )
  select jsonb_build_object(
    'jour', v_jour,
    'aujourdhui', (select to_jsonb(c) - 'quand' from chiffres c where quand = 'auj'),
    'hier', (select to_jsonb(c) - 'quand' from chiffres c where quand = 'hier'),
    'semaine', (select jsonb_agg(jsonb_build_object('jour', jour, 'ca', ca, 'ca_prec', ca_prec) order by jour) from semaine),
    'top', coalesce((select jsonb_agg(to_jsonb(t) order by t.quantite desc, t.ca desc) from top t), '[]'::jsonb),
    'paiements', coalesce((select jsonb_agg(to_jsonb(p) order by p.nb desc) from paiements p), '[]'::jsonb),
    'zones', coalesce((select jsonb_agg(to_jsonb(z) order by z.nb desc, z.nom) from zones z), '[]'::jsonb)
  ) into v_res;
  return v_res;
end $$;

/*
  Livreurs pour l'attribution (cuisine comprise : elle ne lit pas les profils).
  Courses en cours = commandes attribuées pas encore livrées ni annulées.
*/
create function public.livreurs_equipe() returns table (
  id uuid, nom text, telephone text, statut public.statut_livreur, courses int
)
language sql stable security definer set search_path = '' as $$
  select l.id,
         coalesce(nullif(btrim(concat_ws(' ', p.prenom, p.nom)), ''), 'Livreur') as nom,
         p.telephone, l.statut,
         (select count(*)::int from public.commandes c
          where c.livreur_id = l.id and c.statut not in ('livree', 'annulee')) as courses
  from public.livreurs l join public.profils p on p.id = l.id
  where p.actif and p.role = 'livreur'
    and public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[])
  order by l.statut = 'hors_service', 2;
$$;

revoke execute on function public.tableau_de_bord(timestamptz) from public, anon;
revoke execute on function public.livreurs_equipe() from public, anon;
grant execute on function public.tableau_de_bord(timestamptz) to authenticated;
grant execute on function public.livreurs_equipe() to authenticated;
