import crypto from 'crypto'
import { db } from './database.js'

function hashAccessCode(plain) {
  return crypto.createHash('sha256').update(plain.trim().toUpperCase()).digest('hex')
}

/*
 * Demo credentials (for dev/testing only - never returned by API):
 * alex@communityday.demo / PULSE-4821
 * maria@communityday.demo / NOVA-7514
 * ivan@communityday.demo / SYNC-3308
 * sophie@communityday.demo / FUSION-6192
 * david@communityday.demo / CORE-2847
 */
const attendees = [
  { full_name: 'Alex Chen', role: 'Product Manager', company: 'FiscalSoft', country: 'USA', bio: 'Product lead for fiscal compliance platform. Focused on POS integrations and user experience.', interests: 'POS integrations, regulation changes, networking', email: 'alex@communityday.demo', access_code_hash: hashAccessCode('PULSE-4821') },
  { full_name: 'Maria Kowalski', role: 'Compliance Lead', company: 'RetailCorp GmbH', country: 'Germany', bio: '10+ years in fiscal compliance across DACH region. Expert in regulatory updates.', interests: 'regulation, fiscal devices, audits', email: 'maria@communityday.demo', access_code_hash: hashAccessCode('NOVA-7514') },
  { full_name: 'Ivan Petrov', role: 'Solutions Consultant', company: 'Retail Advisors', country: 'Poland', bio: 'Helping retailers implement fiscal solutions across CEE. Strong focus on multi-country compliance.', interests: 'consulting, compliance, multi-country', email: 'ivan@communityday.demo', access_code_hash: hashAccessCode('SYNC-3308') },
  { full_name: 'Sophie Laurent', role: 'Retail Solutions Architect', company: 'Commerce Solutions', country: 'France', bio: 'Designing end-to-end retail tech stacks. Passionate about scalability and cloud.', interests: 'architecture, scalability, cloud, retail tech', email: 'sophie@communityday.demo', access_code_hash: hashAccessCode('FUSION-6192') },
  { full_name: 'David Park', role: 'POS Integration Specialist', company: 'TechRetail Inc', country: 'USA', bio: 'Building integrations for major retail chains. APIs and real-time sync specialist.', interests: 'APIs, POS systems, real-time sync, integrations', email: 'david@communityday.demo', access_code_hash: hashAccessCode('CORE-2847') },
]

function seedAttendees() {
  const insertAttendee = db.prepare(`
    INSERT INTO attendees (full_name, role, company, country, bio, interests, email, access_code_hash)
    VALUES (@full_name, @role, @company, @country, @bio, @interests, @email, @access_code_hash)
  `)
  for (const a of attendees) {
    insertAttendee.run(a)
  }
}

function clearAllData() {
  const tables = ['notifications', 'meetup_requests', 'user_profiles', 'attendees', 'sessions']
  for (const t of tables) {
    try {
      db.exec(`DELETE FROM ${t}`)
    } catch {
      // table may not exist in old DB
    }
  }
}

function isDbStale() {
  try {
    const sessionCount = db.prepare('SELECT COUNT(*) as c FROM sessions').get().c
    const attendeeCount = db.prepare('SELECT COUNT(*) as c FROM attendees').get().c
    if (sessionCount === 0 || attendeeCount === 0) return true
    const info = db.prepare("PRAGMA table_info(attendees)").all()
    const hasEmail = info.some((c) => c.name === 'email')
    const hasHash = info.some((c) => c.name === 'access_code_hash')
    if (!hasEmail || !hasHash) return true
    const hasInvalid = db.prepare('SELECT 1 FROM attendees WHERE email IS NULL OR access_code_hash IS NULL LIMIT 1').get()
    return !!hasInvalid
  } catch {
    return true
  }
}

