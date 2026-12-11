-- Crunchy Food · Lot G · étape 1 : socle de l'équipe (admin, gérant, cuisine, livreur)

-- ---------------------------------------------------------------------------
-- Commandes : plus de modification directe par l'équipe.
-- Avant : la politique « équipe » laissait un livreur ou la cuisine changer
-- n'importe quelle colonne (montants, client…). Désormais tout passe par des
-- fonctions qui vérifient le rôle et la transition de statut.
-- ---------------------------------------------------------------------------

drop policy "équipe" on public.commandes;

alter table public.commandes
  add column recuperee_at timestamptz,
  add column en_route_at timestamptz,
  add column especes_recues int check (especes_recues is null or especes_recues >= 0);


/*
  Fait avancer une commande d'une étape (ou la refuse / l'annule avec un motif).
  - cuisine, gérant, admin : nouvelle → acceptee → preparation → prete,
    prete → livraison (livraison, livreur attribué), prete → livree (retrait),
    livraison → livree ; refus (annulee) d'une commande nouvelle avec motif.
  - gérant, admin : annulation avec motif à toute étape avant « livrée ».
  Une commande n'est acceptée que si son paiement a réussi (ou en espèces).
*/
create function public.changer_statut_commande(
  p_commande uuid,
  p_statut public.statut_commande,
  p_motif text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.commandes;
  v_equipe boolean := public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[]);
  v_direction boolean := public.a_role(array['admin', 'gerant']::public.role_utilisateur[]);
  v_motif text := nullif(btrim(p_motif), '');
begin
  if not v_equipe then
    raise exception 'Action réservée à l''équipe du restaurant.' using errcode = '42501';
  end if;

  select * into c from public.commandes where id = p_commande for update;
  if not found then
    raise exception 'Commande introuvable.' using errcode = 'P0002';
  end if;
  if c.statut in ('livree', 'annulee') then
    raise exception 'Cette commande est déjà terminée.' using errcode = 'P0001';
  end if;

  if p_statut = 'annulee' then
    if v_motif is null or char_length(v_motif) < 3 then
      raise exception 'Indiquez le motif (3 caractères minimum).' using errcode = 'P0001';
    end if;
    if c.statut <> 'nouvelle' and not v_direction then
      raise exception 'Seul un gérant ou un administrateur peut annuler une commande déjà acceptée.' using errcode = '42501';
    end if;
    update public.commandes
      set statut = 'annulee', motif_annulation = left(v_motif, 300), updated_at = now()
      where id = c.id;
    return;
  end if;

  if not (
       (c.statut = 'nouvelle' and p_statut = 'acceptee')
    or (c.statut = 'acceptee' and p_statut = 'preparation')
    or (c.statut = 'preparation' and p_statut = 'prete')
    or (c.statut = 'prete' and p_statut = 'livraison' and c.mode = 'livraison')
    or (c.statut = 'prete' and p_statut = 'livree' and c.mode = 'retrait')
    or (c.statut = 'livraison' and p_statut = 'livree')
  ) then
    raise exception 'Étape impossible : la commande est « % ».', c.statut using errcode = 'P0001';
  end if;

  if p_statut = 'acceptee' and c.paiement_statut <> 'reussi' and c.paiement_moyen <> 'especes' then
    raise exception 'Paiement pas encore confirmé : la commande ne peut pas partir en cuisine.' using errcode = 'P0001';
  end if;
  if p_statut = 'livraison' and c.livreur_id is null then
    raise exception 'Attribuez un livreur avant de remettre la commande.' using errcode = 'P0001';
  end if;

  update public.commandes
    set statut = p_statut,
        recuperee_at = case when p_statut = 'livraison' then coalesce(recuperee_at, now()) else recuperee_at end,
        updated_at = now()
    where id = c.id;
end $$;

-- Attribue (ou retire, p_livreur = null) un livreur à une commande en livraison.
create function public.attribuer_livreur(p_commande uuid, p_livreur uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.commandes;
begin
  if not public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[]) then
    raise exception 'Action réservée à l''équipe du restaurant.' using errcode = '42501';
  end if;
  select * into c from public.commandes where id = p_commande for update;
  if not found then
    raise exception 'Commande introuvable.' using errcode = 'P0002';
  end if;
  if c.mode <> 'livraison' then
    raise exception 'Commande à retirer sur place : pas de livreur.' using errcode = 'P0001';
  end if;
  if c.statut in ('livraison', 'livree', 'annulee') then
    raise exception 'Le livreur ne peut plus être changé à cette étape.' using errcode = 'P0001';
  end if;
  if p_livreur is not null and not exists (
    select 1 from public.livreurs l join public.profils p on p.id = l.id
    where l.id = p_livreur and p.actif and p.role = 'livreur'
  ) then
    raise exception 'Livreur introuvable ou désactivé.' using errcode = 'P0001';
  end if;
  update public.commandes set livreur_id = p_livreur, updated_at = now() where id = c.id;
end $$;

-- ---------------------------------------------------------------------------
-- Livreur : étapes de sa course et signalement d'un problème.
-- ---------------------------------------------------------------------------

