-- Crunchy Food · Lot B · schéma, règles métier et RLS
-- Règles reprises des maquettes validées (design/zip/Carte.dc.html, Commande.dc.html, Admin.dc.html).

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.role_utilisateur as enum ('client', 'admin', 'gerant', 'cuisine', 'livreur');
create type public.mode_commande as enum ('livraison', 'retrait');
create type public.statut_commande as enum ('nouvelle', 'acceptee', 'preparation', 'prete', 'livraison', 'livree', 'annulee');
create type public.moyen_paiement as enum ('orange_money', 'mtn_momo', 'moov_money', 'wave', 'carte', 'especes');
create type public.statut_paiement as enum ('en_attente', 'reussi', 'echoue', 'rembourse');
create type public.statut_livreur as enum ('disponible', 'en_course', 'hors_service');
create type public.type_promo as enum ('pourcentage', 'prix_fixe', 'livraison', 'menu');

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------

create function public.maj_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- « 4 500 FCFA » avec espaces insécables, comme formatFCFA côté site.
create function public.fcfa(n int) returns text
language sql immutable set search_path = '' as $$
  select reverse(regexp_replace(reverse(n::text), '(\d{3})(?=\d)', '\1' || chr(160), 'g')) || chr(160) || 'FCFA';
$$;

-- Les 10 derniers chiffres : « +225 07 08 12 34 56 » = « 0708123456 ».
create function public.tel_normalise(t text) returns text
language sql immutable set search_path = '' as $$
  select right(regexp_replace(t, '\D', '', 'g'), 10);
$$;

-- ---------------------------------------------------------------------------
-- Restaurant
-- ---------------------------------------------------------------------------

create table public.restaurant (
  id smallint primary key default 1 check (id = 1),
  nom text not null,
  accroche text,
  adresse text not null,
  telephone text not null,
  whatsapp text,
  email text,
  reseaux jsonb not null default '{}'::jsonb,
  temps_preparation_minutes int not null default 15 check (temps_preparation_minutes > 0),
  minimum_livraison int not null default 3000 check (minimum_livraison >= 0),
  livraison_offerte_des int not null default 15000 check (livraison_offerte_des >= 0),
  sauces_offertes smallint not null default 1 check (sauces_offertes >= 0),
  fermeture_temporaire boolean not null default false,
  message_fermeture text,
  updated_at timestamptz not null default now()
);

-- jour : 0 = dimanche … 6 = samedi (comme Date.getDay() et extract(dow)).
-- fermeture <= ouverture : le service passe minuit (ex. 10:30 → 01:00).
create table public.horaires (
  jour smallint primary key check (jour between 0 and 6),
  ouverture time not null,
  fermeture time not null,
  ferme boolean not null default false
);

create table public.zones_livraison (
  id text primary key,
  nom text not null,
  frais int not null check (frais >= 0),
  delai_min int not null check (delai_min > 0),
  delai_max int not null check (delai_max >= delai_min),
  active boolean not null default true,
  ordre int not null default 0
);

-- ---------------------------------------------------------------------------
-- Carte
-- ---------------------------------------------------------------------------

create table public.categories (
  id text primary key,
  nom text not null,
  accroche text,
  photo text,
  ordre int not null default 0,
  accepte_sauces boolean not null default false,
  accepte_supplements boolean not null default false,
  active boolean not null default true
);

create table public.produits (
  id text primary key,
  categorie_id text not null references public.categories (id) on update cascade,
  nom text not null,
  description text,
  prix int not null check (prix >= 0),
  prix_barre int check (prix_barre is null or prix_barre > prix),
  ingredients text[] not null default '{}',
  allergenes text[] not null default '{}',
  piquant smallint not null default 0 check (piquant between 0 and 3),
  kcal int check (kcal is null or kcal >= 0),
  photo text,
  sticker text,
  signature boolean not null default false,
  disponible boolean not null default true,
  actif boolean not null default true,
  ordre int not null default 0,
  updated_at timestamptz not null default now()
);
create index produits_categorie_idx on public.produits (categorie_id, ordre);
create trigger produits_updated_at before update on public.produits
  for each row execute function public.maj_updated_at();

