-- Crunchy Food · Lot G · étape 5 : espace livreur

-- Motif « Client absent » de la maquette Livreur (en plus de injoignable, adresse introuvable, refus, autre).
alter type public.motif_probleme add value if not exists 'client_absent' before 'refus_client';

-- Alerte côté administration : un problème signalé arrive en temps réel (déjà publié en migration 5).
-- Rien d'autre : le livreur lit ses commandes par la RLS (livreur_id = auth.uid()) et agit par etape_livreur / signaler_probleme.
