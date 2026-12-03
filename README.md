# gaspardtourdiat.fr

![Preview](https://github.com/sousampere/sousampere/blob/main/assets/gaspardtourdiat.fr.png?raw=true)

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
# PROD derrière Caddy + Let's Encrypt (VPS avec domaine) :
make up        # build + site proxifié par Caddy (80/443), API :4000, MariaDB

# PROD local, sans domaine (certificat mkcert sur :443) :
sudo make up

# DEV (serveur Vite, hot reload) :
make dev       # Vite sur :5173, API sur :4000

make down      # tout arrêter (les données restent dans le volume)
make logs      # suivre les logs de l'API et du site
make build     # builder le site (frontend/dist) sans rien démarrer
```

`make up` (prod) et `make dev` installent les dépendances si `node_modules`
manque, créent `backend/.env` depuis `.env` s'il est absent, et réutilisent l'API
ou le site s'ils tournent déjà sur leur port.

Le mode prod dépend de `.env` :

- **`SITE_DOMAIN` renseigné** (ex. `gaspardtourdiat.fr`) → Caddy écoute sur
  **80/443** et gère un certificat **Let's Encrypt** valide (émis et renouvelé
  automatiquement) ; le site Node écoute en interne sur `127.0.0.1:8080`. C'est
  le mode à utiliser sur le VPS. `make up` peut être lancé **sans `sudo`** : il
  n'élève les droits que pour installer/configurer Caddy.
- **`SITE_DOMAIN` vide** → certificat local **mkcert** et site en HTTPS sur
  `:443` : `sudo make up`.

`make down` arrête ce qui écoute sur `:4000`, le port du site, puis MariaDB (et
Caddy si `SITE_DOMAIN` est renseigné).

**Ne jamais exposer `make dev` sur Internet** : c'est le serveur de développement
Vite, qui sert des modules à la volée (des milliers de requêtes, sans
compression), sans certificat public — et dont le client HMR provoque des
avertissements « accès au réseau local » dans le navigateur. `make up` construit
`frontend/dist` puis le sert avec `frontend/server.js` (compression brotli/gzip,
cache long sur les assets hachés, proxy `/api` et `/uploads`) — c'est cette
version qu'on déploie.

### HTTPS public (Let's Encrypt / Caddy)

Pour un certificat **valide pour tous les visiteurs, sans warning**, le plus
simple est [Caddy](https://caddyserver.com) en reverse proxy. Dans `.env` :

```sh
SITE_DOMAIN=gaspardtourdiat.fr
```

puis :

```bash
make up        # installe/configure Caddy, build le site, démarre l'API
```

Prérequis :

- `gaspardtourdiat.fr` pointe vers le serveur (enregistrement DNS `A`/`AAAA`) ;
- les ports **80 et 443** sont ouverts côté pare-feu
  (`sudo ufw allow 80,443/tcp`) ;
- aucun autre process n'occupe 80/443 (Caddy les prend).

Caddy obtient le certificat auprès de Let's Encrypt au premier appel (challenge
HTTP-01) puis le **renouvelle tout seul** — rien à mettre en cron. Le fichier
`deploy/Caddyfile` (copié vers `/etc/caddy/Caddyfile`) définit le reverse proxy
vers `127.0.0.1:8080`. Pour un sous-domaine `www`, décommenter le bloc `www.`
dans `deploy/Caddyfile` et créer l'enregistrement DNS correspondant.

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
- pour des visiteurs quelconques, il faut un **domaine** et un certificat d'une
  autorité publique : voir la section **HTTPS public (Let's Encrypt / Caddy)**.
  N'expose jamais `make dev` (serveur Vite) sur Internet.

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
