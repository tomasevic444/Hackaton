import { Router } from 'express'
import { db } from '../db/database.js'

const router = Router()

export function createNotification(attendeeId, type, message, relatedItemType = null, relatedItemId = null) {
  const createdAt = new Date().toISOString()
  db.prepare(
    `INSERT INTO notifications (attendee_id, type, message, related_item_type, related_item_id, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  ).run(attendeeId, type, message, relatedItemType, relatedItemId, createdAt)
}

router.get('/:attendeeId', (req, res) => {
  const attendeeId = Number(req.params.attendeeId)
  if (!attendeeId) {
    return res.status(400).json({ error: 'Invalid attendee ID' })
  }

  const rows = db
    .prepare(
      `SELECT * FROM notifications WHERE attendee_id = ? ORDER BY created_at DESC LIMIT 30`
    )
    .all(attendeeId)

  res.json(rows)
})

router.post('/', (req, res) => {
  const { attendeeId, type, message, relatedItemType, relatedItemId } = req.body || {}

  if (!attendeeId || !type || !message) {
    return res.status(400).json({ error: 'attendeeId, type, and message are required' })
  }

  const aid = Number(attendeeId)
  const attendee = db.prepare('SELECT id FROM attendees WHERE id = ?').get(aid)
  if (!attendee) {
    return res.status(404).json({ error: 'Attendee not found' })
  }

  createNotification(aid, type, message, relatedItemType || null, relatedItemId || null)
  const row = db.prepare('SELECT * FROM notifications WHERE attendee_id = ? ORDER BY id DESC LIMIT 1').get(aid)
  res.status(201).json(row)
})

export default router
