import { Router } from 'express'
import { createHash } from 'node:crypto'
import { query, execute, withTransaction } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { fetchGithubRepos, fetchReadme } from '../github.js'
import { env } from '../env.js'
import { extractPreview } from '../content.js'

export const adminRouter = Router()
adminRouter.use(requireAuth)

const ok = (res, extra = {}) => res.json({ ok: true, ...extra })
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
const sha256 = (text) => createHash('sha256').update(text ?? '', 'utf8').digest('hex')

/* ───────────────────────── PROFILE / ABOUT (singletons) ───────────────────────── */

adminRouter.get(
  '/profile',
  asyncRoute(async (_req, res) => {
    const [rows, socials] = await Promise.all([
      query('SELECT * FROM profile WHERE id = 1'),
      query('SELECT id, label, url, sort FROM socials ORDER BY sort, id'),
    ])
    res.json({ profile: rows[0] || null, socials })
  }),
)

adminRouter.put(
  '/profile',
  asyncRoute(async (req, res) => {
    const {
      first_name, last_name, monogram, role, school,
      location, availability, email, github_user,
    } = req.body || {}

    await query(
      `UPDATE profile SET first_name=?, last_name=?, monogram=?, role=?, school=?,
        location=?, availability=?, email=?, github_user=? WHERE id = 1`,
      [first_name, last_name, monogram, role, school, location, availability, email, github_user],
    )
    ok(res)
  }),
)

adminRouter.get(
  '/about',
  asyncRoute(async (_req, res) => {
    const [rows, skills, facts] = await Promise.all([
      query('SELECT * FROM about WHERE id = 1'),
      query('SELECT id, label, sort FROM skills ORDER BY sort, id'),
      query('SELECT id, label, `value`, sort FROM facts ORDER BY sort, id'),
    ])
    res.json({ about: rows[0] || null, skills, facts })
  }),
)

adminRouter.put(
  '/about',
  asyncRoute(async (req, res) => {
    const { heading, paragraph } = req.body || {}
    await query('UPDATE about SET heading = ?, paragraph = ? WHERE id = 1', [heading, paragraph])
    ok(res)
  }),
)

/* ───────────────────────── FOOTER (singleton) ───────────────────────── */

adminRouter.get(
  '/footer',
  asyncRoute(async (_req, res) => {
    const [rows, links] = await Promise.all([
      query('SELECT copyright, note FROM footer WHERE id = 1'),
      query('SELECT id, label, url, sort FROM footer_links ORDER BY sort, id'),
    ])
    res.json({
      copyright: rows[0]?.copyright ?? '',
      note: rows[0]?.note ?? '',
      links,
    })
  }),
)

adminRouter.put(
  '/footer',
  asyncRoute(async (req, res) => {
    const { copyright = '', note = '' } = req.body || {}
    await query(
      `INSERT INTO footer (id, copyright, note) VALUES (1, ?, ?)
       ON DUPLICATE KEY UPDATE copyright = VALUES(copyright), note = VALUES(note)`,
      [copyright, note],
    )
    ok(res)
  }),
)

/* ───────────────────────── GENERIC COLLECTIONS ───────────────────────── */

const collections = {
  socials: { fields: ['label', 'url'], table: 'socials' },
  stats: { fields: ['value', 'label'], table: 'stats' },
  services: { fields: ['icon', 'title', 'description'], table: 'services' },
  experience: { fields: ['year', 'title', 'description', 'url'], table: 'experience' },
  experiences: { fields: ['year', 'title', 'description', 'url'], table: 'work_experience' },
  footer_links: { fields: ['label', 'url'], table: 'footer_links' },
  skills: { fields: ['label'], table: 'skills' },
  facts: { fields: ['label', 'value'], table: 'facts' },
}

