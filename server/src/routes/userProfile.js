import { Router } from 'express'
import { db } from '../db/database.js'

const router = Router()

router.get('/', (req, res) => {
  const profile = db.prepare('SELECT * FROM user_profiles LIMIT 1').get()
  if (!profile) {
    return res.status(404).json({ error: 'No user profile found' })
  }
  res.json(profile)
})

export default router
