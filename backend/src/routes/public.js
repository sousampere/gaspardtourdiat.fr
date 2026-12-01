import { Router } from 'express'

export const publicRouter = Router()

publicRouter.get('/content', async (_req, res, next) => {
  try {
    const { getSiteContent } = await import('../content.js')
    res.json(await getSiteContent())
  } catch (err) {
    next(err)
  }
})

// Full project (README included) for the reading panel.
publicRouter.get('/projects/:id', async (req, res, next) => {
  try {
    const { getProjectDetail } = await import('../content.js')
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Identifiant invalide.' })
    }
    const project = await getProjectDetail(id)
    if (!project) return res.status(404).json({ error: 'Projet introuvable.' })
    res.json(project)
  } catch (err) {
    next(err)
  }
})
