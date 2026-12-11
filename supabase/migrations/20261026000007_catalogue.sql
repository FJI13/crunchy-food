-- Crunchy Food · Lot G · étape 3 : catalogue (produits, catégories, promotions)

-- Photos des produits : lecture publique, écriture par le serveur seulement (clé secrète,
-- après vérification du rôle dans l'action). 5 Mo maximum, JPG / PNG / WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produits', 'produits', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

/*
  Crée ou met à jour un produit et ses options (tailles, viandes) en une seule transaction.
  Exécutée avec les droits de l'appelant : la RLS « gestion » (admin, gérant) s'applique.
  p_produit = { id, categorie_id, nom, description, prix, prix_barre, piquant, allergenes[],
                sticker, photo, disponible, ingredients[] }
  p_tailles = [{ nom, prix_sup }] ; p_viandes = [noms]
*/
create function public.enregistrer_produit(p_produit jsonb, p_tailles jsonb, p_viandes text[], p_nouveau boolean)
returns text
language plpgsql security invoker set search_path = '' as $$
declare
  v_id text := p_produit ->> 'id';
  v_ordre int;
begin
  if not public.a_role(array['admin', 'gerant']::public.role_utilisateur[]) then
    raise exception 'Réservé au gérant et à l''administrateur.' using errcode = '42501';
  end if;

  if p_nouveau then
    if exists (select 1 from public.produits where id = v_id) then
      raise exception 'Un produit porte déjà cet identifiant.' using errcode = 'P0001';
    end if;
    select coalesce(max(ordre), 0) + 1 into v_ordre from public.produits where categorie_id = p_produit ->> 'categorie_id';
    insert into public.produits (id, categorie_id, nom, description, prix, prix_barre, piquant, allergenes,
                                 sticker, photo, disponible, ingredients, ordre)
    values (v_id, p_produit ->> 'categorie_id', p_produit ->> 'nom', nullif(p_produit ->> 'description', ''),
            (p_produit ->> 'prix')::int, nullif(p_produit ->> 'prix_barre', '')::int, (p_produit ->> 'piquant')::smallint,
            array(select jsonb_array_elements_text(p_produit -> 'allergenes')),
            nullif(p_produit ->> 'sticker', ''), nullif(p_produit ->> 'photo', ''), (p_produit ->> 'disponible')::boolean,
            array(select jsonb_array_elements_text(coalesce(p_produit -> 'ingredients', '[]'::jsonb))), v_ordre);
  else
    update public.produits set
      categorie_id = p_produit ->> 'categorie_id',
      nom = p_produit ->> 'nom',
      description = nullif(p_produit ->> 'description', ''),
      prix = (p_produit ->> 'prix')::int,
      prix_barre = nullif(p_produit ->> 'prix_barre', '')::int,
      piquant = (p_produit ->> 'piquant')::smallint,
      allergenes = array(select jsonb_array_elements_text(p_produit -> 'allergenes')),
      sticker = nullif(p_produit ->> 'sticker', ''),
      photo = nullif(p_produit ->> 'photo', ''),
      disponible = (p_produit ->> 'disponible')::boolean
    where id = v_id and actif;
    if not found then
      raise exception 'Produit introuvable.' using errcode = 'P0002';
    end if;
  end if;

  delete from public.produit_options where produit_id = v_id;
  insert into public.produit_options (produit_id, groupe, position, nom, prix_sup)
  select v_id, 'taille', (t.ord - 1)::smallint, btrim(t.val ->> 'nom'), (t.val ->> 'prix_sup')::int
  from jsonb_array_elements(coalesce(p_tailles, '[]'::jsonb)) with ordinality as t(val, ord);
  insert into public.produit_options (produit_id, groupe, position, nom, prix_sup)
  select v_id, 'viande', (v.ord - 1)::smallint, btrim(v.nom), 0
  from unnest(coalesce(p_viandes, '{}')) with ordinality as v(nom, ord);

  return v_id;
end $$;

-- Nouvel ordre des catégories sur le site (liste complète des identifiants, dans l'ordre).
create function public.ordonner_categories(p_ids text[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.a_role(array['admin', 'gerant']::public.role_utilisateur[]) then
    raise exception 'Réservé au gérant et à l''administrateur.' using errcode = '42501';
  end if;
  if (select count(*) from public.categories) <> cardinality(p_ids)
     or exists (select 1 from public.categories c where not (c.id = any (p_ids))) then
    raise exception 'Liste de catégories incomplète.' using errcode = 'P0001';
  end if;
  update public.categories c set ordre = x.ord
  from unnest(p_ids) with ordinality as x(id, ord)
  where c.id = x.id;
end $$;

-- Nombre d'utilisations de chaque code (commandes non annulées).
create function public.usages_promos() returns table (code text, utilisations int)
language sql stable security definer set search_path = '' as $$
  select c.promo_code, count(*)::int
  from public.commandes c
  where c.promo_code is not null and c.statut <> 'annulee'
    and public.a_role(array['admin', 'gerant']::public.role_utilisateur[])
  group by c.promo_code;
$$;

revoke execute on function public.enregistrer_produit(jsonb, jsonb, text[], boolean) from public, anon;
revoke execute on function public.ordonner_categories(text[]) from public, anon;
revoke execute on function public.usages_promos() from public, anon;
grant execute on function public.enregistrer_produit(jsonb, jsonb, text[], boolean) to authenticated;
grant execute on function public.ordonner_categories(text[]) to authenticated;
grant execute on function public.usages_promos() to authenticated;
