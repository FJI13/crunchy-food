-- Crunchy Food · Lot G · étape 6 : audit final (conseils Supabase sécurité + performance)
-- Aucun changement de droits : la matrice par rôle est identique avant/après (outils/audit-g6/rls-roles.sql).

-- 1) Fonction interne de Supabase (déclencheur d'événement) : inutile via /rest/v1/rpc.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- 2) Index des clés étrangères non couvertes.
create index if not exists adresses_zone_id_idx              on public.adresses (zone_id);
create index if not exists avis_user_id_idx                  on public.avis (user_id);
create index if not exists commande_historique_par_idx       on public.commande_historique (par);
create index if not exists commande_lignes_produit_id_idx    on public.commande_lignes (produit_id);
create index if not exists commandes_zone_id_idx             on public.commandes (zone_id);
create index if not exists favoris_produit_id_idx            on public.favoris (produit_id);
create index if not exists livraison_problemes_livreur_idx   on public.livraison_problemes (livreur_id);
create index if not exists messages_contact_user_id_idx      on public.messages_contact (user_id);
create index if not exists promotions_produit_id_idx         on public.promotions (produit_id);

-- 3) Catalogue : « gestion » (ALL) doublait « lecture publique » en SELECT.
--    Découpée en insertion / modification / suppression ; la lecture équipe passe déjà par « lecture publique ».
do $$
declare t text;
begin
  foreach t in array array['categories', 'horaires', 'produit_options', 'produits', 'promotions',
                           'sauces', 'supplements', 'zones_livraison'] loop
    execute format('drop policy if exists "gestion" on public.%I', t);
    execute format($p$create policy "gestion ajout" on public.%I for insert to authenticated
      with check ((select public.a_role(array['admin', 'gerant']::public.role_utilisateur[])))$p$, t);
    execute format($p$create policy "gestion modification" on public.%I for update to authenticated
      using ((select public.a_role(array['admin', 'gerant']::public.role_utilisateur[])))
      with check ((select public.a_role(array['admin', 'gerant']::public.role_utilisateur[])))$p$, t);
    execute format($p$create policy "gestion suppression" on public.%I for delete to authenticated
      using ((select public.a_role(array['admin', 'gerant']::public.role_utilisateur[])))$p$, t);
  end loop;
end $$;

-- 4) a_role() enveloppée dans (select …) : calculée une fois par requête, plus une fois par ligne.
alter policy "lecture publique" on public.avis
  using (((publie AND (texte IS NOT NULL)) OR (user_id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur]))));

alter policy "modération" on public.avis
  using ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])))
  with check ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])));

alter policy "lecture publique" on public.categories
  using ((active OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur]))));

alter policy "lecture" on public.commandes
  using (((user_id = ( SELECT auth.uid() AS uid)) OR (livreur_id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur, 'cuisine'::public.role_utilisateur]))));

alter policy "lecture" on public.livraison_problemes
  using (((livreur_id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur, 'cuisine'::public.role_utilisateur]))));

alter policy "traitement" on public.livraison_problemes
  using ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])))
  with check ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])));

alter policy "gestion" on public.livreurs
  with check ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])));

alter policy "lecture" on public.livreurs
  using (((id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur]))));

alter policy "statut" on public.livreurs
  using (((id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur]))))
  with check (((id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur]))));

alter policy "lecture équipe" on public.messages_contact
  using ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])));

alter policy "traitement équipe" on public.messages_contact
  using ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])))
  with check ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])));

alter policy "lecture" on public.paiements
  using ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])));

alter policy "lecture publique" on public.produits
  using ((actif OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur, 'cuisine'::public.role_utilisateur]))));

alter policy "lecture" on public.profils
  using (((id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur]))));

alter policy "modification" on public.profils
  using (((id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur]))))
  with check (((id = ( SELECT auth.uid() AS uid)) OR (select public.a_role(ARRAY['admin'::public.role_utilisateur]))));

alter policy "lecture publique" on public.promotions
  using ((active OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur]))));

alter policy "gestion" on public.restaurant
  using ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])))
  with check ((select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur])));

alter policy "lecture publique" on public.zones_livraison
  using ((active OR (select public.a_role(ARRAY['admin'::public.role_utilisateur, 'gerant'::public.role_utilisateur]))));