export function seedIfEmpty() {
  if (isDbStale()) {
    console.log('[DB] Stale or empty database detected. Resetting and seeding...')
    clearAllData()
  } else {
    const sessionCount = db.prepare('SELECT COUNT(*) as c FROM sessions').get().c
    console.log(`[DB] Database OK (${sessionCount} sessions). Skipping seed.`)
    return
  }

  const sessions = [
    {
      title: 'Regulatory Updates in Fiscalization',
      start_time: '09:00',
      end_time: '10:00',
      room: 'Main Hall',
      speaker: 'Maria Kowalski',
      description: 'Overview of recent regulatory changes affecting fiscal devices across Europe. Key compliance deadlines and practical implementation tips.',
      tags: 'compliance, regulation, fiscalization',
      is_networking: 0,
    },
    {
      title: 'Future of POS Integrations',
      start_time: '10:15',
      end_time: '11:15',
      room: 'Room A',
      speaker: 'Thomas Weber',
      description: 'Modern approaches to POS integration: APIs, cloud sync, and real-time data flows. Best practices from leading retailers.',
      tags: 'POS, integration, retail',
      is_networking: 0,
    },
    {
      title: 'Multi-country Compliance Challenges',
      start_time: '11:30',
      end_time: '12:30',
      room: 'Room B',
      speaker: 'Elena Petrova',
      description: 'Managing fiscal compliance across multiple jurisdictions. Common pitfalls and how to scale your compliance strategy.',
      tags: 'compliance, multi-country, scaling',
      is_networking: 0,
    },
    {
      title: 'Retail Tech Trends',
      start_time: '14:00',
      end_time: '15:00',
      room: 'Main Hall',
      speaker: 'James Chen',
      description: 'Emerging technologies in retail: AI, IoT, and digital receipts. What to watch in the next 12 months.',
      tags: 'retail, technology, trends',
      is_networking: 0,
    },
    {
      title: 'Expert Consultation Session',
      start_time: '15:15',
      end_time: '16:15',
      room: 'Room A',
      speaker: 'Various Experts',
      description: 'One-on-one consultations with compliance and integration experts. Bring your questions and get tailored advice.',
      tags: 'consultation, Q&A, experts',
      is_networking: 0,
    },
    {
      title: 'Evening Networking Event',
      start_time: '18:00',
      end_time: '20:00',
      room: 'Lobby & Terrace',
      speaker: '—',
      description: 'Informal networking with fellow attendees, partners, and speakers. Drinks and light refreshments provided.',
      tags: 'networking, social',
      is_networking: 1,
    },
  ]

  const insertSession = db.prepare(`
    INSERT INTO sessions (title, start_time, end_time, room, speaker, description, tags, is_networking)
    VALUES (@title, @start_time, @end_time, @room, @speaker, @description, @tags, @is_networking)
  `)

  for (const s of sessions) {
    insertSession.run(s)
  }

  seedAttendees()

  const insertProfile = db.prepare(`
    INSERT INTO user_profiles (name, role, interests, goal)
    VALUES (@name, @role, @interests, @goal)
  `)

  insertProfile.run({
    name: 'Alex',
    role: 'Product Manager',
    interests: 'POS integrations, regulation changes, networking',
    goal: 'Find the most relevant talks and people',
  })

  // Demo meetup: Alex → Maria, confirmed (only when meetup_requests empty)
  const meetupCount = db.prepare('SELECT COUNT(*) as c FROM meetup_requests').get()
  if (meetupCount.c === 0) {
    const alexId = db.prepare('SELECT id FROM attendees WHERE email = ?').get('alex@communityday.demo')?.id
    const mariaId = db.prepare('SELECT id FROM attendees WHERE email = ?').get('maria@communityday.demo')?.id
    if (alexId && mariaId) {
      db.prepare(`
        INSERT INTO meetup_requests (requester_attendee_id, target_attendee_id, suggested_time, note, status, created_at)
        VALUES (?, ?, '17:45–18:00', 'Would love to discuss regulation updates', 'confirmed', datetime('now'))
      `).run(alexId, mariaId)
    }
  }

  console.log('[DB] Seed complete: sessions, attendees (with auth), user_profiles, meetup_requests.')
  console.log('[DB] Demo login: alex@communityday.demo / PULSE-4821')
}
