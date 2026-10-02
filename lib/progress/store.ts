/**
 * Skill-agnostic practice progress store.
 *
 * Every skill (piano today; reading, singing, language later) records
 * `PracticeSession`s against an `activityId` (e.g. a lesson). Sessions are
 * saved in the browser's localStorage so nothing leaves the device. Swapping
 * this for a server/API later only requires reimplementing this file.
 */

export type InputMode = 'microphone' | 'touch'

export type PracticeSession = {
  id: string
  /** e.g. 'piano', 'reading' */
  skill: string
  /** e.g. a lesson id */
  activityId: string
  startedAt: string // ISO timestamp
  durationMs: number
  inputMode: InputMode
  /** 0–100 headline score for the activity (piano: note accuracy) */
  score: number
  /** Skill-specific numbers (piano: rhythm, correct, incorrect, missed, total) */
  metrics: Record<string, number>
}

export type EarnedBadge = { id: string; skill: string; earnedAt: string }

export type ProgressData = {
  version: 1
  sessions: PracticeSession[]
  badges: EarnedBadge[]
}

const STORAGE_KEY = 'piano-practice.progress.v1'
const EMPTY: ProgressData = { version: 1, sessions: [], badges: [] }

const listeners = new Set<() => void>()
let cachedRaw: string | null | undefined
let cachedData: ProgressData = EMPTY
/** Set when localStorage is unavailable; data then lives only in memory for this visit. */
let memoryOnly = false

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function parse(raw: string | null): ProgressData {
  if (!raw) return EMPTY
  try {
    const data = JSON.parse(raw) as Partial<ProgressData>
    return {
      version: 1,
      sessions: Array.isArray(data.sessions) ? data.sessions : [],
      badges: Array.isArray(data.badges) ? data.badges : [],
    }
  } catch {
    return EMPTY
  }
}

/** Snapshot for useSyncExternalStore — referentially stable until data changes. */
export function getProgress(): ProgressData {
  if (typeof window === 'undefined') return EMPTY
  if (memoryOnly) return cachedData
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedData = parse(raw)
  }
  return cachedData
}

export function getServerProgress(): ProgressData {
  return EMPTY
}

function write(data: ProgressData) {
  const raw = JSON.stringify(data)
  try {
    window.localStorage.setItem(STORAGE_KEY, raw)
  } catch {
    // Storage full or blocked (e.g. private mode) — keep in memory for this visit.
    memoryOnly = true
  }
  cachedRaw = raw
  cachedData = data
  listeners.forEach((l) => l())
}

export function subscribeProgress(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function addSession(session: Omit<PracticeSession, 'id'>): PracticeSession {
  const full: PracticeSession = {
    ...session,
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  }
  const current = getProgress()
  write({ ...current, sessions: [...current.sessions, full] })
  return full
}

export function awardBadges(skill: string, ids: string[]) {
  if (ids.length === 0) return
  const current = getProgress()
  const now = new Date().toISOString()
  const have = new Set(current.badges.map((b) => `${b.skill}:${b.id}`))
  const fresh = ids
    .filter((id) => !have.has(`${skill}:${id}`))
    .map((id) => ({ id, skill, earnedAt: now }))
  if (fresh.length) write({ ...current, badges: [...current.badges, ...fresh] })
}

export function resetSkill(skill: string) {
  const current = getProgress()
  write({
    ...current,
    sessions: current.sessions.filter((s) => s.skill !== skill),
    badges: current.badges.filter((b) => b.skill !== skill),
  })
}
