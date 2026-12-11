-- Généré par scripts/generer-seed.mjs. Données SIMULÉES, à remplacer avant la mise en ligne.
begin;

insert into public.restaurant (id, nom, accroche, adresse, telephone, whatsapp, email, reseaux, temps_preparation_minutes, minimum_livraison, livraison_offerte_des) values
  (1, 'Crunchy Food', 'Le croustillant qui fait du bruit à Abidjan.', 'Boulevard Latrille, Cocody Deux-Plateaux, Abidjan, Côte d''Ivoire', '+225 07 00 00 00 00', '+225 05 00 00 00 00', 'bonjour@crunchyfood.ci', '{"instagram":"@crunchyfood.ci","facebook":"Crunchy Food Abidjan","tiktok":"@crunchyfood.ci"}'::jsonb, 15, 3000, 15000)
on conflict (id) do update set nom = excluded.nom, accroche = excluded.accroche, adresse = excluded.adresse, telephone = excluded.telephone, whatsapp = excluded.whatsapp, email = excluded.email, reseaux = excluded.reseaux, temps_preparation_minutes = excluded.temps_preparation_minutes, minimum_livraison = excluded.minimum_livraison, livraison_offerte_des = excluded.livraison_offerte_des;

insert into public.horaires (jour, ouverture, fermeture) values
  (0, '12:00', '23:00'),
  (1, '10:30', '23:00'),
  (2, '10:30', '23:00'),
  (3, '10:30', '23:00'),
  (4, '10:30', '23:00'),
  (5, '10:30', '01:00'),
  (6, '10:30', '01:00')
on conflict (jour) do update set ouverture = excluded.ouverture, fermeture = excluded.fermeture;

insert into public.zones_livraison (id, nom, frais, delai_min, delai_max, ordre) values
  ('cocody-deux-plateaux', 'Cocody Deux-Plateaux', 500, 20, 30, 0),
  ('cocody-riviera-angre', 'Cocody Riviera / Angré', 1000, 25, 35, 1),
  ('plateau', 'Plateau', 1500, 30, 40, 2),
  ('adjame', 'Adjamé', 1500, 30, 45, 3),
  ('marcory-zone-4', 'Marcory / Zone 4', 2000, 35, 50, 4),
  ('treichville', 'Treichville', 2000, 35, 50, 5),
  ('bingerville', 'Bingerville', 2500, 40, 55, 6),
  ('yopougon', 'Yopougon', 2500, 45, 60, 7),
  ('abobo', 'Abobo', 2500, 45, 60, 8)
on conflict (id) do update set nom = excluded.nom, frais = excluded.frais, delai_min = excluded.delai_min, delai_max = excluded.delai_max, ordre = excluded.ordre;

insert into public.categories (id, nom, accroche, photo, ordre, accepte_sauces, accepte_supplements) values
  ('burgers', 'Burgers', 'Pain brioché, steak smashé, sauce maison.', 'burger-double-smash.jpg', 0, true, true),
  ('poulet', 'Poulet croustillant', 'Mariné 12 heures, pané deux fois.', 'poulet-panier-damier.jpg', 1, true, false),
  ('tacos', 'Tacos', 'Galette grillée, frites dedans, sauce fromagère.', 'tacos-francais-frites.jpg', 2, true, true),
  ('pizzas', 'Pizzas', 'Pâte reposée 48 heures, cuite au four.', 'pizza-fromage-file.jpg', 3, false, false),
  ('menus', 'Menus', 'Plat, accompagnement, boisson. Prix serré.', 'menu-sac-papier.jpg', 4, false, false),
  ('accompagnements', 'Frites et à-côtés', 'Coupées sur place, frites deux fois.', 'frites-panier-sombre.jpg', 5, true, false),
  ('boissons', 'Boissons', 'Jus locaux pressés et milkshakes épais.', 'boisson-fond-jaune.jpg', 6, false, false),
  ('desserts', 'Desserts', 'Pour finir sur une note sucrée.', 'dessert-caramel-verse.jpg', 7, false, false)
