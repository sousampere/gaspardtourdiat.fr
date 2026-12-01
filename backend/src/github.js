/**
 * Calls the GitHub REST API for the given user's repos.
 * Uses an optional token (raises rate limit from 60 to 5000 req/h).
 * `type=owner` includes repos the user owns, forks included.
 */
export async function fetchGithubRepos(username, token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'gaspardtourdiat-portfolio',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const all = []
  for (let page = 1; page <= 10; page++) {
    const url =
      `https://api.github.com/users/${encodeURIComponent(username)}/repos` +
      `?per_page=100&page=${page}&sort=pushed&type=owner`

    const res = await fetch(url, { headers })
    if (res.status === 404) throw new Error(`Utilisateur GitHub introuvable : ${username}`)
    if (!res.ok) throw new Error(`GitHub a répondu ${res.status} ${res.statusText}`)

    const batch = await res.json()
    if (!Array.isArray(batch) || batch.length === 0) break
    all.push(...batch)
    if (batch.length < 100) break
  }

  return all.map(normalizeRepo)
}

function normalizeRepo(r) {
  return {
    repoId: r.id,
    name: r.name,
    fullName: r.full_name,
    description: r.description,
    url: r.html_url,
    homepage: r.homepage || null,
    language: r.language,
    stars: r.stargazers_count ?? 0,
    forks: r.forks_count ?? 0,
    isFork: r.fork ? 1 : 0,
    archived: r.archived ? 1 : 0,
    pushedAt: r.pushed_at ? r.pushed_at.slice(0, 19).replace('T', ' ') : null,
    // Repo creation date, used as the project's date on the site.
    createdAt: r.created_at ? r.created_at.slice(0, 10) : null,
    defaultBranch: r.default_branch || 'main',
  }
}

/**
 * Fetches the README of a repo as raw Markdown.
 * Returns '' when the repo has none (GitHub answers 404).
 */
export async function fetchReadme(fullName, token, branch = 'main') {
  const headers = {
    Accept: 'application/vnd.github.raw',
    'User-Agent': 'gaspardtourdiat-portfolio',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(
    `https://api.github.com/repos/${fullName.split('/').map(encodeURIComponent).join('/')}/readme?ref=${encodeURIComponent(branch)}`,
    { headers },
  )
  if (res.status === 404) return ''
  if (!res.ok) throw new Error(`README ${fullName} : GitHub a répondu ${res.status}`)

  const text = await res.text()
  // GitHub caps README files at 1 MB; keep the DB row sane.
  return text.length > 200_000 ? text.slice(0, 200_000) : text
}
