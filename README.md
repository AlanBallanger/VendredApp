# VendredApp

Organiser les soirées entre copains. PWA ouverte à tous : Vite, TypeScript, Supabase, GitHub Pages.

## Mise en place de Supabase

Exécuter `supabase/schema.sql` dans l'éditeur SQL. Le script recrée les tables et efface leur contenu.

Il n'y a ni compte ni mot de passe : toute personne qui a l'adresse de l'app peut tout lire et tout modifier.

## Notifications des nouvelles soirées

1. Exécuter `supabase/notifications.sql` dans l'éditeur SQL (n'efface rien).
2. Edge Functions, déployer une fonction nommée `notify-party` avec le contenu de `supabase/functions/notify-party/index.ts`, « Verify JWT » désactivé.

Dans l'app, chacun active les notifications dans les paramètres (roue crantée du profil).

## Lancer

```bash
npm install
npm run dev
```

## Publier

Chaque push sur `main` déploie sur GitHub Pages (Settings, Pages, Source « GitHub Actions »).

## Débats

Lancer une fois `supabase/debates.sql` dans Supabase (SQL Editor). Le script n'efface rien.

## Photos

Lancer une fois `supabase/photos.sql` dans Supabase (SQL Editor). Les photos sont réduites sur le téléphone avant l'envoi.
Pour les notifications de photos : relancer `supabase/notifications.sql` et redéployer la fonction `notify-party`.