-- Options à choix unique : taille (avec supplément de prix) ou viande.
create table public.produit_options (
  produit_id text not null references public.produits (id) on delete cascade on update cascade,
  groupe text not null check (groupe in ('taille', 'viande')),
  position smallint not null check (position >= 0),
  nom text not null,
  prix_sup int not null default 0 check (prix_sup >= 0),
  primary key (produit_id, groupe, position)
);

create table public.sauces (
  id text primary key,
  nom text not null,
  prix int not null default 0 check (prix >= 0),
  piquant smallint not null default 0 check (piquant between 0 and 3),
  disponible boolean not null default true,
  ordre int not null default 0
);

create table public.supplements (
  id text primary key,
  nom text not null,
  prix int not null check (prix >= 0),
  disponible boolean not null default true,
  ordre int not null default 0
);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  code text unique check (code is null or code = upper(code)),
  titre text not null,
  condition text,
  type public.type_promo not null,
  valeur int not null default 0 check (valeur >= 0),
  minimum int not null default 0 check (minimum >= 0),
  produit_id text references public.produits (id) on update cascade,
  debut date,
  fin date,
  jours smallint[] not null default '{0,1,2,3,4,5,6}',
  une_fois_par_compte boolean not null default false,
  active boolean not null default true,
  check (type <> 'prix_fixe' or produit_id is not null)
);

-- ---------------------------------------------------------------------------
-- Comptes
-- ---------------------------------------------------------------------------

create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  nom text,
  telephone text,
  email text,
  role public.role_utilisateur not null default 'client',
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profils_updated_at before update on public.profils
  for each row execute function public.maj_updated_at();

-- Vrai si l'utilisateur connecté est actif et a l'un des rôles donnés.
create function public.a_role(roles public.role_utilisateur[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profils p
    where p.id = auth.uid() and p.actif and p.role = any (roles)
  );
$$;

-- Profil créé automatiquement à l'inscription.
create function public.creer_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profils (id, email, telephone, nom)
  values (new.id, new.email, new.phone, new.raw_user_meta_data ->> 'nom');
  return new;
end $$;
create trigger auth_creer_profil after insert on auth.users
  for each row execute function public.creer_profil();

-- Seul un administrateur (ou le serveur) peut changer un rôle ou désactiver un compte.
create function public.proteger_profil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.role is distinct from old.role or new.actif is distinct from old.actif)
     and auth.uid() is not null
     and not public.a_role(array['admin']::public.role_utilisateur[]) then
    raise exception 'Seul un administrateur peut modifier le rôle ou l''état d''un compte.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profils_proteger before update on public.profils
  for each row execute function public.proteger_profil();

create table public.adresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profils (id) on delete cascade,
  libelle text not null,
  zone_id text not null references public.zones_livraison (id) on update cascade,
  quartier text not null,
  repere text,
  par_defaut boolean not null default false,
  created_at timestamptz not null default now()
);
create index adresses_user_idx on public.adresses (user_id);

create table public.favoris (
  user_id uuid not null references public.profils (id) on delete cascade,
  produit_id text not null references public.produits (id) on delete cascade on update cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, produit_id)
);

create table public.livreurs (
  id uuid primary key references public.profils (id) on delete cascade,
  statut public.statut_livreur not null default 'hors_service',
  updated_at timestamptz not null default now()
);
create trigger livreurs_updated_at before update on public.livreurs
  for each row execute function public.maj_updated_at();

-- ---------------------------------------------------------------------------
-- Commandes
-- ---------------------------------------------------------------------------

create sequence public.commandes_numero_seq start 3001;

