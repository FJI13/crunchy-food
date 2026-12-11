-- Crunchy Food · Pentest : correctif ÉLEVÉ-1 (race / TOCTOU sur le bruteforce du PIN livreur).
-- Le décompte des essais était lu puis réécrit côté application (upsert = last-write-wins) :
-- N tentatives concurrentes ne retiraient qu'UN essai, ce qui permettait de tester les 10 000 PIN.
-- On rend le check + décrément atomiques en base.

create or replace function public.consommer_essai_livreur(p_id uuid)
returns smallint
language plpgsql
security definer
set search_path to ''
as $$
declare reste smallint;
begin
  -- Décrémente uniquement si un essai reste ; renvoie le nombre restant, ou -1 si déjà bloqué / inconnu.
  update public.acces_livreurs
     set essais_restants = essais_restants - 1
   where id = p_id and essais_restants > 0
  returning essais_restants into reste;
  return coalesce(reste, -1);
end $$;

-- Réinitialise le compteur (connexion réussie, ou nouveau PIN défini par le gérant).
create or replace function public.reinitialiser_essais_livreur(p_id uuid)
returns void
language sql
security definer
set search_path to ''
as $$
  update public.acces_livreurs
     set essais_restants = 3, derniere_connexion = now()
   where id = p_id;
$$;

-- Appelées seulement par le serveur avec la clé secrète (service_role) : pas d'accès public.
revoke execute on function public.consommer_essai_livreur(uuid) from public, anon, authenticated;
revoke execute on function public.reinitialiser_essais_livreur(uuid) from public, anon, authenticated;
grant execute on function public.consommer_essai_livreur(uuid) to service_role;
grant execute on function public.reinitialiser_essais_livreur(uuid) to service_role;
