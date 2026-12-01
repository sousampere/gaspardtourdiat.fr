import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { env } from './env.js'
import { pool } from './db.js'
import { authRouter } from './routes/auth.js'
import { publicRouter } from './routes/public.js'
import { adminRouter } from './routes/admin.js'
import { uploadRouter } from './routes/uploads.js'

const app = express()

app.use(
  cors({
    origin: env.isProd
      ? true
      : [env.corsOrigin, 'https://localhost', 'https://localhost:443', 'http://localhost:5173'],
    credentials: false,
  }),
)
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true, db: 'up' })
  } catch {
    res.status(503).json({ ok: false, db: 'down' })
  }
})

app.use('/api', publicRouter)
app.use('/api/auth', authRouter)
app.use('/api/admin', adminRouter)
app.use('/api/admin/upload', uploadRouter)

// Uploaded images (profile photo). Missing files fall through to the 404 handler.
app.use(
  '/uploads',
  express.static(path.resolve(process.cwd(), env.uploadsDir), { maxAge: '7d' }),
)

app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable.' })
})

// Central error handler — never leak stack traces or SQL details to clients.
app.use((err, _req, res, _next) => {
  console.error('[api]', err)
  const message =
    err.code === 'ER_DUP_ENTRY' ? 'Cette entrée existe déjà.' : err.message || 'Erreur serveur.'
  res.status(500).json({ error: message })
})

app.listen(env.port, () => {
  console.log(`API ready → http://localhost:${env.port}/api`)
})