for (const [name, def] of Object.entries(collections)) {
  adminRouter.get(
    `/${name}`,
    asyncRoute(async (_req, res) => {
      res.json(await query(`SELECT * FROM ${def.table} ORDER BY sort, id`))
    }),
  )

  adminRouter.post(
    `/${name}`,
    asyncRoute(async (req, res) => {
      const values = def.fields.map((f) => req.body?.[f] ?? (f === 'icon' ? 'box' : ''))
      const r = await execute(
        `INSERT INTO ${def.table} (${def.fields.join(', ')}, sort)
         VALUES (${def.fields.map(() => '?').join(', ')},
           (SELECT COALESCE(MAX(sort), 0) + 1 FROM ${def.table} s2))`,
        values,
      )
      ok(res, { id: r.insertId })
    }),
  )

  adminRouter.put(
    `/${name}/:id`,
    asyncRoute(async (req, res) => {
      const sets = def.fields.map((f) => `${f} = ?`).join(', ')
      const values = def.fields.map((f) => req.body?.[f] ?? '')
      await query(`UPDATE ${def.table} SET ${sets} WHERE id = ?`, [...values, req.params.id])
      ok(res)
    }),
  )

  adminRouter.delete(
    `/${name}/:id`,
    asyncRoute(async (req, res) => {
      await query(`DELETE FROM ${def.table} WHERE id = ?`, [req.params.id])
      ok(res)
    }),
  )

  adminRouter.post(
    `/${name}/reorder`,
    asyncRoute(async (req, res) => {
      const ids = Array.isArray(req.body?.ids) ? req.body.ids : []
      await withTransaction(async (conn) => {
        for (let i = 0; i < ids.length; i++) {
          await conn.execute(`UPDATE ${def.table} SET sort = ? WHERE id = ?`, [i + 1, ids[i]])
        }
      })
      ok(res)
    }),
  )
}

/* ───────────────────────── PROJECTS ───────────────────────── */

const PROJECT_FIELDS = ['code', 'title', 'description', 'tags', 'href', 'readme', 'hidden', 'pinned', 'created_on']

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Local calendar day (not UTC: at 00:30 in Paris, UTC is still yesterday). */
function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function projectPayload(body = {}) {
  const out = {}
  for (const f of PROJECT_FIELDS) {
    if (!(f in body)) continue
    if (f === 'tags') out.tags = JSON.stringify(Array.isArray(body.tags) ? body.tags : [])
    else if (f === 'hidden' || f === 'pinned') out[f] = body[f] ? 1 : 0
    else if (f === 'readme') out.readme = body.readme ?? ''
    // Empty date = "no date"; anything malformed is ignored rather than reaching SQL.
    else if (f === 'created_on') out.created_on = DATE_RE.test(body.created_on || '') ? body.created_on : null
    else out[f] = body[f] ?? ''
  }
  return out
}

adminRouter.get(
  '/projects',
  asyncRoute(async (_req, res) => {
    const rows = await query('SELECT * FROM projects ORDER BY sort, id')
    res.json(
      rows.map((p) => ({
        ...p,
        tags: typeof p.tags === 'string' ? safeParse(p.tags) : p.tags || [],
      })),
    )
  }),
)

adminRouter.get(
  '/projects/:id',
  asyncRoute(async (req, res) => {
    const rows = await query('SELECT * FROM projects WHERE id = ? LIMIT 1', [req.params.id])
    if (!rows[0]) return res.status(404).json({ error: 'Projet introuvable.' })
    res.json({ ...rows[0], tags: safeParse(rows[0].tags) })
  }),
)

adminRouter.post(
  '/projects',
  asyncRoute(async (req, res) => {
    const data = projectPayload(req.body)
    const preview = extractPreview(data.readme || '')
    const r = await execute(
      `INSERT INTO projects
         (code, title, description, tags, href, readme, created_on, preview_url, preview_type, hidden, pinned, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(sort),0)+1 FROM projects p2))`,
      [
        data.code ?? '',
        data.title ?? 'Nouveau projet',
        data.description ?? '',
        data.tags ?? '[]',
        data.href ?? '#',
        data.readme ?? '',
        // A manual project is dated today unless the author picks a day.
        data.created_on || today(),
        preview?.url ?? null,
        preview?.type ?? null,
        data.hidden ?? 0,
        data.pinned ?? 0,
      ],
    )
    ok(res, { id: r.insertId })
  }),
)

adminRouter.put(
  '/projects/:id',
  asyncRoute(async (req, res) => {
    const data = projectPayload(req.body)
    const keys = Object.keys(data)
    if (!keys.length) return res.status(400).json({ error: 'Aucun champ à mettre à jour.' })

    // Editing a GitHub-imported project marks it as customised so the next
    // sync keeps the user's text instead of overwriting it with GitHub's.
    if ('readme' in data) {
      const preview = extractPreview(data.readme)
      await query(
        `UPDATE projects SET ${keys.map((k) => `${k} = ?`).join(', ')},
                preview_url = ?, preview_type = ?, edited = 1 WHERE id = ?`,
        [...keys.map((k) => data[k]), preview?.url ?? null, preview?.type ?? null, req.params.id],
      )
    } else {
      await query(
        `UPDATE projects SET ${keys.map((k) => `${k} = ?`).join(', ')}, edited = 1 WHERE id = ?`,
        [...keys.map((k) => data[k]), req.params.id],
      )
    }
    ok(res)
  }),
)