on conflict (id) do update set nom = excluded.nom, accroche = excluded.accroche, photo = excluded.photo, ordre = excluded.ordre, accepte_sauces = excluded.accepte_sauces, accepte_supplements = excluded.accepte_supplements;

insert into public.sauces (id, nom, prix, piquant, ordre) values
  ('maison', 'Sauce Crunchy maison', 0, 0, 0),
  ('piment', 'Piment frais maison', 0, 3, 1),
  ('fromagere', 'Sauce fromagère', 300, 0, 2),
  ('bbq', 'Barbecue fumée', 300, 0, 3),
  ('algerienne', 'Algérienne', 300, 1, 4),
  ('mayo-ail', 'Mayonnaise à l''ail', 300, 0, 5),
  ('ketchup', 'Ketchup', 0, 0, 6)
on conflict (id) do update set nom = excluded.nom, prix = excluded.prix, piquant = excluded.piquant, ordre = excluded.ordre;

insert into public.supplements (id, nom, prix, ordre) values
  ('cheddar', 'Tranche de cheddar', 500, 0),
  ('steak', 'Steak supplémentaire', 1500, 1),
  ('bacon-boeuf', 'Bacon de bœuf', 1000, 2),
  ('oeuf', 'Œuf au plat', 500, 3),
  ('alloco', 'Alloco (banane plantain frite)', 700, 4),
  ('jalapenos', 'Jalapeños', 400, 5),
  ('oignons-frits', 'Oignons frits', 400, 6)
on conflict (id) do update set nom = excluded.nom, prix = excluded.prix, ordre = excluded.ordre;

