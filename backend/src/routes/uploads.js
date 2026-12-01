import { Router } from 'express'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { env } from '../env.js'

export const uploadRouter = Router()

const uploadsDir = path.resolve(process.cwd(), env.uploadsDir)
fs.mkdirSync(uploadsDir, { recursive: true })

const MAX_BYTES = 3 * 1024 * 1024 // 3 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
    cb(null, `profile-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    // Only raster images — never SVG (it can carry scripts).
    const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.mimetype)
    cb(ok ? null : new Error('Format non supporté (JPEG, PNG, WebP ou AVIF).'), ok)
  },
})

uploadRouter.post('/profile-photo', requireAuth, (req, res) => {
  upload.single('photo')(req, res, async (err) => {
    if (err) {
      const message =
        err.code === 'LIMIT_FILE_SIZE' ? 'Image trop lourde (max 3 Mo).' : err.message
      return res.status(400).json({ error: message })
    }
    if (!req.file) return res.status(400).json({ error: 'Aucun fichier reçu.' })

    try {
      const rows = await query('SELECT photo_url FROM profile WHERE id = 1')
      const previous = rows[0]?.photo_url

      const photoUrl = `/uploads/${req.file.filename}`
      await query('UPDATE profile SET photo_url = ? WHERE id = 1', [photoUrl])

      // Clean up the old upload (never touch files outside the uploads dir).
      if (previous?.startsWith('/uploads/')) {
        const oldPath = path.join(uploadsDir, path.basename(previous))
        fs.promises.unlink(oldPath).catch(() => {})
      }

      res.json({ ok: true, photo_url: photoUrl })
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })
})

uploadRouter.delete('/profile-photo', requireAuth, async (_req, res) => {
  const rows = await query('SELECT photo_url FROM profile WHERE id = 1')
  const previous = rows[0]?.photo_url

  await query('UPDATE profile SET photo_url = NULL WHERE id = 1')

  if (previous?.startsWith('/uploads/')) {
    const oldPath = path.join(uploadsDir, path.basename(previous))
    fs.promises.unlink(oldPath).catch(() => {})
  }
  res.json({ ok: true })
})
