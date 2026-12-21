# VendredApp

Organiser les soirées entre copains. PWA ouverte à tous : Vite, TypeScript, Supabase, GitHub Pages.

## Mise en place de Supabase

Exécuter `supabase/schema.sql` dans l'éditeur SQL. Le script recrée les tables et efface leur contenu.

Il n'y a ni compte ni mot de passe : toute personne qui a l'adresse de l'app peut tout lire et tout modifier.

## Lancer

```bash
npm install
npm run dev
```

## Publier

Chaque push sur `main` déploie sur GitHub Pages (Settings, Pages, Source « GitHub Actions »).
