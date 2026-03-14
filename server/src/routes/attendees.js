import { Router } from 'express'
import { db } from '../db/database.js'

const router = Router()

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM attendees').all()
  const attendees = rows.map(({ access_code_hash, ...rest }) => rest)
  res.json(attendees)
})

router.get('/:id', (req, res) => {
  const rawId = req.params.id
  const id = rawId && !isNaN(Number(rawId)) ? Number(rawId) : rawId
  const attendee = db.prepare('SELECT * FROM attendees WHERE id = ?').get(id)
  if (!attendee) return res.status(404).json({ error: 'Attendee not found' })
  const { access_code_hash, ...safe } = attendee
  res.json(safe)
})

export default router
