-- ─────────────────────────────────────────────────────────────
--  Schéma MariaDB — portfolio gaspardtourdiat.fr
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS admin_users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Profil (singleton, id = 1)
CREATE TABLE IF NOT EXISTS profile (
  id           TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  first_name   VARCHAR(120) NOT NULL DEFAULT '',
  last_name    VARCHAR(120) NOT NULL DEFAULT '',
  monogram     VARCHAR(8)   NOT NULL DEFAULT '',
  role         VARCHAR(160) NOT NULL DEFAULT '',
  school       VARCHAR(160) NOT NULL DEFAULT '',
  location     VARCHAR(160) NOT NULL DEFAULT '',
  availability VARCHAR(160) NOT NULL DEFAULT '',
  email        VARCHAR(190) NOT NULL DEFAULT '',
  github_user  VARCHAR(120) NOT NULL DEFAULT '',
  photo_url    VARCHAR(255) NULL,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- À propos (singleton, id = 1)
CREATE TABLE IF NOT EXISTS about (
  id            TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  heading       VARCHAR(255) NOT NULL DEFAULT '',
  paragraph     TEXT NOT NULL,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Titres de sections (un en-tête par section du site)
CREATE TABLE IF NOT EXISTS sections (
  id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `key`    VARCHAR(40)  NOT NULL UNIQUE,
  title    VARCHAR(255) NOT NULL DEFAULT '',
  subtitle VARCHAR(255) NOT NULL DEFAULT '',
  kicker   VARCHAR(120) NOT NULL DEFAULT '',
  intro    VARCHAR(500) NOT NULL DEFAULT '',
  cta_label VARCHAR(120) NOT NULL DEFAULT '',
  sort     INT NOT NULL DEFAULT 0
);

-- Pied de page (singleton, id = 1). `{year}`, `{name}`, `{city}` et `{email}`
-- sont remplacés côté front par les valeurs du profil.
CREATE TABLE IF NOT EXISTS footer (
  id        TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  copyright VARCHAR(255) NOT NULL DEFAULT '',
  note      VARCHAR(255) NOT NULL DEFAULT '',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Liens du pied de page (libres : réseaux, mentions, email…).
CREATE TABLE IF NOT EXISTS footer_links (
  id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label VARCHAR(80)  NOT NULL,
  url   VARCHAR(255) NOT NULL,
  sort  INT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS socials (
  id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label    VARCHAR(80)  NOT NULL,
  url      VARCHAR(255) NOT NULL,
  sort     INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS stats (
  id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  value  VARCHAR(40)  NOT NULL,
  label  VARCHAR(120) NOT NULL,
  sort   INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS services (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  icon        VARCHAR(40)  NOT NULL DEFAULT 'box',
  title       VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  sort        INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS experience (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  year        VARCHAR(60)  NOT NULL,
  title       VARCHAR(160) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  url         VARCHAR(255) NOT NULL DEFAULT '',
  sort        INT NOT NULL DEFAULT 0
);

-- Expériences professionnelles (stages, emplois) — la timeline « Expériences ».
CREATE TABLE IF NOT EXISTS work_experience (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  year        VARCHAR(60)  NOT NULL,
  title       VARCHAR(160) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  url         VARCHAR(255) NOT NULL DEFAULT '',
  sort        INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS projects (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code             VARCHAR(40)  NOT NULL DEFAULT '',
  title            VARCHAR(160) NOT NULL,
  description      TEXT NOT NULL,
  readme           LONGTEXT NULL,
  readme_hash      CHAR(64) NULL,
  created_on       DATE NULL,
  preview_url      VARCHAR(512) NULL,
  preview_type     VARCHAR(40)  NULL,
  tags             JSON NULL,
  href             VARCHAR(255) NOT NULL DEFAULT '#',
  source           VARCHAR(20) NOT NULL DEFAULT 'manual',
  github_repo_id   BIGINT UNSIGNED NULL,
  github_full_name VARCHAR(255) NULL,
  language         VARCHAR(80)  NULL,
  stars            INT NOT NULL DEFAULT 0,
  forks            INT NOT NULL DEFAULT 0,
  is_fork          TINYINT(1) NOT NULL DEFAULT 0,
  pushed_at        DATETIME NULL,
  hidden           TINYINT(1) NOT NULL DEFAULT 0,
  pinned           TINYINT(1) NOT NULL DEFAULT 0,
  edited           TINYINT(1) NOT NULL DEFAULT 0,
  sort             INT NOT NULL DEFAULT 0,
  UNIQUE KEY uniq_github_repo (github_repo_id)
);

CREATE TABLE IF NOT EXISTS skills (
  id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label  VARCHAR(80) NOT NULL,
  sort   INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS facts (
  id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label  VARCHAR(80)  NOT NULL,
  value  VARCHAR(160) NOT NULL,
  sort   INT NOT NULL DEFAULT 0
);

-- Réglages GitHub
CREATE TABLE IF NOT EXISTS settings (
  `key`   VARCHAR(64) PRIMARY KEY,
  `value` TEXT NULL
);

-- Cache des dépôts GitHub — LEGACY.
-- Les dépôts sont désormais importés dans `projects` (source = 'github').
-- Conservé pour référence ; plus utilisé par l'application.
CREATE TABLE IF NOT EXISTS github_repos (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  repo_id       BIGINT UNSIGNED NOT NULL UNIQUE,
  name          VARCHAR(190) NOT NULL,
  full_name     VARCHAR(255) NOT NULL,
  description   TEXT NULL,
  url           VARCHAR(255) NOT NULL,
  homepage      VARCHAR(255) NULL,
  language      VARCHAR(80)  NULL,
  stars         INT NOT NULL DEFAULT 0,
  forks         INT NOT NULL DEFAULT 0,
  is_fork       TINYINT(1) NOT NULL DEFAULT 0,
  archived      TINYINT(1) NOT NULL DEFAULT 0,
  pushed_at     DATETIME NULL,
  hidden        TINYINT(1) NOT NULL DEFAULT 0,
  pinned        TINYINT(1) NOT NULL DEFAULT 0,
  sort          INT NOT NULL DEFAULT 0,
  synced_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