create table public.commandes (
  id uuid primary key default gen_random_uuid(),
  numero int not null unique default nextval('public.commandes_numero_seq'),
  user_id uuid references public.profils (id) on delete set null,
  client_nom text not null,
  client_telephone text not null,
  mode public.mode_commande not null,
  zone_id text references public.zones_livraison (id) on update cascade,
  quartier text,
  repere text,
  statut public.statut_commande not null default 'nouvelle',
  paiement_moyen public.moyen_paiement not null,
  paiement_statut public.statut_paiement not null default 'en_attente',
  sous_total int not null check (sous_total >= 0),
  remise int not null default 0 check (remise >= 0),
  frais_livraison int not null default 0 check (frais_livraison >= 0),
  total int not null check (total >= 0),
  promo_code text,
  programmee_pour timestamptz,
  livreur_id uuid references public.livreurs (id) on delete set null,
  motif_annulation text,
  -- Jeton du lien de suivi (commande sans compte).
  suivi_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (mode = 'retrait' or (zone_id is not null and quartier is not null)),
  check (total = sous_total - remise + frais_livraison)
);
alter sequence public.commandes_numero_seq owned by public.commandes.numero;
create index commandes_user_idx on public.commandes (user_id, created_at desc);
create index commandes_statut_idx on public.commandes (statut, created_at desc);
create index commandes_livreur_idx on public.commandes (livreur_id) where livreur_id is not null;
create index commandes_promo_tel_idx on public.commandes (promo_code, public.tel_normalise(client_telephone)) where promo_code is not null;
create trigger commandes_updated_at before update on public.commandes
  for each row execute function public.maj_updated_at();

create table public.commande_lignes (
  id uuid primary key default gen_random_uuid(),
  commande_id uuid not null references public.commandes (id) on delete cascade,
  produit_id text references public.produits (id) on delete set null on update cascade,
  -- Instantané au moment de la commande : la carte peut changer ensuite.
  nom text not null,
  options_texte text,
  selection jsonb not null default '{}'::jsonb,
  quantite int not null check (quantite between 1 and 20),
  prix_unitaire int not null check (prix_unitaire >= 0),
  total int not null check (total = prix_unitaire * quantite)
);
create index commande_lignes_commande_idx on public.commande_lignes (commande_id);

create table public.commande_historique (
  id bigint generated always as identity primary key,
  commande_id uuid not null references public.commandes (id) on delete cascade,
  statut public.statut_commande not null,
  par uuid references public.profils (id) on delete set null,
  created_at timestamptz not null default now()
);
create index commande_historique_commande_idx on public.commande_historique (commande_id, created_at);

create function public.historiser_statut() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.statut is distinct from old.statut then
    insert into public.commande_historique (commande_id, statut, par)
    values (new.id, new.statut, auth.uid());
  end if;
  return new;
end $$;
create trigger commandes_historique after insert or update of statut on public.commandes
  for each row execute function public.historiser_statut();

