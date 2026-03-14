import { Router } from 'express'
import { db } from '../db/database.js'
import { createNotification } from './notifications.js'

const router = Router()

router.post('/', (req, res) => {
  const { requesterAttendeeId, targetAttendeeId, suggestedTime, note } = req.body || {}

  if (!requesterAttendeeId || !targetAttendeeId || !suggestedTime) {
    return res.status(400).json({
      error: 'requesterAttendeeId, targetAttendeeId, and suggestedTime are required',
    })
  }

  const requesterId = Number(requesterAttendeeId)
  const targetId = Number(targetAttendeeId)

  if (requesterId === targetId) {
    return res.status(400).json({ error: 'Cannot request a meetup with yourself' })
  }

  const requester = db.prepare('SELECT id FROM attendees WHERE id = ?').get(requesterId)
  const target = db.prepare('SELECT id FROM attendees WHERE id = ?').get(targetId)

  if (!requester || !target) {
    return res.status(404).json({ error: 'Attendee not found' })
  }

  const existing = db
    .prepare(
      'SELECT id FROM meetup_requests WHERE requester_attendee_id = ? AND target_attendee_id = ?'
    )
    .get(requesterId, targetId)

  if (existing) {
    return res.status(409).json({
      error: 'A meetup request to this person already exists',
      requestId: existing.id,
    })
  }

  const createdAt = new Date().toISOString()
  const result = db
    .prepare(
      `INSERT INTO meetup_requests (requester_attendee_id, target_attendee_id, suggested_time, note, status, created_at)
       VALUES (?, ?, ?, ?, 'pending', ?)`
    )
    .run(requesterId, targetId, String(suggestedTime).trim(), note ? String(note).trim() : null, createdAt)

  const row = db.prepare('SELECT * FROM meetup_requests WHERE id = ?').get(result.lastInsertRowid)
  const requesterName = db.prepare('SELECT full_name FROM attendees WHERE id = ?').get(requesterId)?.full_name
  const targetName = db.prepare('SELECT full_name FROM attendees WHERE id = ?').get(targetId)?.full_name
  createNotification(targetId, 'meetup_requested', `${requesterName || 'Someone'} requested a meetup with you`, 'person', requesterId)
  createNotification(requesterId, 'meetup_requested', `You requested a meetup with ${targetName || 'someone'}`, 'person', targetId)
  res.status(201).json(row)
})

router.get('/:attendeeId', (req, res) => {
  const attendeeId = Number(req.params.attendeeId)
  if (!attendeeId) {
    return res.status(400).json({ error: 'Invalid attendee ID' })
  }

  const rows = db
    .prepare(
      `SELECT m.*, 
        r.full_name AS requester_name, 
        t.full_name AS target_name
       FROM meetup_requests m
       JOIN attendees r ON m.requester_attendee_id = r.id
       JOIN attendees t ON m.target_attendee_id = t.id
       WHERE m.requester_attendee_id = ? OR m.target_attendee_id = ?
       ORDER BY m.created_at DESC`
    )
    .all(attendeeId, attendeeId)

  res.json(rows)
})

router.patch('/:id/status', (req, res) => {
  const id = Number(req.params.id)
  const { status } = req.body || {}

  if (!id || !status) {
    return res.status(400).json({ error: 'Request ID and status are required' })
  }

  const validStatuses = ['confirmed', 'declined']
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Status must be confirmed or declined' })
  }

  const row = db.prepare('SELECT * FROM meetup_requests WHERE id = ?').get(id)
  if (!row) {
    return res.status(404).json({ error: 'Meetup request not found' })
  }

  if (row.status !== 'pending') {
    return res.status(400).json({ error: 'Request has already been responded to' })
  }

  const targetAttendeeId = Number(req.body.targetAttendeeId)
  if (!targetAttendeeId || Number(row.target_attendee_id) !== targetAttendeeId) {
    return res.status(403).json({ error: 'Only the target attendee can respond to this request' })
  }

  db.prepare('UPDATE meetup_requests SET status = ? WHERE id = ?').run(status, id)
  const requesterName = db.prepare('SELECT full_name FROM attendees WHERE id = ?').get(row.requester_attendee_id)?.full_name
  const targetName = db.prepare('SELECT full_name FROM attendees WHERE id = ?').get(row.target_attendee_id)?.full_name
  if (status === 'confirmed') {
    createNotification(row.requester_attendee_id, 'meetup_confirmed', `${targetName || 'Someone'} accepted your meetup request`, 'person', row.target_attendee_id)
    createNotification(row.target_attendee_id, 'meetup_confirmed', `You accepted a meetup with ${requesterName || 'someone'}`, 'person', row.requester_attendee_id)
  } else if (status === 'declined') {
    createNotification(row.requester_attendee_id, 'meetup_declined', `${targetName || 'Someone'} declined your meetup request`, 'person', row.target_attendee_id)
  }
  const updated = db.prepare(
    `SELECT m.*, r.full_name AS requester_name, t.full_name AS target_name
     FROM meetup_requests m
     JOIN attendees r ON m.requester_attendee_id = r.id
     JOIN attendees t ON m.target_attendee_id = t.id
     WHERE m.id = ?`
  ).get(id)

  res.json(updated)
})

export default router
