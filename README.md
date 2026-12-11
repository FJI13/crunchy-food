# Crunchy Food

**Plateforme de commande en ligne pour un fast-food à Abidjan.**
Burgers, poulet croustillant, tacos, pizzas : le client parcourt le menu, compose son panier et commande en ligne. Un assistant IA l'aide à composer une commande selon son budget.

- Site en ligne : https://crunchy-food.vercel.app

## Fonctionnalités

- Menu, fiche produit, panier et commande avec suivi
- Assistant IA qui propose une commande selon le budget et le nombre de personnes
- Espace client, espace administrateur et espace livreur
- Sécurité : règles d'accès Supabase (RLS), en-têtes de sécurité, audit réalisé
- Animations (GSAP, Lenis), site adapté au mobile

## Technologies

Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, Realtime, RLS) · Zustand · Zod · GSAP · Vercel
## Lancer le projet en local

```bash
npm install
cp .env.example .env.local   # puis renseigner les clés Supabase et IA
npm run dev
```

Les clés (Supabase, IA) ne sont jamais dans le dépôt : elles sont définies dans `.env.local` en local et dans les variables d'environnement Vercel en production.

## Auteur

**Fred Jean Isaac TOSSOU** · Étudiant en Licence 3 Génie Informatique, Institut Universitaire d'Abidjan