insert into public.produits (id, categorie_id, nom, description, prix, prix_barre, ingredients, allergenes, piquant, kcal, photo, sticker, signature, disponible, ordre) values
  ('crunchy-chef', 'burgers', 'Le Crunchy Chef', 'Double steak smashé, double cheddar, oignons caramélisés, cornichons, sauce Crunchy maison, pain brioché.', 4500, null, array['pain brioché', '2 steaks de bœuf 90 g', 'cheddar', 'oignons caramélisés', 'cornichons', 'sauce maison']::text[], array['gluten', 'lait', 'œuf', 'moutarde']::text[], 0, 890, 'burger-double-smash.jpg', 'Best-seller', true, true, 0),
  ('classic-crunch', 'burgers', 'Classic Crunch', 'Steak smashé, cheddar, salade, tomate, oignon rouge, sauce maison.', 3000, null, array['pain brioché', 'steak 120 g', 'cheddar', 'salade', 'tomate', 'oignon rouge']::text[], array['gluten', 'lait', 'œuf']::text[], 0, 640, 'burger-classique-bois.jpg', null, false, true, 1),
  ('boss-burger', 'burgers', 'Le Boss', 'Triple steak, triple cheddar, bacon de bœuf, œuf au plat, sauce BBQ fumée. Pour les grandes faims.', 6000, null, array['pain brioché', '3 steaks 90 g', 'cheddar', 'bacon de bœuf', 'œuf', 'sauce BBQ']::text[], array['gluten', 'lait', 'œuf']::text[], 0, 1320, 'burger-frites-sombre.jpg', null, false, true, 2),
  ('piment-burger', 'burgers', 'Burger Feu de Brousse', 'Steak smashé, cheddar, jalapeños, oignons frits, piment frais maison. Ça pique, on vous aura prévenu.', 4000, null, array['pain brioché', 'steak 120 g', 'cheddar', 'jalapeños', 'oignons frits', 'piment maison']::text[], array['gluten', 'lait']::text[], 3, 720, 'burger-deconstruit-papier.jpg', 'Piquant', false, true, 3),
  ('alloco-burger', 'burgers', 'Burger Alloco', 'Steak smashé, tranches d''alloco caramélisées, cheddar, sauce piment doux.', 4000, null, array['pain brioché', 'steak 120 g', 'alloco', 'cheddar', 'sauce piment doux']::text[], array['gluten', 'lait']::text[], 1, 780, 'burger-explosion.jpg', null, false, false, 4),
  ('crousti-chicken-burger', 'burgers', 'Crousti Chicken Burger', 'Filet de poulet pané croustillant, salade, mayonnaise à l''ail, cornichons.', 3500, null, array['pain brioché', 'filet de poulet pané', 'salade', 'mayonnaise à l''ail', 'cornichons']::text[], array['gluten', 'œuf']::text[], 0, 610, 'poulet-burger-sombre.jpg', null, false, true, 5),
  ('spicy-chicken-burger', 'burgers', 'Spicy Chicken Burger', 'Filet de poulet pané épicé, chou croquant, sauce algérienne.', 3800, null, array['pain brioché', 'filet de poulet épicé', 'chou', 'sauce algérienne']::text[], array['gluten', 'œuf']::text[], 2, 650, 'poulet-burger-bokeh.jpg', null, false, true, 6),
  ('le-garba', 'burgers', 'Le Garba', 'Thon frit, attiéké croustillant, piment frais, oignon. Le garba d''Abidjan glissé dans un pain brioché.', 4000, null, array['pain brioché', 'thon frit', 'attiéké croustillant', 'piment frais', 'oignon']::text[], array['gluten', 'poisson', 'œuf']::text[], 2, 690, 'burger-classique-bois.jpg', 'Nouveau', false, true, 7),
  ('pilons-4', 'poulet', 'Pilons croustillants x4', 'Quatre pilons marinés 12 heures, panure maison double couche.', 3000, null, array[]::text[], array['gluten', 'lait']::text[], 1, null, 'poulet-pilon-vol.jpg', null, false, true, 0),
  ('tenders-6', 'poulet', 'Tenders x6', 'Six aiguillettes de poulet panées, une sauce au choix.', 3500, null, array[]::text[], array['gluten', 'œuf']::text[], 0, null, 'poulet-pince-plateau.jpg', null, false, true, 1),
  ('wings-8', 'poulet', 'Wings piment x8', 'Huit ailes laquées au piment maison et miel.', 4000, null, array[]::text[], array['gluten']::text[], 3, null, 'poulet-sauce-versee.jpg', 'Piquant', false, true, 2),
  ('bucket-8', 'poulet', 'Bucket Crousti 8 pièces', 'Huit morceaux mélangés, grande frite, deux sauces. Pour partager à trois ou quatre.', 8500, 10000, array[]::text[], array['gluten', 'lait']::text[], 1, null, 'poulet-panier-damier.jpg', '-1 500 FCFA', true, true, 3),
  ('poulet-braise-attieke', 'poulet', 'Crousti Attiéké', 'Poulet croustillant, attiéké, tomate, oignon, piment frais. Le classique d''ici en version Crunchy.', 4000, null, array[]::text[], array['gluten']::text[], 2, null, 'poulet-feuille-banane.jpg', 'Du pays', false, true, 4),
  ('tacos-m-poulet', 'tacos', 'Tacos M Poulet', 'Une viande au choix, frites, sauce fromagère, galette grillée.', 3000, null, array[]::text[], array['gluten', 'lait']::text[], 0, null, 'tacos-francais-frites.jpg', null, false, true, 0),
  ('tacos-xl-poulet', 'tacos', 'Tacos XL Poulet', 'Trois viandes, double frites, double sauce fromagère, gratiné au cheddar.', 5500, null, array[]::text[], array['gluten', 'lait']::text[], 0, null, 'tacos-francais-frites.jpg', null, true, true, 1),
  ('tacos-mixte', 'tacos', 'Tacos Mixte', 'Poulet croustillant, viande hachée, cheddar, frites, sauce algérienne.', 4500, null, array[]::text[], array['gluten', 'lait']::text[], 1, null, 'tacos-sauce-versee.jpg', null, false, true, 2),
  ('street-tacos', 'tacos', 'Street Tacos x3', 'Trois tortillas de maïs, bœuf effiloché, oignon, coriandre, citron vert.', 3500, null, array[]::text[], array[]::text[], 1, null, 'tacos-citron-vert.jpg', null, false, true, 3),
  ('pizza-margherita', 'pizzas', 'Margherita', 'Sauce tomate, mozzarella, basilic frais, huile d''olive.', 5000, null, array[]::text[], array['gluten', 'lait']::text[], 0, null, 'pizza-four-bois.jpg', null, false, true, 0),
  ('pizza-pepperoni', 'pizzas', 'Pepperoni de bœuf', 'Sauce tomate, mozzarella, pepperoni de bœuf, origan.', 6500, null, array[]::text[], array['gluten', 'lait']::text[], 1, null, 'pizza-pepperoni-boite.jpg', null, false, true, 1),
  ('pizza-chicken-bbq', 'pizzas', 'Chicken BBQ', 'Sauce BBQ fumée, mozzarella, poulet croustillant, oignons rouges, poivrons.', 7000, null, array[]::text[], array['gluten', 'lait']::text[], 0, null, 'pizza-fromage-file.jpg', null, false, true, 2),
  ('pizza-garba', 'pizzas', 'Pizza Garba Fusion', 'Base crème, thon frit, attiéké croustillant, piment frais, oignon. La rencontre d''Abidjan et de Naples.', 6500, null, array[]::text[], array['gluten', 'lait', 'poisson']::text[], 2, null, 'pizza-fond-orange.jpg', 'Du pays', true, true, 3),
  ('pizza-choukouya', 'pizzas', 'Pizza Choukouya', 'Bœuf choukouya grillé au feu de bois, oignons, piment, mozzarella.', 6500, null, array[]::text[], array['gluten', 'lait']::text[], 2, null, 'pizza-four-bois.jpg', 'Du pays', false, true, 4),
  ('menu-solo', 'menus', 'Menu Solo Crunch', 'Classic Crunch ou Crousti Chicken Burger, frites moyennes, boisson 33 cl.', 4500, null, array[]::text[], array[]::text[], 0, null, 'menu-burger-frites.jpg', null, false, true, 0),
  ('menu-duo', 'menus', 'Menu Duo Crunch', 'Deux burgers au choix, deux frites, deux boissons, une sauce offerte.', 9500, null, array[]::text[], array[]::text[], 0, null, 'menu-sac-papier.jpg', null, false, true, 1),
  ('menu-famille', 'menus', 'Menu Famille', 'Bucket 8 pièces, une grande pizza, deux grandes frites, une bouteille 1,5 L.', 18000, null, array[]::text[], array[]::text[], 0, null, 'gens-amis-table.jpg', null, false, true, 2),
  ('menu-etudiant', 'menus', 'Menu Étudiant', 'Tacos M ou Classic Crunch, petite frite, boisson. En semaine de 14 h à 17 h.', 3000, null, array[]::text[], array[]::text[], 0, null, 'frites-journal.jpg', null, false, true, 3),
  ('frites', 'accompagnements', 'Frites maison', 'Pommes de terre coupées sur place, cuites deux fois.', 1000, null, array[]::text[], array[]::text[], 0, null, 'frites-panier-sombre.jpg', null, false, true, 0),
  ('frites-cheddar', 'accompagnements', 'Frites cheddar bacon', 'Frites maison, sauce cheddar fondue, bacon de bœuf, ciboulette.', 2000, null, array[]::text[], array[]::text[], 0, null, 'frites-damier.jpg', null, false, true, 1),
  ('alloco', 'accompagnements', 'Alloco', 'Banane plantain mûre frite, piment à part.', 1000, null, array[]::text[], array[]::text[], 0, null, null, null, false, true, 2),
  ('onion-rings', 'accompagnements', 'Onion rings x8', 'Rondelles d''oignon panées, sauce BBQ.', 1500, null, array[]::text[], array[]::text[], 0, null, null, null, false, true, 3),
  ('bissap', 'boissons', 'Bissap maison', 'Fleur d''hibiscus, menthe, gingembre. Pressé chaque matin.', 700, null, array[]::text[], array[]::text[], 0, null, 'boisson-glacee.jpg', null, false, true, 0),
  ('gnamankoudji', 'boissons', 'Gnamakoudji', 'Gingembre frais, citron vert, ananas. Ça pique.', 700, null, array[]::text[], array[]::text[], 0, null, 'boisson-fond-jaune.jpg', null, false, true, 1),
  ('bouye', 'boissons', 'Bouye', 'Jus de baobab onctueux, légèrement sucré.', 1500, null, array[]::text[], array[]::text[], 0, null, null, null, false, false, 2),
  ('soda', 'boissons', 'Soda 33 cl', 'Cola, orange, citron ou tonic.', 700, null, array[]::text[], array[]::text[], 0, null, null, null, false, true, 3),
  ('eau', 'boissons', 'Eau minérale 50 cl', null, 500, null, array[]::text[], array[]::text[], 0, null, null, null, false, true, 4),
  ('milkshake-choco', 'boissons', 'Milkshake Chocolat Brownie', 'Glace vanille, chocolat noir, morceaux de brownie, chantilly.', 2500, null, array[]::text[], array[]::text[], 0, null, 'milkshake-chocolat.jpg', null, false, true, 5),
  ('milkshake-fraise', 'boissons', 'Milkshake Fraise', 'Glace vanille, fraises, chantilly.', 2500, null, array[]::text[], array[]::text[], 0, null, 'milkshake-fraise.jpg', null, false, true, 6),
  ('milkshake-caramel', 'boissons', 'Milkshake Caramel Beurre Salé', 'Glace vanille, caramel beurre salé maison, éclats de biscuit.', 2800, null, array[]::text[], array[]::text[], 0, null, 'dessert-sundae-caramel.jpg', 'Best-seller', true, true, 7),
  ('brownie', 'desserts', 'Brownie et glace vanille', 'Brownie chocolat noir tiède, boule vanille, sauce chocolat.', 2500, null, array[]::text[], array[]::text[], 0, null, 'dessert-brownie-glace.jpg', null, false, true, 0),
  ('sundae-caramel', 'desserts', 'Sundae Caramel', 'Glace vanille, caramel coulant, gaufrette.', 2000, null, array[]::text[], array[]::text[], 0, null, 'dessert-caramel-verse.jpg', null, false, true, 1),
  ('sundae-choco', 'desserts', 'Sundae Chocolat', 'Glace chocolat, sauce chocolat, éclats de cacao.', 2000, null, array[]::text[], array[]::text[], 0, null, 'dessert-sundae-chocolat.jpg', null, false, true, 2),
  ('beignets', 'desserts', 'Beignets sucrés x5', 'Beignets de farine tièdes, sucre glace, sauce caramel.', 1500, null, array[]::text[], array[]::text[], 0, null, null, null, false, true, 3)
