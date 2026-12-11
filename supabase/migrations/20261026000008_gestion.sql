-- Crunchy Food · Lot G · étape 4 : gestion (clients, équipe, rapports)

-- Clients avec leurs statistiques (commandes comptées : payées ou en espèces, non annulées).
create function public.clients_admin() returns table (
  id uuid, prenom text, nom text, telephone text, email text, actif boolean, promos_sms boolean,
  created_at timestamptz, commandes int, total int, derniere timestamptz
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, p.nom, p.telephone, p.email, p.actif, p.promos_sms, p.created_at,
         count(c.id) filter (where public.commande_comptee(c))::int,
         coalesce(sum(c.total) filter (where public.commande_comptee(c)), 0)::int,
         max(c.created_at)
  from public.profils p
  left join public.commandes c on c.user_id = p.id
  where p.role = 'client'
    and public.a_role(array['admin', 'gerant']::public.role_utilisateur[])
  group by p.id
  order by max(c.created_at) desc nulls last, p.created_at desc;
$$;

-- Équipe (administrateur seulement) avec la dernière connexion.
create function public.equipe_admin() returns table (
  id uuid, prenom text, nom text, telephone text, email text, role public.role_utilisateur,
  actif boolean, derniere_connexion timestamptz, created_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, p.nom, p.telephone, p.email, p.role, p.actif,
         coalesce(a.derniere_connexion, u.last_sign_in_at), p.created_at
  from public.profils p
  join auth.users u on u.id = p.id
  left join public.acces_livreurs a on a.id = p.id
  where p.role <> 'client'
    and public.a_role(array['admin']::public.role_utilisateur[])
  order by array_position(array['admin', 'gerant', 'cuisine', 'livreur']::public.role_utilisateur[], p.role), p.prenom;
$$;

/*
  Rapport des ventes sur une période [p_debut, p_fin] (dates d'Abidjan, incluses).
  Jours sans vente inclus (0) pour un graphique continu.
*/
create function public.rapport_ventes(p_debut date, p_fin date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_res jsonb;
begin
  if not public.a_role(array['admin', 'gerant']::public.role_utilisateur[]) then
    raise exception 'Réservé au gérant et à l''administrateur.' using errcode = '42501';
  end if;
  if p_fin < p_debut or p_fin - p_debut > 366 then
    raise exception 'Période invalide (un an maximum).' using errcode = 'P0001';
  end if;

  with
  periode as (
    select c.*, public.commande_comptee(c) as comptee, public.annulee_par_restaurant(c) as annulee_resto,
           (c.created_at at time zone 'Africa/Abidjan')::date as jour
    from public.commandes c
    where c.created_at >= p_debut::timestamp at time zone 'Africa/Abidjan'
      and c.created_at < (p_fin + 1)::timestamp at time zone 'Africa/Abidjan'
  ),
  jours as (
    select d::date as jour,
           coalesce(sum(p.total) filter (where p.comptee), 0)::int as ca,
           count(p.id) filter (where p.comptee)::int as nb
    from generate_series(p_debut, p_fin, interval '1 day') d
    left join periode p on p.jour = d::date
    group by d
  ),
  top as (
    select l.produit_id, max(l.nom) as nom, sum(l.quantite)::int as quantite, sum(l.total)::int as ca
    from public.commande_lignes l join periode p on p.id = l.commande_id
    where p.comptee
    group by l.produit_id
    order by sum(l.quantite) desc, sum(l.total) desc
    limit 10
  ),
  moyens as (
    select p.paiement_moyen as moyen, count(*)::int as nb, sum(p.total)::int as ca
    from periode p where p.comptee group by p.paiement_moyen
  )
  select jsonb_build_object(
    'ca', coalesce((select sum(total) from periode where comptee), 0),
    'nb', (select count(*) from periode where comptee),
    'annulees', (select count(*) from periode where annulee_resto),
    'livraison', (select count(*) from periode where comptee and mode = 'livraison'),
    'remises', coalesce((select sum(remise) from periode where comptee), 0),
    'jours', (select jsonb_agg(to_jsonb(j) order by j.jour) from jours j),
    'top', coalesce((select jsonb_agg(to_jsonb(t) order by t.quantite desc, t.ca desc) from top t), '[]'::jsonb),
    'moyens', coalesce((select jsonb_agg(to_jsonb(m) order by m.ca desc) from moyens m), '[]'::jsonb)
  ) into v_res;
  return v_res;
end $$;

revoke execute on function public.clients_admin() from public, anon;
revoke execute on function public.equipe_admin() from public, anon;
revoke execute on function public.rapport_ventes(date, date) from public, anon;
grant execute on function public.clients_admin() to authenticated;
grant execute on function public.equipe_admin() to authenticated;
grant execute on function public.rapport_ventes(date, date) to authenticated;
