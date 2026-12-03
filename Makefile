# ─────────────────────────────────────────────────────────────
#  Portfolio — base de données : démarrage et sauvegardes (make up démarre tout)
#
#  make up                démarre MariaDB (docker compose up -d)
#  make down              arrête MariaDB (les données restent dans le volume)
#  make clean             supprime la base et son volume — la remet à zéro
#  make backup            dump complet de la base → backups/portfolio-<date>.sql
#  make load              restaure la sauvegarde la plus récente
#  make load FILE=…       restaure un fichier précis
#  make backups           liste les sauvegardes disponibles
# ─────────────────────────────────────────────────────────────

SHELL := /bin/sh
BACKUP_DIR ?= backups
DB_SERVICE ?= db
API_PORT ?= 4000
# Le site est servi en HTTPS sur 443. Un port < 1024 est privilégié : sur macOS
# il faut lancer `sudo make up` (ou placer un reverse proxy devant).
WEB_PORT ?= 443
# Port du serveur de dev (Vite). Distinct du port prod : `make dev` et `make up`
# n'entrent pas en collision et on ne sert jamais le dev par erreur.
DEV_PORT ?= 5173
CONTAINER ?= portfolio-db
BACKEND_DIR ?= backend
FRONTEND_DIR ?= frontend
DEV_DIR ?= .dev
START_TIMEOUT ?= 60
CERT_FILE := $(FRONTEND_DIR)/certs/localhost.pem

# Le conteneur MariaDB porte déjà les identifiants (MARIADB_USER / _PASSWORD /
# _DATABASE) : on s'en sert pour ne jamais écrire le mot de passe dans un argv
# côté hôte, ni dans le Makefile.
DUMP = docker compose exec -T $(DB_SERVICE) sh -c \
	'mariadb-dump --single-transaction --quick --skip-lock-tables \
	 --user="$$MARIADB_USER" --password="$$MARIADB_PASSWORD" "$$MARIADB_DATABASE"'
LOAD = docker compose exec -T $(DB_SERVICE) sh -c \
	'mariadb --user="$$MARIADB_USER" --password="$$MARIADB_PASSWORD" "$$MARIADB_DATABASE"'

# Évalué une seule fois par invocation (sinon chaque référence change d'heure).
STAMP := $(shell date +%Y%m%d-%H%M%S)
BACKUP_FILE := $(BACKUP_DIR)/portfolio-$(STAMP).sql
FILE ?=
FORCE ?=
# Hôte/IP public du site, lu dans .env (ex. 45.145.164.11). Vide = localhost.
# Sert d'entrée supplémentaire au certificat HTTPS et à l'URL affichée.
SITE_HOST := $(shell sed -n 's/^SITE_HOST=//p' .env 2>/dev/null | tail -n 1)

# Domaine public servi par Caddy avec un certificat Let's Encrypt (émis puis
# renouvelé automatiquement). Vide = certificat local mkcert sur :$(WEB_PORT).
# Renseigne par ex. SITE_DOMAIN=gaspardtourdiat.fr dans .env.
SITE_DOMAIN := $(shell sed -n 's/^SITE_DOMAIN=//p' .env 2>/dev/null | tail -n 1)
# Port interne du site quand Caddy termine le TLS (le site n'occupe plus 80/443).
APP_PORT ?= 8080
CADDYFILE ?= /etc/caddy/Caddyfile

# Mode Caddy (SITE_DOMAIN renseigné) : Caddy écoute sur 80/443 et gère le
# certificat Let's Encrypt ; le site Node passe en HTTP sur 127.0.0.1:$(APP_PORT).
# Sinon : certificat local mkcert et site en HTTPS sur :$(WEB_PORT).
ifeq ($(strip $(SITE_DOMAIN)),)
UP_DEPS := _base _env _deps _seed _certs _api _build _web
else
UP_DEPS := _base _env _deps _seed _api _build _web _caddy
endif

# Ports que `make down`/`make clean` libèrent, quel que soit le mode : API, site
# local (:443), site interne Caddy (:$(APP_PORT)) et serveur de dev. On inclut
# toujours $(WEB_PORT) pour tuer un ancien serveur resté sur 443 avant Caddy.
STOP_PORTS := $(API_PORT) $(WEB_PORT) $(APP_PORT) $(DEV_PORT)

.PHONY: up dev down logs clean backup load backups help build \
        _base _env _deps _seed _certs _api _build _web _webdev _stop-servers _caddy