on conflict (id) do update set categorie_id = excluded.categorie_id, nom = excluded.nom, description = excluded.description, prix = excluded.prix, prix_barre = excluded.prix_barre, ingredients = excluded.ingredients, allergenes = excluded.allergenes, piquant = excluded.piquant, kcal = excluded.kcal, photo = excluded.photo, sticker = excluded.sticker, signature = excluded.signature, disponible = excluded.disponible, ordre = excluded.ordre;

insert into public.produit_options (produit_id, groupe, position, nom, prix_sup) values
  ('tacos-m-poulet', 'taille', 0, 'M (1 viande)', 0),
  ('tacos-m-poulet', 'taille', 1, 'L (2 viandes)', 1500),
  ('tacos-m-poulet', 'taille', 2, 'XL (3 viandes)', 2500),
  ('tacos-m-poulet', 'viande', 0, 'Poulet croustillant', 0),
  ('tacos-m-poulet', 'viande', 1, 'Viande hachée', 0),
  ('tacos-m-poulet', 'viande', 2, 'Cordon bleu', 0),
  ('tacos-m-poulet', 'viande', 3, 'Merguez', 0),
  ('pizza-margherita', 'taille', 0, 'Moyenne (29 cm)', 0),
  ('pizza-margherita', 'taille', 1, 'Grande (36 cm)', 2500),
  ('frites', 'taille', 0, 'Moyenne', 0),
  ('frites', 'taille', 1, 'Grande', 500)
