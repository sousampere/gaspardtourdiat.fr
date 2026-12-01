import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { query } from '../db.js'
import { signToken, requireAuth } from '../middleware/auth.js'

export const authRouter = Router()

authRouter.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {}
    if (!username || !password) {
      return res.status(400).json({ error: 'Identifiant et mot de passe requis.' })
    }

    const rows = await query('SELECT * FROM admin_users WHERE username = ? LIMIT 1', [username])
    const user = rows[0]
    const valid = user && (await bcrypt.compare(password, user.password_hash))

    // Same message whether the user exists or not (avoid account enumeration).
    if (!valid) {
      return res.status(401).json({ error: 'Identifiants invalides.' })
    }

    res.json({ token: signToken(user), username: user.username })
  } catch (err) {
    next(err)
  }
})

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ username: req.user.username })
})
