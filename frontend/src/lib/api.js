const TOKEN_KEY = 'gt_admin_token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage blocked — session stays in memory only */
  }
}

export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  let data = null
  try {
    data = await res.json()
  } catch {
    /* empty body */
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Erreur ${res.status}`)
    err.status = res.status
    throw err
  }
  return data
}

/**
 * Uploads a file as multipart/form-data (auth required).
 * Do NOT set Content-Type manually: the browser must add the boundary.
 */
export async function uploadFile(path, file) {
  const form = new FormData()
  form.append('photo', file)

  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`/api${path}`, { method: 'POST', headers, body: form })

  let data = null
  try {
    data = await res.json()
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new Error(data?.error || `Erreur ${res.status}`)
  return data
}

/**
 * Synchronises a whole editable list with the API:
 * updates rows that have an id, creates the rest, deletes rows the user removed,
 * then persists the new order.
 */
export async function saveList(endpoint, rows) {
  const existing = await api(endpoint, { auth: true })
  const existingIds = new Set(existing.map((r) => r.id))
  const keptIds = new Set(rows.filter((r) => r.id).map((r) => r.id))

  for (const row of rows) {
    if (row.id) {
      const { id, sort, ...payload } = row
      await api(`${endpoint}/${id}`, { method: 'PUT', auth: true, body: strip(payload) })
    } else {
      const { sort, ...payload } = row
      await api(endpoint, { method: 'POST', auth: true, body: strip(payload) })
    }
  }

  for (const id of existingIds) {
    if (!keptIds.has(id)) await api(`${endpoint}/${id}`, { method: 'DELETE', auth: true })
  }

  // Re-read so newly created rows get their ids, then send the full order.
  const fresh = await api(endpoint, { auth: true })
  const orderedIds = rows
    .map((r, i) => r.id ?? fresh[i]?.id)
    .filter(Boolean)

  if (orderedIds.length) {
    await api(`${endpoint}/reorder`, { method: 'POST', auth: true, body: { ids: orderedIds } })
  }
}

function strip(obj) {
  const out = {}
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = v
  return out
}