on conflict (produit_id, groupe, position) do update set nom = excluded.nom, prix_sup = excluded.prix_sup;

delete from public.promotions where code is null;

insert into public.promotions (code, titre, condition, type, valeur, minimum, produit_id, debut, fin, jours, une_fois_par_compte) values
  ('CRUNCH10', '-10 % sur la première commande', 'Dès 5 000 FCFA, une fois par compte', 'pourcentage'::public.type_promo, 10, 5000, null, '2026-09-01', null, array[0, 1, 2, 3, 4, 5, 6]::smallint[], true),
  ('MARDIPOULET', 'Le mardi, le Bucket 8 pièces à 7 000 FCFA', 'Chaque mardi, livraison ou retrait', 'prix_fixe'::public.type_promo, 7000, 0, 'bucket-8', '2026-09-01', null, array[2]::smallint[], false),
  ('LIVRAISONOFFERTE', 'Livraison offerte dès 15 000 FCFA', 'Toutes zones', 'livraison'::public.type_promo, 0, 15000, null, '2026-10-01', '2026-12-31', array[0, 1, 2, 3, 4, 5, 6]::smallint[], false)
on conflict (code) do update set titre = excluded.titre, condition = excluded.condition, type = excluded.type, valeur = excluded.valeur, minimum = excluded.minimum, produit_id = excluded.produit_id, debut = excluded.debut, fin = excluded.fin, jours = excluded.jours, une_fois_par_compte = excluded.une_fois_par_compte;