adminRouter.post(
  '/projects/reorder',
  asyncRoute(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Number.isInteger) : []
    if (!ids.length) return res.status(400).json({ error: 'Aucun identifiant fourni.' })
    await withTransaction(async (conn) => {
      for (let i = 0; i < ids.length; i++) {
        await conn.execute('UPDATE projects SET sort = ? WHERE id = ?', [i + 1, ids[i]])
      }
    })
    ok(res)
  }),
)

adminRouter.delete(
  '/projects/:id',
  asyncRoute(async (req, res) => {
    // A GitHub project can be removed from the list without losing the link:
    // it stays hidden and the next sync restores it as hidden.
    await query('DELETE FROM projects WHERE id = ? AND source = ?', [req.params.id, 'manual'])
    await query('UPDATE projects SET hidden = 1 WHERE id = ? AND source = ?', [req.params.id, 'github'])
    ok(res)
  }),
)

adminRouter.post(
  '/projects/:id/reset-readme',
  asyncRoute(async (req, res) => {
    const rows = await query(
      'SELECT github_full_name FROM projects WHERE id = ? AND source = ? LIMIT 1',
      [req.params.id, 'github'],
    )
    if (!rows[0]?.github_full_name) {
      return res.status(400).json({ error: 'Ce projet ne vient pas de GitHub.' })
    }
    const readme = await fetchReadme(rows[0].github_full_name, env.github.token)
    await query('UPDATE projects SET readme = ?, readme_hash = ? WHERE id = ?', [
      readme,
      sha256(readme),
      req.params.id,
    ])
    ok(res, { readme })
  }),
)

/* ───────────────────────── GITHUB ───────────────────────── */

adminRouter.get(
  '/github/settings',
  asyncRoute(async (_req, res) => {
    const rows = await query('SELECT `value` FROM settings WHERE `key` = ? LIMIT 1', ['github_user'])
    res.json({
      username: env.github.username || rows[0]?.value || '',
      // The token now lives in .env only — never in the database nor the API.
      tokenConfigured: !!env.github.token,
    })
  }),
)

adminRouter.put(
  '/github/settings',
  asyncRoute(async (req, res) => {
    const username = String(req.body?.username ?? '').trim()
    await upsertSetting('github_user', username)
    // Wipe any token that older versions may have stored in the database.
    await query('DELETE FROM settings WHERE `key` = ?', ['github_token'])
    ok(res)
  }),
)

adminRouter.post(
  '/github/sync',
  asyncRoute(async (req, res) => {
    const username = String(
      req.body?.username || env.github.username || (await getSetting('github_user')) || '',
    ).trim()
    if (!username) return res.status(400).json({ error: 'Aucun nom d’utilisateur GitHub configuré.' })

    const token = env.github.token
    const repos = await fetchGithubRepos(username, token)

    let created = 0
    let refreshed = 0
    let readmesUpdated = 0

    await withTransaction(async (conn) => {
      for (const r of repos) {
        // README lu depuis GitHub (best effort : un échec ne doit pas annuler la
        // synchro). On garde une empreinte du contenu pour détecter ses mises à
        // jour côté GitHub.
        let readme = ''
        let readmeOk = false
        try {
          readme = await fetchReadme(r.fullName, token, r.defaultBranch)
          readmeOk = true
        } catch (e) {
          console.warn('[github] README ignoré :', e.message)
        }
        const readmeHash = readmeOk ? sha256(readme) : null
        const preview = readmeOk ? extractPreview(readme) : null

        const [existing] = await conn.execute(
          'SELECT id, edited, readme_hash FROM projects WHERE github_repo_id = ? LIMIT 1',
          [r.repoId],
        )

        if (existing.length === 0) {
          await conn.execute(
            `INSERT INTO projects
               (code, title, description, readme, readme_hash, created_on, preview_url, preview_type, tags, href, source,
                github_repo_id, github_full_name, language, stars, forks, is_fork, pushed_at, sort)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'github', ?, ?, ?, ?, ?, ?, ?,
                     (SELECT COALESCE(MAX(sort),0)+1 FROM projects p2))`,
            [
              r.isFork ? 'FORK' : 'REPO',
              r.name,
              r.description || 'Aucune description.',
              readme,
              readmeHash,
              r.createdAt,
              preview?.url ?? null,
              preview?.type ?? null,
              JSON.stringify([r.language, r.isFork ? 'Fork' : null, `${r.stars} ★`].filter(Boolean)),
              r.homepage || r.url,
              r.repoId,
              r.fullName,
              r.language,
              r.stars,
              r.forks,
              r.isFork,
              r.pushedAt,
            ],
          )
          created++
        } else if (!existing[0].edited) {
          // Projet non personnalisé → on rafraîchit tout, README inclus. Si la
          // lecture du README a échoué, on garde celui déjà stocké (pas d'effacement).
          await conn.execute(
            `UPDATE projects SET title = ?, description = ?, created_on = ?,
                    tags = ?, href = ?,
                    language = ?, stars = ?, forks = ?, is_fork = ?, pushed_at = ?
                    ${readmeOk ? ', readme = ?, readme_hash = ?, preview_url = ?, preview_type = ?' : ''}
              WHERE id = ?`,
            [
              r.name,
              r.description || 'Aucune description.',
              r.createdAt,
              JSON.stringify([r.language, r.isFork ? 'Fork' : null, `${r.stars} ★`].filter(Boolean)),
              r.homepage || r.url,
              r.language,
              r.stars,
              r.forks,
              r.isFork,
              r.pushedAt,
              ...(readmeOk ? [readme, readmeHash, preview?.url ?? null, preview?.type ?? null] : []),
              existing[0].id,
            ],
          )
          refreshed++
        } else {
          // Projet personnalisé : on garde les champs écrits à la main, mais le
          // README reste suivi. On le met à jour quand GitHub a changé ; la
          // première fois on enregistre seulement l'empreinte (sans écraser une
          // édition manuelle du README).
          await conn.execute(
            'UPDATE projects SET stars = ?, forks = ?, pushed_at = ? WHERE id = ?',
            [r.stars, r.forks, r.pushedAt, existing[0].id],
          )
          if (readmeOk && existing[0].readme_hash === null) {
            await conn.execute('UPDATE projects SET readme_hash = ? WHERE id = ?', [
              readmeHash,
              existing[0].id,
            ])
          } else if (readmeOk && readmeHash !== existing[0].readme_hash) {
            await conn.execute(
              'UPDATE projects SET readme = ?, readme_hash = ?, preview_url = ?, preview_type = ? WHERE id = ?',
              [readme, readmeHash, preview?.url ?? null, preview?.type ?? null, existing[0].id],
            )
            readmesUpdated++
          }
        }
      }
    })

    res.json({ ok: true, username, total: repos.length, created, refreshed, readmesUpdated })
  }),
)

