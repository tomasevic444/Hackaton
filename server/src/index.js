import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import { existsSync } from 'fs'
import { initDb } from './db/init.js'
import healthRouter from './routes/health.js'
import sessionsRouter from './routes/sessions.js'
import attendeesRouter from './routes/attendees.js'
import userProfileRouter from './routes/userProfile.js'
import authRouter from './routes/auth.js'
import meetupRequestsRouter from './routes/meetupRequests.js'
import notificationsRouter from './routes/notifications.js'

initDb()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 4000
const clientBuild = path.resolve(__dirname, '../../client/dist')
const hasClientBuild = existsSync(path.join(clientBuild, 'index.html'))

app.use(cors())
app.use(express.json())

app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/meetup-requests', meetupRequestsRouter)
app.use('/api/notifications', notificationsRouter)
app.use('/api/sessions', sessionsRouter)
app.use('/api/attendees', attendeesRouter)
app.use('/api/user-profile', userProfileRouter)

if (hasClientBuild) {
  app.use(express.static(clientBuild))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next()
    res.sendFile(path.join(clientBuild, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
  if (hasClientBuild) console.log('Serving frontend from', clientBuild)
})
