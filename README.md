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
sudo make up   # PROD : build du site + serveur statique sur :443, API sur :4000
make dev       # DEV  : serveur Vite (hot reload) sur :5173, API sur :4000
sudo make down # tout arrêter (les données restent dans le volume)
make logs      # suivre les logs de l'API et du site
make build     # builder le site (frontend/dist) sans rien démarrer
```

`make up` (prod) et `make dev` installent les dépendances si `node_modules`
manque, créent `backend/.env` depuis `.env` s'il est absent, et réutilisent l'API
ou le site s'ils tournent déjà sur leur port. `make down` arrête ce qui écoute
sur :4000, :443 et :5173, puis MariaDB. Comme le site prod écoute sur :443
(port privilégié, lancé en root par `sudo make up`), il faut aussi `sudo` pour
l'arrêter : `sudo make down`.

**Ne jamais exposer `make dev` sur Internet** : c'est le serveur de développement
Vite, qui sert des modules à la volée (des milliers de requêtes, sans
compression) et sans certificat public. `make up` construit `frontend/dist` puis
le sert avec `frontend/server.js` (compression brotli/gzip, cache long sur les
assets hachés, proxy `/api` et `/uploads`) — c'est cette version qu'on déploie.

Le port 443 est privilégié : macOS exige `sudo` (ou un reverse proxy devant le
site). Sans certificat, le site est servi en HTTP sur ce même port.

Le front proxifie `/api` vers le backend : via Vite en dev (`frontend/vite.config.js`)
et via `frontend/server.js` en prod.

### HTTPS local (sans alerte)

Le serveur Vite écoute sur le réseau local (`host: true`) et passe en HTTPS dès
qu'un certificat est présent dans `frontend/certs/`. `make up` s'en occupe
automatiquement au premier lancement (installe l'autorité locale mkcert —
macOS demande le mot de passe — puis génère le certificat). Pour le faire seul :

```bash
cd frontend && npm run certs   # installe l'autorité locale mkcert + génère le cert
```

La commande installe l'autorité mkcert dans le magasin système/de confiance
(une promotion d'autorisation macOS peut s'afficher), puis écrit
`frontend/certs/localhost.pem` et `localhost-key.pem`. Relance `make up` :
le site est servi en `https://localhost` (port 443 ; joignable par les autres
appareils du réseau via l'IP locale). Les certificats sont ignorés par git.
Sans certificat, `npm run dev` continue de servir en HTTP.

**Hôte/IP publique** — renseigne `SITE_HOST` dans `.env` (ex.
`SITE_HOST=45.145.164.11`) : `make up` l'ajoute au certificat et affiche
`https://45.145.164.11`. Deux limites à connaître :

- ce certificat n'est **sans alerte que sur une machine où l'autorité mkcert est
  installée** (la tienne). Sur un autre appareil, il faudra y installer
  `rootCA.pem` (voir `mkcert -CAROOT`) ;
- pour des visiteurs quelconques, seul un certificat d'une autorité publique
  (Let's Encrypt) fonctionnera : il faut un nom de domaine et un reverse proxy
  (Caddy/nginx) devant le site. `make up` sert le build de production, mais avec
  le certificat mkcert il reste à compléter par un certificat public. N'expose
  jamais `make dev` (serveur Vite) sur Internet.

### Dépannage : `Access denied for user 'portfolio'@'172.18.0.1'`

MariaDB ne crée les comptes (`portfolio`, `root`…) **qu'au premier démarrage**,
sur un volume de données vide. Si `DB_USER` / `DB_PASSWORD` changent dans `.env`
après coup, le volume garde les anciens identifiants : le seed (ou l'API) est
alors refusé. `172.18.0.1` est simplement la passerelle Docker vue depuis l'hôte,
pas un problème en soi.

Deux issues possibles :

- remettre dans `.env` / `backend/.env` le mot de passe d'origine du volume ;
- ou repartir d'une base neuve avec `make clean` — **supprime la base et son
  volume** (pense à `make backup` avant si le contenu compte). Le `make up`
  suivant rejoue le seed.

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
- **Services** — les cartes « Ce que je construis ». L'icône est le nom d'une
  icône [Lucide](https://lucide.dev/icons) (ex. `server`, `shield`, `rocket`,
  `database`, `cloud`). Parcours la bibliothèque sur lucide.dev/icons et copie
  le nom ; un nom inconnu est signalé dans l'admin. `github` et `linkedin`
  restent disponibles comme marques intégrées.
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
make up                 # prod : build + serveur statique (MariaDB, API, site)
make dev                # dev : serveur Vite avec hot reload
sudo make down          # arrête tout (le volume de données est conservé)
make clean              # supprime la base et son volume → repart de zéro
make backup             # backups/portfolio-<date>.sql (dump complet)
make load               # restaure la sauvegarde la plus récente
make load FILE=backups/portfolio-20260101-120000.sql
make backups            # liste les fichiers disponibles
```

`make clean` demande confirmation (ou `FORCE=1` pour un script) : il efface le
volume MariaDB, donc tout le contenu édité. Le `make up` suivant recrée le
schéma et rejoue le seed.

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
