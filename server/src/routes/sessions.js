import { Router } from 'express'
import { db } from '../db/database.js'

const router = Router()

router.get('/', (req, res) => {
  const sessions = db.prepare('SELECT * FROM sessions ORDER BY start_time').all()
  res.json(sessions)
})

router.get('/:id', (req, res) => {
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id)
  if (!session) return res.status(404).json({ error: 'Session not found' })
  res.json(session)
})

export default router