create type public.motif_probleme as enum ('injoignable', 'adresse_introuvable', 'refus_client', 'autre');

create table public.livraison_problemes (
  id bigint generated always as identity primary key,
  commande_id uuid not null references public.commandes (id) on delete cascade,
  livreur_id uuid references public.livreurs (id) on delete set null,
  motif public.motif_probleme not null,
  note text check (note is null or char_length(note) <= 500),
  traite boolean not null default false,
  created_at timestamptz not null default now()
);
create index livraison_problemes_commande_idx on public.livraison_problemes (commande_id);
alter table public.livraison_problemes enable row level security;
create policy "lecture" on public.livraison_problemes for select to authenticated
  using (livreur_id = (select auth.uid())
         or public.a_role(array['admin', 'gerant', 'cuisine']::public.role_utilisateur[]));
create policy "traitement" on public.livraison_problemes for update to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));

/*
  Étapes du livreur attribué : 'recuperee' (prete → livraison), 'en_route',
  'livree' (livraison → livree ; en espèces, p_especes = montant reçu ≥ total).
*/
create function public.etape_livreur(p_commande uuid, p_etape text, p_especes int default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.commandes;
begin
  if not public.a_role(array['livreur']::public.role_utilisateur[]) then
    raise exception 'Action réservée aux livreurs.' using errcode = '42501';
  end if;
  select * into c from public.commandes where id = p_commande for update;
  if not found or c.livreur_id is distinct from auth.uid() then
    raise exception 'Cette livraison ne vous est pas attribuée.' using errcode = '42501';
  end if;

  if p_etape = 'recuperee' then
    if c.statut <> 'prete' then
      raise exception 'La commande n''est pas encore prête.' using errcode = 'P0001';
    end if;
    update public.commandes set statut = 'livraison', recuperee_at = now(), updated_at = now() where id = c.id;
  elsif p_etape = 'en_route' then
    if c.statut <> 'livraison' then
      raise exception 'Récupérez d''abord la commande.' using errcode = 'P0001';
    end if;
    update public.commandes set en_route_at = coalesce(en_route_at, now()), updated_at = now() where id = c.id;
  elsif p_etape = 'livree' then
    if c.statut <> 'livraison' then
      raise exception 'Récupérez d''abord la commande.' using errcode = 'P0001';
    end if;
    if c.paiement_moyen = 'especes' and (p_especes is null or p_especes < c.total) then
      raise exception 'Montant reçu inférieur au total à encaisser.' using errcode = 'P0001';
    end if;
    update public.commandes
      set statut = 'livree',
          en_route_at = coalesce(en_route_at, now()),
          especes_recues = case when c.paiement_moyen = 'especes' then p_especes end,
          paiement_statut = case when c.paiement_moyen = 'especes' then 'reussi' else paiement_statut end,
          updated_at = now()
      where id = c.id;
  else
    raise exception 'Étape inconnue.' using errcode = 'P0001';
  end if;
end $$;

create function public.signaler_probleme(p_commande uuid, p_motif public.motif_probleme, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.a_role(array['livreur']::public.role_utilisateur[]) then
    raise exception 'Action réservée aux livreurs.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.commandes c
                 where c.id = p_commande and c.livreur_id = auth.uid() and c.statut in ('prete', 'livraison')) then
    raise exception 'Cette livraison ne vous est pas attribuée ou est terminée.' using errcode = '42501';
  end if;
  insert into public.livraison_problemes (commande_id, livreur_id, motif, note)
  values (p_commande, auth.uid(), p_motif, left(nullif(btrim(p_note), ''), 500));
end $$;

-- ---------------------------------------------------------------------------
-- Accès des livreurs par PIN : compteur d'essais et blocage.
-- Lu et écrit uniquement par le serveur (clé secrète) : aucune politique.
-- ---------------------------------------------------------------------------

create table public.acces_livreurs (
  id uuid primary key references public.livreurs (id) on delete cascade,
  essais_restants smallint not null default 3 check (essais_restants between 0 and 3),
  pin_defini_at timestamptz,
  derniere_connexion timestamptz
);
alter table public.acces_livreurs enable row level security;

-- ---------------------------------------------------------------------------
-- Droits
-- ---------------------------------------------------------------------------

revoke execute on function public.changer_statut_commande(uuid, public.statut_commande, text) from public, anon;
revoke execute on function public.attribuer_livreur(uuid, uuid) from public, anon;
revoke execute on function public.etape_livreur(uuid, text, int) from public, anon;
revoke execute on function public.signaler_probleme(uuid, public.motif_probleme, text) from public, anon;
grant execute on function public.changer_statut_commande(uuid, public.statut_commande, text) to authenticated;
grant execute on function public.attribuer_livreur(uuid, uuid) to authenticated;
grant execute on function public.etape_livreur(uuid, text, int) to authenticated;
grant execute on function public.signaler_probleme(uuid, public.motif_probleme, text) to authenticated;

alter publication supabase_realtime add table public.livraison_problemes;
