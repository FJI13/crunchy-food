-- Crunchy Food · Lot C · messages du formulaire de contact

create table public.messages_contact (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(nom) between 2 and 80),
  telephone text not null check (char_length(telephone) between 10 and 20),
  message text not null check (char_length(message) between 10 and 2000),
  user_id uuid references auth.users (id) on delete set null,
  traite boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_contact_recents on public.messages_contact (created_at desc);
create index messages_contact_telephone on public.messages_contact (telephone, created_at desc);

-- Écriture par le serveur uniquement (action serveur, clé secrète) : aucune politique d'insertion.
alter table public.messages_contact enable row level security;

create policy "lecture équipe" on public.messages_contact for select to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
create policy "traitement équipe" on public.messages_contact for update to authenticated
  using (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]))
  with check (public.a_role(array['admin', 'gerant']::public.role_utilisateur[]));
