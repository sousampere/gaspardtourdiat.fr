# gaspardtourdiat.fr

Portfolio personnel de Gaspard T., étudiant à 42 Paris.
Front React (Vite) + API Node/Express + MariaDB, avec un back-office et une
intégration GitHub.

## Structure

```
frontend/            React (Vite) — site public + back-office /admin
backend/             API Express + MariaDB
design/templates/    11 maquettes HTML autonomes (choix du style)
docker-compose.yml   MariaDB
Makefile             raccourcis (sauvegarde/restauration de la base)
```

## Démarrage

```bash
cp .env.example .env          # puis éditer si besoin (JWT_SECRET, admin…)
cp .env.example backend/.env

docker compose up -d db       # MariaDB sur :3306

cd backend && npm install && npm run seed && npm start   # API sur :4000
cd frontend && npm install && npm run dev                # site sur :5173
```

Le front proxifie `/api` vers le backend en dev (voir `frontend/vite.config.js`).

## Pages

| URL | Contenu |
|-----|---------|
| `/` | Site public |
| `/admin` | Back-office (redirige vers `/admin/login`) |

Identifiants par défaut : `admin` / `admin` — définis au premier `npm run seed`
via `ADMIN_USERNAME` / `ADMIN_PASSWORD`. **À changer en production.**

## Back-office

Chaque section du site est éditable :

- **Sections** — titres de toutes les sections, avec aperçu live. Syntaxe :
  `|` pour passer à la ligne, `*texte*` pour la couleur d'accent. Sur le bloc
  Contact, le texte du bouton est aussi éditable (vide = l'email).
- **Profil** — nom, monogramme, rôle, école, email, réseaux sociaux et **photo de
  profil** (JPG/PNG/WebP/AVIF, max 3 Mo) affichée dans le cercle du hero ; sans
  photo, le monogramme est utilisé.
- **Statistiques** — les chiffres sous le hero
- **Services** — les cartes « Ce que je construis »
- **Parcours** — la timeline de formation (études). Chaque ligne accepte un
  **lien** : la ligne devient cliquable et la flèche s'affiche ; sans lien, pas
  de flèche.
- **Expériences** — la timeline des expériences professionnelles (stages, emplois),
  affichée juste sous le Parcours. Chaque ligne accepte un **lien** : la ligne
  devient cliquable et la flèche s'affiche ; sans lien, pas de flèche.
- **Projets** — tous les projets du site, avec un **éditeur Markdown + aperçu
  live** pour le README, un interrupteur visible/épinglé et une **date** (celle
  de création du dépôt pour GitHub, saisie à la main sinon — par défaut le jour
  courant). Les flèches ↑/↓ de la liste règlent l'**ordre d'apparition** sur le
  site. Un clic sur un projet du site ouvre son README dans un panneau latéral.
  Le site affiche **3 projets** (les épinglés d'abord), puis **5 de plus** par
  clic.
- **À propos** — texte, compétences, fiche technique
- **Pied de page** — textes de gauche/droite et liens libres. Jetons disponibles :
  `{year}`, `{name}`, `{city}`, `{email}`.
- **GitHub** — connexion du compte et gestion des dépôts

Tous les écrans écrivent en base via l'API authentifiée (JWT).

## GitHub

Dans `/admin/github` :

1. saisir le **nom d'utilisateur** GitHub (le token, optionnel, se met dans
   `GITHUB_TOKEN` du `.env` — il n'est jamais stocké en base) ;
2. cliquer **Synchroniser** — dépôts **et forks** sont importés dans tes projets,
   avec leur **README** récupéré depuis GitHub ;
3. chaque dépôt a un interrupteur **Visible** (masqué = absent du site).

Une fois importé, un dépôt est un projet comme les autres : tu peux modifier son
titre, sa description et son README dans l'onglet **Projets**. Ces modifications
sont conservées lors des synchronisations suivantes (le bouton **↻ README
GitHub** permet de revenir à la version d'origine).

> ⚠️ Rendre le HTML des READMEs (`rehype-raw`) est sûr pour tes propres dépôts.
> N'écris jamais un README avec du HTML/JS provenant d'une source non fiable.

## Modèle de données

`schema.sql` définit : `admin_users`, singletons `profile` / `about` / `footer`,
et les collections `socials`, `stats`, `services`, `experience`,
`work_experience`, `projects`, `skills`, `facts`, `footer_links`, `settings`,
`github_repos`. Le seed est idempotent.

## Sauvegarde du contenu

Tout ce qui est édité dans l'admin vit en base. Deux commandes suffisent :

```sh
make up                 # démarre MariaDB et attend qu'elle soit prête
make down               # arrête MariaDB (le volume de données est conservé)
make backup             # backups/portfolio-<date>.sql (dump complet)
make load               # restaure la sauvegarde la plus récente
make load FILE=backups/portfolio-20260101-120000.sql
make backups            # liste les fichiers disponibles
```

`make load` prend d'abord un instantané de l'état courant
(`backups/pre-load-<date>.sql`) : un mauvais chargement reste annulable en le
réimportant. Les dumps passent par `docker compose exec`, les identifiants
restent dans l'environnement du conteneur. `backups/` est ignoré par git.

## Notes de sécurité

- Les mots de passe admin sont hachés (bcrypt).
- Les routes `/api/admin/*` exigent un JWT valide.
- Le token GitHub vit uniquement dans `.env` (`GITHUB_TOKEN`) : jamais en base,
  jamais renvoyé par l'API (`tokenConfigured: true/false` seulement).
- En production : `JWT_SECRET` aléatoire, HTTPS, et restreindre `CORS_ORIGIN`.