help:
	@echo "make up                Prod : build + serveur (Caddy/Let's Encrypt si SITE_DOMAIN), API, MariaDB"
	@echo "make dev               Dev : serveur Vite (hot reload), API, MariaDB"
	@echo "make down              Arrête tout (volume de données conservé)"
	@echo "make build             Build du site (frontend/dist) sans démarrer"
	@echo "make clean             Supprime la base et la remet à zéro (volume effacé)"
	@echo "make logs              Suit les logs de l'API et du site"
	@echo "make backup            Sauvegarde la base dans $(BACKUP_DIR)/portfolio-<date>.sql"
	@echo "make load              Restaure la sauvegarde la plus récente"
	@echo "make load FILE=…       Restaure un fichier précis"
	@echo "make backups           Liste les sauvegardes"
	@echo ""
	@echo "Ports : site $(WEB_PORT) (prod local) · Caddy 80/443 (prod domaine) · API $(API_PORT) · dev $(DEV_PORT)"

# Prod : MariaDB → env → deps → seed → API → build → site. En mode Caddy, `_caddy`
# installe/configure Caddy (certificat Let's Encrypt) et le site écoute en HTTP
# sur 127.0.0.1:$(APP_PORT) ; sinon certificat local mkcert et site sur :$(WEB_PORT).
up: $(UP_DEPS)
	@echo ""
	@if [ -n "$(SITE_DOMAIN)" ]; then \
	  echo "✓ Site (prod) prêt → https://$(SITE_DOMAIN)  (Caddy · Let's Encrypt)  ·  API :$(API_PORT)"; \
	else \
	  if [ -f $(CERT_FILE) ]; then s=https; else s=http; fi; \
	  if [ -n "$(SITE_HOST)" ]; then extra="  ·  $$s://$(SITE_HOST):$(WEB_PORT)"; else extra=""; fi; \
	  echo "✓ Site (prod) prêt → $$s://localhost:$(WEB_PORT)$$extra  ·  API :$(API_PORT)"; \
	fi
	@echo "  Logs : make logs  ·  Arrêt : make down"

# Dev : MariaDB, API, et serveur Vite avec rechargement à chaud.
dev: _base _env _deps _seed _certs _api _webdev
	@echo ""
	@if [ -f $(CERT_FILE) ]; then s=https; else s=http; fi; \
	echo "✓ Site (dev) prêt → $$s://localhost:$(DEV_PORT)  ·  API :$(API_PORT)"
	@echo "  Logs : make logs  ·  Arrêt : make down"

build: _deps
	@(cd $(FRONTEND_DIR) && npm run build)
	@echo "✓ Build → $(FRONTEND_DIR)/dist"

down: _stop-servers
	@if [ -n "$(SITE_DOMAIN)" ]; then (sudo systemctl stop caddy && echo "✓ Caddy arrêté") 2>/dev/null || true; fi
	@docker compose down
	@echo "✓ MariaDB arrêtée (les données restent dans le volume)"

# Supprime le conteneur ET le volume de données : la base repart de zéro au
# prochain `make up` (le seed est rejoué). Irréversible — confirmation requise,
# ou FORCE=1 pour l'utiliser dans un script.
clean: _stop-servers
	@if [ "$(FORCE)" != "1" ]; then \
	  printf "⚠ Supprimer la base et son volume (données perdues) ? [y/N] "; \
	  read -r ans; case "$$ans" in y|Y|o|O|yes|oui) ;; *) echo "Annulé."; exit 1 ;; esac; \
	fi
	@docker compose down -v
	@echo "✓ Base supprimée — le prochain 'make up' repart d'une base vide"

backup:
	@mkdir -p $(BACKUP_DIR)
	@echo "→ Sauvegarde vers $(BACKUP_FILE)"
	@$(DUMP) > "$(BACKUP_FILE)"
	@test -s "$(BACKUP_FILE)" || { echo "✗ Sauvegarde vide — la base est-elle démarrée ?"; rm -f "$(BACKUP_FILE)"; exit 1; }
	@ls -lh "$(BACKUP_FILE)" | awk '{print "✓ " $$9 " (" $$5 ")"}'