insert into public.promotions (titre, condition, type, valeur, jours) values ('Menu Étudiant à 3 000 FCFA', 'Du lundi au vendredi, 14 h à 17 h, sur présentation de la carte', 'menu'::public.type_promo, 3000, array[1, 2, 3, 4, 5]::smallint[]);

delete from public.avis where user_id is null and commande_id is null;

insert into public.avis (auteur_nom, quartier, plat, note, texte, created_at) values
  ('Aïcha Koné', 'Riviera 3', 'Le Crunchy Chef', 5, 'Livré en 28 minutes, encore chaud. Le pain brioché tient bien malgré la sauce. Je recommande sans hésiter.', '2026-09-28T12:00:00Z'::timestamptz),
  ('Yao Kouassi Jean-Marc', 'Plateau', 'Bucket Crousti 8 pièces', 5, 'On a commandé pour le bureau, huit personnes. Le poulet reste croustillant même après le trajet. Le piment maison est sérieux.', '2026-10-02T12:00:00Z'::timestamptz),
  ('Mariam Traoré', 'Angré', 'Tacos XL Poulet', 4, 'Énorme tacos, la sauce fromagère est top. Une étoile en moins parce que j''aurais aimé plus de frites dedans.', '2026-10-05T12:00:00Z'::timestamptz),
  ('Serge N''Guessan', 'Marcory', 'Pizza Garba Fusion', 5, 'J''étais sceptique sur la pizza attiéké thon. Résultat : je la recommande chaque vendredi.', '2026-10-09T12:00:00Z'::timestamptz),
  ('Fatou Bamba', 'Deux-Plateaux', 'Milkshake Caramel Beurre Salé', 5, 'Le paiement Wave est passé direct et j''ai suivi le livreur jusqu''à ma porte. Le milkshake est épais comme il faut.', '2026-10-12T12:00:00Z'::timestamptz),
  ('Kevin Ouattara', 'Yopougon', 'Menu Duo Crunch', 4, 'Un peu plus long à Yopougon (55 min) mais l''assistant m''avait prévenu. Bon rapport quantité prix pour deux.', '2026-10-15T12:00:00Z'::timestamptz);

commit;
