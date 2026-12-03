import { query } from './db.js'
import { defaultSections } from './defaults.js'

const IMAGE_TYPES = {
  gif: 'image/gif',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
}

const safeDecode = (s) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/**
 * Rewrites a GitHub `blob` / `raw` URL to raw.githubusercontent.com so the
 * browser gets the file itself instead of an HTML page.
 */
function toRawUrl(url) {
  if (!url) return url
  try {
    const u = new URL(url)
    const blob = u.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/)
    if (u.hostname === 'github.com' && blob) {
      return `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}/${blob[3]}`
    }
    if (u.hostname === 'github.com' && u.pathname.includes('/raw/')) {
      return `https://raw.githubusercontent.com${u.pathname.replace('/raw/', '/')}`
    }
    return url
  } catch {
    return url
  }
}

/**
 * Finds the image whose alt text is "Preview" in a README and returns it with
 * its media type — but only for formats a card can display (no SVG).
 *
 * Accepts `![Preview](...)` plus the GitHub HTML form
 * `<img alt="Preview" src="...">`.
 */
export function extractPreview(readme) {
  if (!readme) return null

  let found = null

  // Markdown: ![alt](url "title")
  const mdRe = /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/g
  let m
  while ((m = mdRe.exec(readme))) {
    if (m[1].trim().toLowerCase() === 'preview') {
      found = m[2]
      break
    }
  }

  // HTML: <img alt="Preview" src="...">
  if (!found) {
    const imgRe = /<img\b[^>]*>/gi
    let tag
    while ((tag = imgRe.exec(readme))) {
      const alt = tag[0].match(/alt\s*=\s*["']([^"']*)["']/i)
      const src = tag[0].match(/src\s*=\s*["']([^"']+)["']/i)
      if (alt && src && alt[1].trim().toLowerCase() === 'preview') {
        found = src[1]
        break
      }
    }
  }

  if (!found) return null

  const resolved = toRawUrl(found.replace(/^<(.+)>$/, '$1'))
  let pathname
  try {
    pathname = new URL(resolved).pathname
  } catch {
    return null
  }
  const ext = pathname.split('.').pop()?.toLowerCase()
  const type = IMAGE_TYPES[ext]
  if (!type) return null

  // Cache-busting + URL-encode the path so spaces/parentheses survive.
  try {
    const u = new URL(resolved)
    u.pathname = u.pathname.split('/').map(safeDecode).map(encodeURIComponent).join('/')
    return { url: u.toString(), type }
  } catch {
    return { url: resolved, type }
  }
}

/** Reads all site content in a shape the public front expects (matches src/data/content.js). */
export async function getSiteContent() {
  const [
    profileRows, aboutRows, socials, stats, services, experience, workExperience,
    projectRows, skills, facts, sectionRows, footerRows, footerLinks,
  ] = await Promise.all([
    query('SELECT * FROM profile WHERE id = 1'),
    query('SELECT * FROM about WHERE id = 1'),
    query('SELECT label, url FROM socials ORDER BY sort, id'),
    query('SELECT value, label FROM stats ORDER BY sort, id'),
    query('SELECT icon, title, description FROM services ORDER BY sort, id'),
    query('SELECT year, title, description, url FROM experience ORDER BY sort, id'),
    query('SELECT year, title, description, url FROM work_experience ORDER BY sort, id'),
    getVisibleProjects(),
    query('SELECT label FROM skills ORDER BY sort, id'),
    query('SELECT label, `value` FROM facts ORDER BY sort, id'),
    query('SELECT `key`, title, subtitle, kicker, intro, cta_label FROM sections ORDER BY sort, id'),
    query('SELECT copyright, note FROM footer WHERE id = 1'),
    query('SELECT label, url FROM footer_links ORDER BY sort, id'),
  ])

  const p = profileRows[0] || {}
  const a = aboutRows[0] || {}
  const f = footerRows[0] || {}

  return {
    profile: {
      firstName: p.first_name ?? '',
      lastName: p.last_name ?? '',
      monogram: p.monogram ?? '',
      role: p.role ?? '',
      school: p.school ?? '',
      location: p.location ?? '',
      availability: p.availability ?? '',
      email: p.email ?? '',
      githubUser: p.github_user ?? '',
      photoUrl: p.photo_url ?? null,
      socials: socials.map((s) => ({ label: s.label, href: s.url })),
    },
    about: {
      heading: a.heading ?? '',
      paragraph: a.paragraph ?? '',
      skills: skills.map((s) => s.label),
      facts: facts.map((f) => ({ label: f.label, value: f.value })),
    },
    stats: stats.map((s) => ({ value: s.value, label: s.label })),
    // Modèles de contenu publics (sans README : chargé à la demande).
    services: services.map((s) => ({
      icon: s.icon,
      title: s.title,
      description: s.description,
    })),
    experience: experience.map((e) => ({
      year: e.year,
      title: e.title,
      description: e.description,
      url: e.url || '',
    })),
    workExperience: workExperience.map((e) => ({
      year: e.year,
      title: e.title,
      description: e.description,
      url: e.url || '',
    })),
    footer: {
      copyright: f.copyright ?? '',
      note: f.note ?? '',
      links: footerLinks.map((l) => ({ label: l.label, href: l.url })),
    },
    projects: projectRows.map((pr) => ({
      id: pr.id,
      code: pr.code,
      title: pr.title,
      description: pr.description,
      tags: parseTags(pr.tags),
      href: pr.href,
      source: pr.source,
      language: pr.language,
      stars: pr.stars,
      forks: pr.forks,
      isFork: !!pr.is_fork,
      pinned: !!pr.pinned,
      createdOn: pr.created_on || null,
      hasReadme: !!pr.has_readme,
      previewUrl: pr.preview_url || null,
      previewType: pr.preview_type || null,
    })),
    sections: mergeSections(sectionRows),
  }
}

/** Single project with its README, for the reading panel. */
export async function getProjectDetail(id) {
  const rows = await query(
    `SELECT id, code, title, description, tags, href, readme, source, language, stars, forks, is_fork
       FROM projects WHERE id = ? AND hidden = 0 LIMIT 1`,
    [id],
  )
  const p = rows[0]
  if (!p) return null
  return {
    id: p.id,
    code: p.code,
    title: p.title,
    description: p.description,
    tags: parseTags(p.tags),
    href: p.href,
    readme: p.readme || '',
    source: p.source,
    language: p.language,
    stars: p.stars,
    forks: p.forks,
    isFork: !!p.is_fork,
  }
}

/**
 * Always returns every known section, falling back to the defaults for any
 * key missing from the database (keeps the front from rendering empty headers).
 */
function mergeSections(rows) {
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]))
  return defaultSections.map((def) => {
    const row = byKey[def.key]
    return row
      ? {
          key: def.key,
          title: row.title,
          subtitle: row.subtitle,
          kicker: row.kicker,
          intro: row.intro ?? '',
          ctaLabel: row.cta_label ?? '',
        }
      : { ...def, intro: def.intro ?? '', ctaLabel: '' }
  })
}

/**
 * Visible projects, curated first then GitHub ones (pinned first).
 * READMEs are excluded — they are fetched per-project via /api/projects/:id.
 */
export async function getVisibleProjects() {
  return query(
    `SELECT id, code, title, description, tags, href, source, language, stars, forks,
            is_fork, pinned, created_on,
            (readme IS NOT NULL AND readme <> '') AS has_readme,
            preview_url, preview_type
       FROM projects WHERE hidden = 0
      ORDER BY pinned DESC, sort, id`,
  )
}

function parseTags(raw) {
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v : []
  } catch {
    return String(raw)
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
  }
}