# Restaurer écrase le contenu actuel : on garde toujours une copie de l'état
# d'avant, pour pouvoir annuler un mauvais chargement.
load: _pre-load
	@file="$(FILE)"; \
	if [ -z "$$file" ]; then \
		file=$$(ls -1t $(BACKUP_DIR)/portfolio-*.sql 2>/dev/null | grep -v -F "$(BACKUP_FILE)" | head -n 1); \
	fi; \
	if [ -z "$$file" ] || [ ! -f "$$file" ]; then \
		rm -f "$(BACKUP_DIR)/pre-load-$(STAMP).sql"; \
		echo "✗ Aucune sauvegarde antérieure à charger. Lance d'abord 'make backup'."; exit 1; \
	fi; \
	echo "→ Restauration de $$file"; \
	$(LOAD) < "$$file" && echo "✓ Base restaurée depuis $$file"

_pre-load: backup
	@cp "$(BACKUP_FILE)" "$(BACKUP_DIR)/pre-load-$(STAMP).sql"
	@echo "  (état précédent conservé dans $(BACKUP_DIR)/pre-load-$(STAMP).sql)"

# Démarre MariaDB puis attend l'état healthy.
_base:
	@docker compose up -d
	@echo "→ Attente de la base…"
	@until [ "$$(docker inspect -f '{{.State.Health.Status}}' $(CONTAINER) 2>/dev/null)" = "healthy" ]; do sleep 1; done
	@echo "✓ MariaDB prête"

_env:
	@if [ ! -f $(BACKEND_DIR)/.env ]; then \
	  if [ -f .env ]; then cp .env $(BACKEND_DIR)/.env; else cp .env.example $(BACKEND_DIR)/.env; fi; \
	  echo "✓ $(BACKEND_DIR)/.env créé"; \
	fi

# npm n'actualise pas toujours le mtime de package-lock.json : la comparaison de
# dates est donc trompeuse. On vérifie plutôt que les versions demandées sont
# installées (`npm ls --depth=0` sort en erreur sinon), puis `npm install` sinon.
_deps:
	@(cd $(BACKEND_DIR) && npm ls --depth=0 >/dev/null 2>&1) || (cd $(BACKEND_DIR) && npm install)
	@(cd $(FRONTEND_DIR) && npm ls --depth=0 >/dev/null 2>&1) || (cd $(FRONTEND_DIR) && npm install)

# Initialise la base seulement si elle est vide (le seed est idempotent, mais on
# évite de réécrire le schéma à chaque démarrage).
_seed:
	@count=$$(docker compose exec -T $(DB_SERVICE) sh -c \
	  'mariadb --user="$$MARIADB_USER" --password="$$MARIADB_PASSWORD" "$$MARIADB_DATABASE" \
	   -N -B -e "SELECT COUNT(*) FROM admin_users"' 2>/dev/null || true); \
	if [ -z "$$count" ] || [ "$$count" = "0" ]; then \
	  echo "→ Initialisation de la base (seed)…"; \
	  n=0; until (cd $(BACKEND_DIR) && npm run seed); do \
	    n=$$((n+1)); \
	    [ $$n -ge 3 ] && { \
	      echo "✗ Le seed a échoué."; \
	      echo "  « Access denied for user … » = les identifiants DB de .env/backend/.env"; \
	      echo "  ne correspondent pas au volume MariaDB existant. MariaDB ne crée les"; \
	      echo "  comptes qu'au premier démarrage : soit remets le mot de passe d'origine,"; \
	      echo "  soit recrée la base (données perdues) avec 'docker compose down -v'."; \
	      exit 1; \
	    }; \
	    echo "  ← nouvelle tentative dans 2 s…"; sleep 2; \
	  done; \
	else \
	  echo "✓ Base déjà initialisée"; \
	fi

# Certificat de confiance (mkcert) → HTTPS sans alerte navigateur. Non bloquant :
# sans mkcert, le site reste simplement en HTTP.
_certs:
	@hosts="localhost 127.0.0.1 ::1 $(SITE_HOST)"; \
	if [ -f $(CERT_FILE) ] && [ "$$(cat $(FRONTEND_DIR)/certs/hosts.txt 2>/dev/null)" = "$$hosts" ]; then \
	  echo "✓ Certificat HTTPS présent"; \
	elif command -v mkcert >/dev/null 2>&1; then \
	  echo "→ Génération du certificat HTTPS local (mkcert)…"; \
	  (cd $(FRONTEND_DIR) && EXTRA_HOSTS="$(SITE_HOST)" npm run certs) || echo "  ⚠ Échec — le site restera en HTTP"; \
	else \
	  echo "  (mkcert absent — site en HTTP ; 'brew install mkcert' pour HTTPS)"; \
	fi
	@if [ -f $(CERT_FILE) ]; then \
	  if security verify-cert -c "$$(mkcert -CAROOT)/rootCA.pem" -p ssl >/dev/null 2>&1; then \
	    echo "  ✓ autorité mkcert reconnue par macOS"; \
	  else \
	    echo "  ⚠ autorité mkcert NON reconnue → le navigateur affichera une alerte."; \
	    echo "    Lance une fois 'sudo mkcert -install', puis recharge la page."; \
	  fi; \
	fi

