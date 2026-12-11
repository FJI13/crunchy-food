-- Crunchy Food · Lot D · comptes clients (e-mail + mot de passe, sans code de confirmation)

-- Profil : prénom séparé (maquette Compte), accord pour les promos par SMS.
alter table public.profils add column prenom text check (prenom is null or char_length(prenom) between 1 and 60);
alter table public.profils add column promos_sms boolean not null default false;
alter table public.profils add constraint profils_nom_check check (nom is null or char_length(nom) between 1 and 80);

-- Téléphone toujours au format +225XXXXXXXXXX et unique : il sert d'identifiant de connexion.
alter table public.profils add constraint profils_telephone_format check (telephone is null or telephone ~ '^\+225[0-9]{10}$');
create unique index profils_telephone_unique on public.profils (telephone) where telephone is not null;

-- Profil créé à l'inscription avec les informations passées par le serveur (métadonnées du compte).
create or replace function public.creer_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profils (id, email, telephone, prenom, nom, promos_sms)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'telephone', ''),
    nullif(new.raw_user_meta_data ->> 'prenom', ''),
    nullif(new.raw_user_meta_data ->> 'nom', ''),
    coalesce((new.raw_user_meta_data ->> 'promos_sms')::boolean, false)
  );
  return new;
end $$;
revoke execute on function public.creer_profil() from public, anon, authenticated;

-- E-mail du profil tenu à jour quand l'adresse du compte change.
create function public.synchro_email_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profils set email = new.email where id = new.id;
  return new;
end $$;
revoke execute on function public.synchro_email_profil() from public, anon, authenticated;
create trigger auth_synchro_email after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function public.synchro_email_profil();

-- Le client ne modifie ni son e-mail ni son téléphone directement (unicité et identifiants gérés par le serveur).
create or replace function public.proteger_profil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not public.a_role(array['admin']::public.role_utilisateur[]) then
    if new.role is distinct from old.role or new.actif is distinct from old.actif then
      raise exception 'Seul un administrateur peut modifier le rôle ou l''état d''un compte.' using errcode = '42501';
    end if;
    if new.email is distinct from old.email or new.telephone is distinct from old.telephone then
      raise exception 'L''e-mail et le téléphone se modifient depuis l''espace compte.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- Adresses : une seule par défaut, champs bornés.
create unique index adresses_une_par_defaut on public.adresses (user_id) where par_defaut;
alter table public.adresses add constraint adresses_libelle_check check (char_length(libelle) between 1 and 40);
alter table public.adresses add constraint adresses_quartier_check check (char_length(quartier) between 1 and 120);
alter table public.adresses add constraint adresses_repere_check check (repere is null or char_length(repere) between 5 and 300);

-- Avis : écrits uniquement par le serveur (action vérifiée, publie = false jusqu'à relecture).
drop policy "avis client" on public.avis;