create table public.paiements (
  id uuid primary key default gen_random_uuid(),
  commande_id uuid not null references public.commandes (id) on delete cascade,
  moyen public.moyen_paiement not null,
  montant int not null check (montant >= 0),
  statut public.statut_paiement not null default 'en_attente',
  fournisseur text,
  reference text unique,
  donnees jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index paiements_commande_idx on public.paiements (commande_id);
create trigger paiements_updated_at before update on public.paiements
  for each row execute function public.maj_updated_at();

create table public.avis (
  id uuid primary key default gen_random_uuid(),
  commande_id uuid references public.commandes (id) on delete set null,
  user_id uuid references public.profils (id) on delete set null,
  auteur_nom text not null,
  quartier text,
  plat text,
  note smallint not null check (note between 1 and 5),
  texte text not null check (char_length(texte) between 3 and 1000),
  publie boolean not null default true,
  created_at timestamptz not null default now(),
  unique (commande_id)
);
create index avis_publie_idx on public.avis (created_at desc) where publie;

-- ---------------------------------------------------------------------------
-- Règles métier
-- ---------------------------------------------------------------------------

-- Le restaurant accepte-t-il les commandes à cet instant (heure d'Abidjan) ?
create function public.est_ouvert(a timestamptz default now()) returns boolean
language plpgsql stable set search_path = '' as $$
declare
  loc timestamp := a at time zone 'Africa/Abidjan';
  j smallint := extract(dow from loc)::smallint;
  t time := loc::time;
  h record;
begin
  if (select fermeture_temporaire from public.restaurant where id = 1) then
    return false;
  end if;
  -- Créneau du jour.
  select * into h from public.horaires where jour = j and not ferme;
  if found and (
       (h.fermeture > h.ouverture and t >= h.ouverture and t < h.fermeture)
    or (h.fermeture <= h.ouverture and t >= h.ouverture)) then
    return true;
  end if;
  -- Fin du créneau de la veille qui passe minuit.
  select * into h from public.horaires where jour = (j + 6) % 7 and not ferme;
  return found and h.fermeture <= h.ouverture and t < h.fermeture;
end $$;

/*
  Crée une commande à partir du panier et calcule TOUS les montants côté base.
  Le client n'envoie que des identifiants et des quantités, jamais un prix.
  Réservée au serveur (service_role) : la route de paiement l'appelle avec
  l'utilisateur vérifié (p_user, null pour une commande sans compte).

  p_panier = {
    "client": {"nom": "...", "telephone": "..."},
    "mode": "livraison" | "retrait",
    "zone_id": "...", "quartier": "...", "repere": "...",
    "paiement": "orange_money" | "mtn_momo" | "moov_money" | "wave" | "carte" | "especes",
    "promo": "CRUNCH10" | null,
    "programmee_pour": "2026-10-25T12:00:00Z" | null,
    "lignes": [{"produit_id": "...", "quantite": 1, "taille": 0, "viande": 0,
                "sauces": ["bbq"], "supplements": ["cheddar"]}]
  }
*/
create function public.passer_commande(p_panier jsonb, p_user uuid default null)
returns table (commande_id uuid, numero int, total int, suivi_token uuid)
language plpgsql security definer set search_path = '' as $$
declare
  r public.restaurant;
  z public.zones_livraison;
  pr public.promotions;
  v_mode public.mode_commande;
  v_paiement public.moyen_paiement;
  v_prog timestamptz := nullif(p_panier ->> 'programmee_pour', '')::timestamptz;
  v_nom text := btrim(p_panier -> 'client' ->> 'nom');
  v_tel text := btrim(p_panier -> 'client' ->> 'telephone');
  v_code text := nullif(upper(btrim(coalesce(p_panier ->> 'promo', ''))), '');
  v_ligne jsonb;
  v_p public.produits;
  v_c public.categories;
  v_qte int;
  v_unit int;
  v_parts text[];
  v_opt public.produit_options;
  v_prix_sauces int[];
  v_sup int;
  v_noms text[];
  v_sous_total int := 0;
  v_remise int := 0;
  v_frais int := 0;
  v_jour smallint := extract(dow from now() at time zone 'Africa/Abidjan')::smallint;
  v_lignes jsonb := '[]'::jsonb;
  v_id uuid;
  v_num int;
  v_token uuid;
  v_total int;
  v_nb_lignes int := 0;
begin
  select * into r from public.restaurant where id = 1;

  -- Client
  if v_nom is null or char_length(v_nom) < 2 then
    raise exception 'Indiquez votre nom.' using errcode = 'P0001';
  end if;
  if v_tel is null or v_tel !~ '^\+?[0-9 ]{8,20}$' then
    raise exception 'Indiquez un numéro de téléphone valide.' using errcode = 'P0001';
  end if;

  begin
    v_mode := (p_panier ->> 'mode')::public.mode_commande;
    v_paiement := (p_panier ->> 'paiement')::public.moyen_paiement;
  exception when others then
    raise exception 'Mode de commande ou moyen de paiement inconnu.' using errcode = 'P0001';
  end;
  if v_mode is null or v_paiement is null then
    raise exception 'Choisissez la livraison ou le retrait, et un moyen de paiement.' using errcode = 'P0001';
  end if;

  -- Horaires
  if v_prog is null then
    if not public.est_ouvert(now()) then
      raise exception 'Le restaurant est fermé. Programmez votre commande pour l''ouverture.' using errcode = 'P0001';
    end if;
  elsif v_prog < now() + interval '15 minutes' or v_prog > now() + interval '7 days' then
    raise exception 'Choisissez un créneau entre 15 minutes et 7 jours à partir de maintenant.' using errcode = 'P0001';
  elsif not public.est_ouvert(v_prog) then
    raise exception 'Ce créneau est en dehors des horaires d''ouverture.' using errcode = 'P0001';
  end if;

  -- Lignes
  if jsonb_typeof(p_panier -> 'lignes') <> 'array' or jsonb_array_length(p_panier -> 'lignes') = 0 then
    raise exception 'Votre panier est vide.' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_panier -> 'lignes') > 50 then
    raise exception 'Trop d''articles différents dans le panier.' using errcode = 'P0001';
  end if;

  for v_ligne in select value from jsonb_array_elements(p_panier -> 'lignes') loop
    select * into v_p from public.produits where id = v_ligne ->> 'produit_id' and actif;
    if not found then
      raise exception 'Un article du panier n''existe plus sur la carte.' using errcode = 'P0001';
    end if;
    if not v_p.disponible then
      raise exception '% est épuisé. Retirez-le du panier pour continuer.', v_p.nom using errcode = 'P0001';
    end if;
    select * into v_c from public.categories where id = v_p.categorie_id;

    v_qte := coalesce((v_ligne ->> 'quantite')::int, 1);
    if v_qte < 1 or v_qte > 20 then
      raise exception 'Quantité invalide pour %.', v_p.nom using errcode = 'P0001';
    end if;

    v_unit := v_p.prix;
    v_parts := '{}';

    -- Taille (prix supplémentaire) puis viande
    if exists (select 1 from public.produit_options o where o.produit_id = v_p.id and o.groupe = 'taille') then
      select * into v_opt from public.produit_options o
        where o.produit_id = v_p.id and o.groupe = 'taille' and o.position = coalesce((v_ligne ->> 'taille')::int, 0);
      if not found then raise exception 'Taille invalide pour %.', v_p.nom using errcode = 'P0001'; end if;
      v_unit := v_unit + v_opt.prix_sup;
      v_parts := v_parts || v_opt.nom;
    end if;
    if exists (select 1 from public.produit_options o where o.produit_id = v_p.id and o.groupe = 'viande') then
      select * into v_opt from public.produit_options o
        where o.produit_id = v_p.id and o.groupe = 'viande' and o.position = coalesce((v_ligne ->> 'viande')::int, 0);
      if not found then raise exception 'Viande invalide pour %.', v_p.nom using errcode = 'P0001'; end if;
      v_parts := v_parts || v_opt.nom;
    end if;

    -- Sauces : les N plus chères sont offertes (N = sauces_offertes), comme dans la maquette.
    if jsonb_array_length(coalesce(v_ligne -> 'sauces', '[]')) > 0 then
      if not v_c.accepte_sauces then
        raise exception 'Pas de sauce au choix pour %.', v_p.nom using errcode = 'P0001';
      end if;
      select array_agg(s.prix order by s.prix desc), array_agg(s.nom order by s.ordre)
        into v_prix_sauces, v_noms
        from public.sauces s
        where s.disponible and s.id in (select jsonb_array_elements_text(v_ligne -> 'sauces'));
      if coalesce(array_length(v_noms, 1), 0) <> (select count(distinct x) from jsonb_array_elements_text(v_ligne -> 'sauces') x) then
        raise exception 'Une sauce choisie n''est plus disponible.' using errcode = 'P0001';
      end if;
      v_unit := v_unit + coalesce((select sum(x) from unnest(v_prix_sauces[r.sauces_offertes + 1:]) x), 0);
      v_parts := v_parts || array_to_string(v_noms, ', ');
    end if;

    -- Suppléments
    if jsonb_array_length(coalesce(v_ligne -> 'supplements', '[]')) > 0 then
      if not v_c.accepte_supplements then
        raise exception 'Pas de supplément pour %.', v_p.nom using errcode = 'P0001';
      end if;
      select coalesce(sum(s.prix), 0), array_agg(regexp_replace(s.nom, ' \(.*\)', '') order by s.ordre)
        into v_sup, v_noms
        from public.supplements s
        where s.disponible and s.id in (select jsonb_array_elements_text(v_ligne -> 'supplements'));
      if coalesce(array_length(v_noms, 1), 0) <> (select count(distinct x) from jsonb_array_elements_text(v_ligne -> 'supplements') x) then
        raise exception 'Un supplément choisi n''est plus disponible.' using errcode = 'P0001';
      end if;
      v_unit := v_unit + v_sup;
      v_parts := v_parts || ('+ ' || array_to_string(v_noms, ', '));
    end if;

    v_sous_total := v_sous_total + v_unit * v_qte;
    v_nb_lignes := v_nb_lignes + 1;
    v_lignes := v_lignes || jsonb_build_object(
      'produit_id', v_p.id, 'nom', v_p.nom, 'options_texte', nullif(array_to_string(v_parts, ' · '), ''),
      'selection', v_ligne - 'produit_id' - 'quantite', 'quantite', v_qte, 'prix_unitaire', v_unit);
  end loop;

  -- Livraison
  if v_mode = 'livraison' then
    select * into z from public.zones_livraison where id = p_panier ->> 'zone_id' and active;
    if not found then
      raise exception 'Nous ne livrons pas encore cette commune. Choisissez une autre zone ou le retrait.' using errcode = 'P0001';
    end if;
    if coalesce(btrim(p_panier ->> 'quartier'), '') = '' then
      raise exception 'Indiquez votre quartier pour la livraison.' using errcode = 'P0001';
    end if;
    if v_sous_total < r.minimum_livraison then
      raise exception 'Commande minimum en livraison : %.', public.fcfa(r.minimum_livraison) using errcode = 'P0001';
    end if;
    v_frais := case when v_sous_total >= r.livraison_offerte_des then 0 else z.frais end;
  end if;

  -- Code promo
  if v_code is not null then
    select * into pr from public.promotions p where p.code = v_code and p.active;
    if not found
       or (pr.debut is not null and (now() at time zone 'Africa/Abidjan')::date < pr.debut)
       or (pr.fin is not null and (now() at time zone 'Africa/Abidjan')::date > pr.fin) then
      raise exception 'Ce code n''existe pas ou n''est plus valable.' using errcode = 'P0001';
    end if;
    if not (v_jour = any (pr.jours)) then
      raise exception '% n''est pas valable aujourd''hui.', v_code using errcode = 'P0001';
    end if;
    if v_sous_total < pr.minimum then
      raise exception '% est valable dès %.', v_code, public.fcfa(pr.minimum) using errcode = 'P0001';
    end if;
    if pr.une_fois_par_compte and exists (
      select 1 from public.commandes c
      where c.promo_code = v_code and c.statut <> 'annulee'
        and (c.user_id = p_user or public.tel_normalise(c.client_telephone) = public.tel_normalise(v_tel))) then
      raise exception '% a déjà été utilisé sur ce compte.', v_code using errcode = 'P0001';
    end if;

    if pr.type = 'pourcentage' then
      v_remise := round(v_sous_total * pr.valeur / 100.0);
    elsif pr.type = 'prix_fixe' then
      select coalesce(sum(greatest(p.prix - pr.valeur, 0) * (l ->> 'quantite')::int), 0) into v_remise
        from jsonb_array_elements(v_lignes) l join public.produits p on p.id = l ->> 'produit_id'
        where p.id = pr.produit_id;
      if v_remise = 0 then
        raise exception '% s''applique au produit en promotion : ajoutez-le au panier.', v_code using errcode = 'P0001';
      end if;
    elsif pr.type = 'livraison' then
      if v_mode <> 'livraison' then
        raise exception '% s''applique à la livraison seulement.', v_code using errcode = 'P0001';
      end if;
      v_frais := 0;
    else
      raise exception 'Ce code ne s''utilise pas dans le panier.' using errcode = 'P0001';
    end if;
  end if;

  v_total := v_sous_total - v_remise + v_frais;

  insert into public.commandes (
    user_id, client_nom, client_telephone, mode, zone_id, quartier, repere,
    paiement_moyen, sous_total, remise, frais_livraison, total, promo_code, programmee_pour)
  values (
    p_user, v_nom, v_tel, v_mode,
    case when v_mode = 'livraison' then z.id end,
    case when v_mode = 'livraison' then btrim(p_panier ->> 'quartier') end,
    case when v_mode = 'livraison' then nullif(btrim(p_panier ->> 'repere'), '') end,
    v_paiement, v_sous_total, v_remise, v_frais, v_total, v_code, v_prog)
  returning commandes.id, commandes.numero, commandes.suivi_token into v_id, v_num, v_token;

  insert into public.commande_lignes (commande_id, produit_id, nom, options_texte, selection, quantite, prix_unitaire, total)
  select v_id, l ->> 'produit_id', l ->> 'nom', l ->> 'options_texte', l -> 'selection',
         (l ->> 'quantite')::int, (l ->> 'prix_unitaire')::int,
         (l ->> 'quantite')::int * (l ->> 'prix_unitaire')::int
  from jsonb_array_elements(v_lignes) l;

  return query select v_id, v_num, v_total, v_token;
end $$;

-- Suivi public d'une commande par son jeton (sans données personnelles).
create function public.suivi_commande(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'numero', c.numero, 'statut', c.statut, 'mode', c.mode, 'zone', z.nom,
    'total', c.total, 'paiement_statut', c.paiement_statut,
    'programmee_pour', c.programmee_pour, 'created_at', c.created_at,
    'lignes', (select jsonb_agg(jsonb_build_object('nom', l.nom, 'options', l.options_texte, 'quantite', l.quantite) order by l.nom)
               from public.commande_lignes l where l.commande_id = c.id),
    'historique', (select jsonb_agg(jsonb_build_object('statut', h.statut, 'at', h.created_at) order by h.created_at)
                   from public.commande_historique h where h.commande_id = c.id))
  from public.commandes c left join public.zones_livraison z on z.id = c.zone_id
  where c.suivi_token = p_token;
$$;

-- Cuisine, gérant, admin : passer un produit épuisé / disponible.
create function public.changer_disponibilite(p_produit text, p_disponible boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[]) then
    raise exception 'Action réservée à l''équipe.' using errcode = '42501';
  end if;
  update public.produits set disponible = p_disponible where id = p_produit;
  if not found then raise exception 'Produit introuvable.' using errcode = 'P0001'; end if;
end $$;

revoke execute on function public.passer_commande(jsonb, uuid) from public, anon, authenticated;
grant execute on function public.passer_commande(jsonb, uuid) to service_role;
revoke execute on function public.creer_profil() from public, anon, authenticated;
revoke execute on function public.historiser_statut() from public, anon, authenticated;
grant execute on function public.suivi_commande(uuid) to anon, authenticated;
revoke execute on function public.changer_disponibilite(text, boolean) from public, anon;
grant execute on function public.changer_disponibilite(text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.restaurant enable row level security;
alter table public.horaires enable row level security;
alter table public.zones_livraison enable row level security;
alter table public.categories enable row level security;
alter table public.produits enable row level security;
alter table public.produit_options enable row level security;
alter table public.sauces enable row level security;
alter table public.supplements enable row level security;
alter table public.promotions enable row level security;
alter table public.profils enable row level security;
alter table public.adresses enable row level security;
alter table public.favoris enable row level security;
alter table public.livreurs enable row level security;
alter table public.commandes enable row level security;
alter table public.commande_lignes enable row level security;
alter table public.commande_historique enable row level security;
alter table public.paiements enable row level security;
alter table public.avis enable row level security;

-- Carte et infos publiques : lecture pour tous, écriture admin / gérant.
create policy "lecture publique" on public.restaurant for select to anon, authenticated using (true);
create policy "gestion" on public.restaurant for update to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.horaires for select to anon, authenticated using (true);
create policy "gestion" on public.horaires for all to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.zones_livraison for select to anon, authenticated
  using (active or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
create policy "gestion" on public.zones_livraison for all to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.categories for select to anon, authenticated
  using (active or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
create policy "gestion" on public.categories for all to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.produits for select to anon, authenticated
  using (actif or public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[]));
create policy "gestion" on public.produits for all to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.produit_options for select to anon, authenticated using (true);
create policy "gestion" on public.produit_options for all to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.sauces for select to anon, authenticated using (true);
create policy "gestion" on public.sauces for all to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.supplements for select to anon, authenticated using (true);
create policy "gestion" on public.supplements for all to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.promotions for select to anon, authenticated
  using (active or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
create policy "gestion" on public.promotions for all to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

-- Profils : chacun le sien ; l'équipe de direction voit tout ; le rôle est protégé par trigger.
create policy "lecture" on public.profils for select to authenticated
  using (id = (select auth.uid()) or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
create policy "modification" on public.profils for update to authenticated
  using (id = (select auth.uid()) or public.a_role(array['admin']::public.role_utilisateur[]))
  with check (id = (select auth.uid()) or public.a_role(array['admin']::public.role_utilisateur[]));

create policy "propriétaire" on public.adresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "propriétaire" on public.favoris for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "lecture" on public.livreurs for select to authenticated
  using (id = (select auth.uid()) or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
create policy "statut" on public.livreurs for update to authenticated
  using (id = (select auth.uid()) or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (id = (select auth.uid()) or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
create policy "gestion" on public.livreurs for insert to authenticated
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

-- Commandes : création uniquement via passer_commande (serveur).
create policy "lecture" on public.commandes for select to authenticated
  using (
    user_id = (select auth.uid())
    or livreur_id = (select auth.uid())
    or public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[]));
create policy "équipe" on public.commandes for update to authenticated
  using (
    livreur_id = (select auth.uid())
    or public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[]))
  with check (
    livreur_id = (select auth.uid())
    or public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[]));

create policy "lecture" on public.commande_lignes for select to authenticated
  using (exists (select 1 from public.commandes c where c.id = commande_id));
create policy "lecture" on public.commande_historique for select to authenticated
  using (exists (select 1 from public.commandes c where c.id = commande_id));

create policy "lecture" on public.paiements for select to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

create policy "lecture publique" on public.avis for select to anon, authenticated
  using (publie or user_id = (select auth.uid()) or public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
create policy "avis client" on public.avis for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.commandes c
                where c.id = commande_id and c.user_id = (select auth.uid()) and c.statut = 'livree'));
create policy "modération" on public.avis for update to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

-- Temps réel : suivi de commande et vue cuisine.
alter publication supabase_realtime add table public.commandes, public.commande_historique;