# Lance l'API en arrière-plan (log dans .dev/) et attend qu'elle réponde.
_api:
	@mkdir -p $(DEV_DIR)
	@if lsof -nP -iTCP:$(API_PORT) -sTCP:LISTEN >/dev/null 2>&1; then \
	  echo "✓ API déjà en écoute sur :$(API_PORT)"; \
	else \
	  (cd $(BACKEND_DIR) && nohup npm run dev > ../$(DEV_DIR)/api.log 2>&1 &); \
	  printf "→ Démarrage de l'API"; \
	  n=0; until curl -sf http://localhost:$(API_PORT)/api/health >/dev/null 2>&1; do \
	    n=$$((n+1)); [ $$n -gt $(START_TIMEOUT) ] && { echo " ✗"; tail -n 20 $(DEV_DIR)/api.log; exit 1; }; \
	    printf "."; sleep 1; \
	  done; \
	  echo " ✓"; \
	fi

# Construit le site pour la prod (frontend/dist). Le serveur `_web` sert ce
# build ; il faut donc rebuild à chaque changement de code source.
_build:
	@echo "→ Build du site…"
	@(cd $(FRONTEND_DIR) && npm run build > ../$(DEV_DIR)/build.log 2>&1) \
	  || { echo " ✗ Échec du build :"; tail -n 30 $(DEV_DIR)/build.log; exit 1; }
	@echo "✓ Build prêt"

# Installe et configure Caddy (Debian/Ubuntu) pour servir $(SITE_DOMAIN) avec un
# certificat Let's Encrypt émis ET renouvelé automatiquement. Caddy termine le
# TLS ; le site Node écoute en HTTP sur 127.0.0.1:$(APP_PORT) (cf. `_web`).
_caddy:
	@command -v caddy >/dev/null 2>&1 || { \
	  echo "→ Installation de Caddy (dépôt officiel)…"; \
	  sudo apt-get update -qq; \
	  sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq debian-keyring debian-archive-keyring apt-transport-https curl gnupg; \
	  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg; \
	  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null; \
	  sudo apt-get update -qq; \
	  sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq caddy; \
	}
	@echo "→ Configuration de Caddy pour $(SITE_DOMAIN)…"
	@sed -e 's|__DOMAIN__|$(SITE_DOMAIN)|g' -e 's|__APP_PORT__|$(APP_PORT)|g' deploy/Caddyfile | sudo tee $(CADDYFILE) >/dev/null
	@sudo systemctl enable caddy >/dev/null 2>&1 || true
	@sudo systemctl reload caddy 2>/dev/null || sudo systemctl restart caddy || { \
	  echo ""; \
	  echo "✗ Caddy n'a pas démarré. Un process occupe probablement déjà 80/443 :"; \
	  sudo lsof -nP -iTCP:80 -sTCP:LISTEN 2>/dev/null; \
	  sudo lsof -nP -iTCP:443 -sTCP:LISTEN 2>/dev/null; \
	  echo "  Arrête-le (ex. 'sudo make down', ou 'sudo kill <PID>') puis : sudo systemctl restart caddy"; \
	  exit 1; \
	}
	@echo "✓ Caddy actif — certificat Let's Encrypt émis/renouvelé pour $(SITE_DOMAIN)"

