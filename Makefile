# ─────────────────────────────────────────────────────────────
#  Portfolio — base de données : démarrage et sauvegardes
#
#  make up                démarre MariaDB (docker compose up -d)
#  make down              arrête MariaDB (les données restent dans le volume)
#  make backup            dump complet de la base → backups/portfolio-<date>.sql
#  make load              restaure la sauvegarde la plus récente
#  make load FILE=…       restaure un fichier précis
#  make backups           liste les sauvegardes disponibles
# ─────────────────────────────────────────────────────────────

SHELL := /bin/sh
BACKUP_DIR ?= backups
DB_SERVICE ?= db
CONTAINER ?= portfolio-db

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

.PHONY: up down backup load backups help

help:
	@echo "make up                Démarre MariaDB"
	@echo "make down              Arrête MariaDB (volume conservé)"
	@echo "make backup            Sauvegarde la base dans $(BACKUP_DIR)/portfolio-<date>.sql"
	@echo "make load              Restaure la sauvegarde la plus récente"
	@echo "make load FILE=…       Restaure un fichier précis"
	@echo "make backups           Liste les sauvegardes"

up:
	@docker compose up -d
	@echo "→ Attente de la base…"
	@until [ "$$(docker inspect -f '{{.State.Health.Status}}' $(CONTAINER) 2>/dev/null)" = "healthy" ]; do sleep 1; done
	@echo "✓ MariaDB prête"

down:
	@docker compose down
	@echo "✓ MariaDB arrêtée (les données restent dans le volume)"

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

backups:
	@ls -lh $(BACKUP_DIR)/*.sql 2>/dev/null | awk '{print $$5 "\t" $$9}' || echo "Aucune sauvegarde dans $(BACKUP_DIR)/"
