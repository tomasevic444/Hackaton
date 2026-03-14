import { db } from './database.js'
import { seedIfEmpty } from './seed.js'

export { db }

function ensureAttendeeAuthColumns() {
  const info = db.prepare("PRAGMA table_info(attendees)").all()
  const hasEmail = info.some((c) => c.name === 'email')
  const hasAccessCodeHash = info.some((c) => c.name === 'access_code_hash')
  if (!hasEmail) db.exec('ALTER TABLE attendees ADD COLUMN email TEXT')
  if (!hasAccessCodeHash) db.exec('ALTER TABLE attendees ADD COLUMN access_code_hash TEXT')
}

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      room TEXT NOT NULL,
      speaker TEXT NOT NULL,
      description TEXT NOT NULL,
      tags TEXT NOT NULL,
      is_networking INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS attendees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL,
      company TEXT NOT NULL,
      country TEXT NOT NULL,
      bio TEXT NOT NULL,
      interests TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      access_code_hash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      interests TEXT NOT NULL,
      goal TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meetup_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requester_attendee_id INTEGER NOT NULL,
      target_attendee_id INTEGER NOT NULL,
      suggested_time TEXT NOT NULL,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      FOREIGN KEY (requester_attendee_id) REFERENCES attendees(id),
      FOREIGN KEY (target_attendee_id) REFERENCES attendees(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attendee_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      related_item_type TEXT,
      related_item_id INTEGER,
      is_read INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (attendee_id) REFERENCES attendees(id)
    );
  `)

  ensureAttendeeAuthColumns()
  console.log('[DB] Initialized. Running seed check...')
  seedIfEmpty()
}
