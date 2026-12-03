/**
 * Creates the admin user and seeds the site content from the current front-end
 * data, so the DB starts in a state identical to what the site already shows.
 * Safe to run repeatedly (idempotent).
 */
import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { pool } from './db.js'
import { env } from './env.js'
import { defaultSections, defaultFooter } from './defaults.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const schemaPath = path.resolve(__dirname, '../sql/schema.sql')

async function run() {
  const conn = await pool.getConnection()
  try {
    const schema = await fs.readFile(schemaPath, 'utf8')
    for (const stmt of splitStatements(schema)) {
      await conn.query(stmt)
    }
    console.log('✓ Schéma appliqué')

    // Lightweight migrations for databases created before a column existed.
    await conn.query(
      'ALTER TABLE profile ADD COLUMN IF NOT EXISTS photo_url VARCHAR(255) NULL AFTER github_user',
    )

    // Projects absorb GitHub repos: README + provenance + visibility.
    const projectColumns = [
      ['readme', "LONGTEXT NULL"],
      ['readme_hash', 'CHAR(64) NULL'],
      ['created_on', 'DATE NULL'],
      ['preview_url', 'VARCHAR(512) NULL'],
      ['preview_type', 'VARCHAR(40) NULL'],
      ['source', "VARCHAR(20) NOT NULL DEFAULT 'manual'"],
      ['github_repo_id', 'BIGINT UNSIGNED NULL'],
      ['github_full_name', 'VARCHAR(255) NULL'],
      ['language', 'VARCHAR(80) NULL'],
      ['stars', 'INT NOT NULL DEFAULT 0'],
      ['forks', 'INT NOT NULL DEFAULT 0'],
      ['is_fork', 'TINYINT(1) NOT NULL DEFAULT 0'],
      ['pushed_at', 'DATETIME NULL'],
      ['hidden', 'TINYINT(1) NOT NULL DEFAULT 0'],
      ['pinned', 'TINYINT(1) NOT NULL DEFAULT 0'],
      ['edited', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ]
    for (const [column, type] of projectColumns) {
      await conn.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS ${column} ${type}`)
    }
    // Older databases lack the uniqueness that makes upserts safe.
    await conn.query(
      'ALTER TABLE projects ADD UNIQUE INDEX IF NOT EXISTS uniq_github_repo (github_repo_id)',
    )

    // Section titles: insert any missing defaults, never overwrite edited ones.
    await conn.query(
      "ALTER TABLE sections ADD COLUMN IF NOT EXISTS cta_label VARCHAR(120) NOT NULL DEFAULT ''",
    )
    // Message d'accroche du hero (éditable depuis /admin → Sections).
    await conn.query(
      "ALTER TABLE sections ADD COLUMN IF NOT EXISTS intro VARCHAR(500) NOT NULL DEFAULT ''",
    )
    // Timeline rows (études + expériences) can carry an optional link; the
    // arrow is only shown when one is set.
    await conn.query(
      "ALTER TABLE work_experience ADD COLUMN IF NOT EXISTS url VARCHAR(255) NOT NULL DEFAULT ''",
    )
    await conn.query(
      "ALTER TABLE experience ADD COLUMN IF NOT EXISTS url VARCHAR(255) NOT NULL DEFAULT ''",
    )
    for (let i = 0; i < defaultSections.length; i++) {
      const s = defaultSections[i]
      await conn.query(
        `INSERT INTO sections (\`key\`, title, subtitle, kicker, intro, sort)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE sort = VALUES(sort)`,
        [s.key, s.title, s.subtitle, s.kicker, s.intro ?? '', i + 1],
      )
    }

    // Footer texts: created once, then fully owned by the admin.
    await conn.query(
      `INSERT INTO footer (id, copyright, note)
       VALUES (1, ?, ?)
       ON DUPLICATE KEY UPDATE id = id`,
      [defaultFooter.copyright, defaultFooter.note],
    )

    // Admin user
    const [existing] = await conn.query('SELECT id FROM admin_users LIMIT 1')
    if (existing.length === 0) {
      const hash = await bcrypt.hash(env.admin.password, 10)
      await conn.query('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)', [
        env.admin.username,
        hash,
      ])
      console.log(`✓ Admin créé : ${env.admin.username}`)
    } else {
      console.log('· Admin déjà présent')
    }

    // Seed content only if profile is empty
    const [profile] = await conn.query('SELECT id FROM profile WHERE id = 1')
    if (profile.length === 0) {
      await conn.query(
        `INSERT INTO profile (id, first_name, last_name, monogram, role, school, location, availability, email, github_user)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ['Gaspard', 'T.', 'GT', 'Software Developer', '42 Paris', 'Paris, FR', 'Disponible · Stage 2026', 'hello@gaspardtourdiat.fr', ''],
      )
      await conn.query('INSERT INTO about (id, heading, paragraph) VALUES (1, ?, ?)', [
        "Un développeur rigoureux, du noyau à l'écran.",
        "J'aime comprendre chaque couche : la mémoire, le réseau, la base de données, l'interface. Je crois qu'un logiciel réussi est un logiciel qu'on peut lire — et qui tient en production.",
      ])

      const socials = [
        ['GitHub', 'https://github.com/'],
        ['LinkedIn', 'https://linkedin.com/in/'],
      ]
      for (let i = 0; i < socials.length; i++) {
        await conn.query('INSERT INTO socials (label, url, sort) VALUES (?, ?, ?)', [...socials[i], i + 1])
      }

      const stats = [
        ['8+', 'Projets'],
        ['3', 'Langages principaux'],
        ['42', 'École'],
        ['2026', 'Stage recherché'],
      ]
      for (let i = 0; i < stats.length; i++) {
        await conn.query('INSERT INTO stats (value, label, sort) VALUES (?, ?, ?)', [...stats[i], i + 1])
      }

      const services = [
        ['server', 'Systèmes & bas niveau', 'Shell, serveurs, gestion mémoire et processus. Du C propre, sans fuite, testé.'],
        ['globe', 'Interfaces web', "Applications React réactives, accessibles et rapides, du composant à l'API."],
        ['box', 'Infra & conteneurs', 'Docker, MariaDB, Nginx : des environnements reproductibles et isolés.'],
      ]
      for (let i = 0; i < services.length; i++) {
        await conn.query('INSERT INTO services (icon, title, description, sort) VALUES (?, ?, ?, ?)', [
          ...services[i],
          i + 1,
        ])
      }

      const experience = [
        ['2023 — ∞', '42 Paris', 'Cursus systèmes, réseau & programmation'],
        ['2024', 'Projets open source', 'Contributions et outils personnels'],
        ['2025', 'Inception & Webserv', 'Infra Docker et serveur HTTP maison'],
        ['2026', 'Recherche de stage', 'Systèmes, web ou DevOps'],
      ]
      for (let i = 0; i < experience.length; i++) {
        await conn.query('INSERT INTO experience (year, title, description, sort) VALUES (?, ?, ?, ?)', [
          ...experience[i],
          i + 1,
        ])
      }

      const projects = [
        ['PROJ_01', 'Minishell', 'Interpréteur POSIX en C : parsing, pipes, redirections, builtins et signaux gérés au millimètre.', ['C', 'Shell', '42'], '#'],
        ['PROJ_02', 'Cub3D', 'Moteur raycaster 3D temps réel : textures, collisions et minimap, sans bibliothèque 3D.', ['C', 'Graphics'], '#'],
        ['PROJ_03', 'Inception', 'Infrastructure conteneurisée : Nginx, MariaDB, WordPress, TLS auto-signé et volumes persistants.', ['Docker', 'MariaDB', 'DevOps'], '#'],
        ['PROJ_04', 'Webserv', 'Serveur HTTP/1.1 non-bloquant en C++98 : multi-clients, CGI et config inspirée de nginx.', ['C++98', 'Réseau'], '#'],
      ]
      for (let i = 0; i < projects.length; i++) {
        const [code, title, description, tags, href] = projects[i]
        await conn.query(
          'INSERT INTO projects (code, title, description, tags, href, sort) VALUES (?, ?, ?, ?, ?, ?)',
          [code, title, description, JSON.stringify(tags), href, i + 1],
        )
      }

      const skills = ['C', 'C++', 'Docker', 'Bash', 'React', 'MariaDB', 'Git', 'Linux']
      for (let i = 0; i < skills.length; i++) {
        await conn.query('INSERT INTO skills (label, sort) VALUES (?, ?)', [skills[i], i + 1])
      }

      const facts = [
        ['Formation', '42 Paris'],
        ['Spécialité', 'Systèmes & web'],
        ['Disponibilité', 'Stage · 2026'],
        ['Localisation', 'Paris, FR'],
      ]
      for (let i = 0; i < facts.length; i++) {
        await conn.query('INSERT INTO facts (label, `value`, sort) VALUES (?, ?, ?)', [...facts[i], i + 1])
      }

      console.log('✓ Contenu initial inséré')
    } else {
      console.log('· Contenu déjà présent, seed ignoré')
    }

    // Expériences pro: seeded once on existing databases too (the table is new).
    const [work] = await conn.query('SELECT id FROM work_experience LIMIT 1')
    if (work.length === 0) {
      const rows = [
        ['2025', 'Stage — développeur web', 'Application React & API Node, revue de code et tests'],
        ['2024', 'Freelance', 'Sites vitrines et automatisations, du design au déploiement'],
      ]
      for (let i = 0; i < rows.length; i++) {
        await conn.query('INSERT INTO work_experience (year, title, description, sort) VALUES (?, ?, ?, ?)', [
          ...rows[i],
          i + 1,
        ])
      }
      console.log('✓ Expériences pro initialisées')
    }

    // Footer links: start from the socials + email so nothing looks missing.
    const [links] = await conn.query('SELECT id FROM footer_links LIMIT 1')
    if (links.length === 0) {
      const [profileRow] = await conn.query('SELECT email FROM profile WHERE id = 1 LIMIT 1')
      const email = profileRow[0]?.email || ''
      const rows = [['GitHub', 'https://github.com/'], ['LinkedIn', 'https://linkedin.com/in/']]
      if (email) rows.push(['Email', `mailto:${email}`])
      for (let i = 0; i < rows.length; i++) {
        await conn.query('INSERT INTO footer_links (label, url, sort) VALUES (?, ?, ?)', [
          ...rows[i],
          i + 1,
        ])
      }
      console.log('✓ Liens de pied de page initialisés')
    }
  } finally {
    conn.release()
    await pool.end()
  }
}

function splitStatements(sql) {
  const stripped = sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
  // Split on ";" only at end of line/statement, not inside parentheses.
  return stripped
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean)
}

run().catch((err) => {
  console.error('Seed échoué :', err.message)
  process.exit(1)
})
