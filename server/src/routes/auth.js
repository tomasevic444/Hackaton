import { Router } from 'express'
import crypto from 'crypto'
import { db } from '../db/database.js'

const router = Router()

function hashAccessCode(plain) {
  return crypto.createHash('sha256').update(String(plain || '').trim().toUpperCase()).digest('hex')
}

router.post('/login', (req, res) => {
  const { email, accessCode } = req.body || {}
  const trimmedEmail = String(email || '').trim().toLowerCase()
  const code = accessCode

  if (!trimmedEmail || !code) {
    return res.status(400).json({ error: 'Email and access code are required' })
  }

  const row = db.prepare(
    'SELECT id, full_name, role, company, country, bio, interests, email, access_code_hash FROM attendees WHERE LOWER(email) = ?'
  ).get(trimmedEmail)

  if (!row) {
    return res.status(401).json({ error: 'Invalid email or access code' })
  }

  const providedHash = hashAccessCode(code)
  if (!row.access_code_hash || row.access_code_hash !== providedHash) {
    return res.status(401).json({ error: 'Invalid email or access code' })
  }

  const safeProfile = {
    id: row.id,
    full_name: row.full_name,
    role: row.role,
    company: row.company,
    country: row.country,
    bio: row.bio,
    interests: row.interests,
    email: row.email,
  }

  res.json({ attendee: safeProfile })
})

export default router