# Sert le site en PROD (build Vite + compression/cache) et attend qu'il réponde.
# Mode Caddy : HTTP sur 127.0.0.1:$(APP_PORT) (TLS délégué à Caddy). Sinon :
# HTTPS local (mkcert) sur $(WEB_PORT).
_web:
	@if [ -n "$(SITE_DOMAIN)" ]; then host=127.0.0.1; port=$(APP_PORT); tls=off; \
	else host=0.0.0.0; port=$(WEB_PORT); tls=on; fi; \
	if [ "$$port" -lt 1024 ] && [ "$$(id -u)" != "0" ] && [ "$$tls" = "on" ]; then \
	  echo "  ⚠ Port $$port privilégié : 'sudo make up' requis (ou reverse proxy)."; \
	fi; \
	if lsof -nP -iTCP:$$port -sTCP:LISTEN >/dev/null 2>&1; then \
	  echo "✓ Site déjà en écoute sur :$$port"; \
	else \
	  (cd $(FRONTEND_DIR) && HOST=$$host PORT=$$port TLS=$$tls API_TARGET=http://localhost:$(API_PORT) \
	    nohup npm start > ../$(DEV_DIR)/web.log 2>&1 &); \
	  printf "→ Démarrage du site (prod)"; \
	  n=0; until curl -sfk https://127.0.0.1:$$port/ >/dev/null 2>&1 || curl -sf http://127.0.0.1:$$port/ >/dev/null 2>&1; do \
	    n=$$((n+1)); [ $$n -gt $(START_TIMEOUT) ] && { echo " ✗"; tail -n 20 $(DEV_DIR)/web.log; exit 1; }; \
	    printf "."; sleep 1; \
	  done; \
	  echo " ✓"; \
	fi

# Lance le serveur de DEV (Vite, rechargement à chaud) sur DEV_PORT.
_webdev:
	@if lsof -nP -iTCP:$(DEV_PORT) -sTCP:LISTEN >/dev/null 2>&1; then \
	  echo "✓ Site de dev déjà en écoute sur :$(DEV_PORT)"; \
	else \
	  (cd $(FRONTEND_DIR) && WEB_PORT=$(DEV_PORT) nohup npm run dev > ../$(DEV_DIR)/web.log 2>&1 &); \
	  printf "→ Démarrage du site (dev)"; \
	  n=0; until curl -sfk https://localhost:$(DEV_PORT)/ >/dev/null 2>&1 || curl -sf http://localhost:$(DEV_PORT)/ >/dev/null 2>&1; do \
	    n=$$((n+1)); [ $$n -gt $(START_TIMEOUT) ] && { echo " ✗"; tail -n 20 $(DEV_DIR)/web.log; exit 1; }; \
	    printf "."; sleep 1; \
	  done; \
	  echo " ✓"; \
	fi

# Arrête les serveurs lancés par `make up` / `make dev` (par PID puis port).
# Le site peut écouter sur un port privilégié (443, lancé via `sudo make up`) :
# il tourne alors en root et un `make down` sans sudo ne peut pas le tuer. On
# vérifie donc les droits AVANT de tuer quoi que ce soit — sinon on laisserait
# le site debout avec une API morte — et on signale l'échec au lieu de l'avaler.
# Caddy est ignoré ici : il tourne sous systemd et est arrêté par `make down`.
_stop-servers:
	@ports="$(STOP_PORTS)"; \
	need_root=0; \
	for port in $$ports; do \
	  for pid in $$(lsof -nP -iTCP:$$port -sTCP:LISTEN -t 2>/dev/null); do \
	    case "$$(ps -o comm= -p $$pid 2>/dev/null)" in *caddy*) continue;; esac; \
	    owner=$$(ps -o user= -p $$pid 2>/dev/null | tr -d ' '); \
	    if [ "$$owner" != "$$(id -un)" ] && [ "$$(id -u)" != 0 ]; then \
	      echo "  ⚠ :$$port détenu par '$$owner' (pid $$pid)"; \
	      need_root=1; \
	    fi; \
	  done; \
	done; \
	if [ $$need_root = 1 ]; then \
	  echo "✗ Arrêt interrompu — relance avec : sudo make down"; exit 1; \
	fi; \
	for port in $$ports; do \
	  for pid in $$(lsof -nP -iTCP:$$port -sTCP:LISTEN -t 2>/dev/null); do \
	    case "$$(ps -o comm= -p $$pid 2>/dev/null)" in *caddy*) continue;; esac; \
	    for child in $$(pgrep -P $$pid 2>/dev/null); do kill $$child 2>/dev/null || true; done; \
	    kill $$pid 2>/dev/null || echo "  ⚠ échec de l'arrêt de :$$port (pid $$pid)"; \
	  done; \
	done; \
	echo "✓ API et site arrêtés"

logs:
	@tail -n 40 -f $(DEV_DIR)/api.log $(DEV_DIR)/web.log

backups:
	@ls -lh $(BACKUP_DIR)/*.sql 2>/dev/null | awk '{print $$5 "\t" $$9}' || echo "Aucune sauvegarde dans $(BACKUP_DIR)/"