adminRouter.get(
  '/github/repos',
  asyncRoute(async (_req, res) => {
    res.json(
      await query(
        `SELECT id, title, code, description, href, language, stars, forks,
                is_fork, pushed_at, hidden, pinned, edited, github_full_name
           FROM projects
          WHERE source = 'github'
          ORDER BY pinned DESC, hidden ASC, stars DESC, title`,
      ),
    )
  }),
)

adminRouter.patch(
  '/github/repos/:id',
  asyncRoute(async (req, res) => {
    const sets = []
    const values = []
    for (const field of ['hidden', 'pinned']) {
      if (field in (req.body || {})) {
        sets.push(`${field} = ?`)
        values.push(req.body[field] ? 1 : 0)
      }
    }
    if (!sets.length) return res.status(400).json({ error: 'Aucun champ modifiable fourni.' })

    await query(
      `UPDATE projects SET ${sets.join(', ')} WHERE id = ? AND source = 'github'`,
      [...values, req.params.id],
    )
    ok(res)
  }),
)

/* ───────────────────────── helpers ───────────────────────── */

async function upsertSetting(key, value) {
  await query(
    'INSERT INTO settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
    [key, value],
  )
}

async function getSetting(key) {
  const rows = await query('SELECT `value` FROM settings WHERE `key` = ? LIMIT 1', [key])
  return rows[0]?.value || ''
}

function safeParse(raw) {
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

/* ───────────────────────── SECTIONS (titres) ───────────────────────── */

adminRouter.get(
  '/sections',
  asyncRoute(async (_req, res) => {
    res.json(await query('SELECT * FROM sections ORDER BY sort, id'))
  }),
)

adminRouter.put(
  '/sections/:key',
  asyncRoute(async (req, res) => {
    const { title = '', subtitle = '', kicker = '', intro = '', cta_label = '' } = req.body || {}
    await query(
      'UPDATE sections SET title = ?, subtitle = ?, kicker = ?, intro = ?, cta_label = ? WHERE `key` = ?',
      [title, subtitle, kicker, intro, cta_label, req.params.key],
    )
    ok(res)
  }),
)

/* ───────────────────────── SITE CONTENT (read for admin) ───────────────────────── */

adminRouter.get(
  '/content',
  asyncRoute(async (_req, res) => {
    const { getSiteContent } = await import('../content.js')
    res.json(await getSiteContent())
  }),
)
