/**
 * Local progress store (browser localStorage) holding generic `Attempt`s and
 * earned badges for every subject. Nothing leaves the device.
 *
 * Later phases put a server API behind this same interface (write locally
 * first, then sync), so UI code doesn't need to change.
 *
 * Storage history:
 *   v1  key 'piano-practice.progress.v1'  piano "sessions" (no per-note detail)
 *   v2  key 'learning.progress.v2'        generic attempts — v1 data is
 *       converted automatically on first read; the v1 key is left untouched.
 */

import { getActivity } from '@/lib/catalog'
import type { Attempt, EarnedBadge, ID, InputMode } from '@/lib/domain/types'
import { LOCAL_STUDENT } from '@/lib/students'

export type ProgressData = {
  version: 2
  attempts: Attempt[]
  badges: EarnedBadge[]
}

export const STORAGE_KEY = 'learning.progress.v2'
export const LEGACY_STORAGE_KEY = 'piano-practice.progress.v1'

const EMPTY: ProgressData = { version: 2, attempts: [], badges: [] }

const listeners = new Set<() => void>()
let cachedRaw: string | null | undefined
let cachedData: ProgressData = EMPTY
/** Set when localStorage is unavailable; data then lives only in memory for this visit. */
let memoryOnly = false

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function parseV2(raw: string): ProgressData {
  try {
    const data = JSON.parse(raw) as Partial<ProgressData>
    return {
      version: 2,
      attempts: Array.isArray(data.attempts) ? data.attempts : [],
      badges: Array.isArray(data.badges) ? data.badges : [],
    }
  } catch {
    return EMPTY
  }
}

// ---------------------------------------------------------------------------
// v1 → v2 migration
// ---------------------------------------------------------------------------

type LegacySession = {
  id: string
  skill: string
  activityId: string
  startedAt: string
  durationMs: number
  inputMode: InputMode
  score: number
  metrics: Record<string, number>
}

type LegacyBadge = { id: string; skill: string; earnedAt: string }

export function migrateV1(raw: string): ProgressData {
  let data: { sessions?: LegacySession[]; badges?: LegacyBadge[] }
  try {
    data = JSON.parse(raw)
  } catch {
    return EMPTY
  }
  const sessions = (Array.isArray(data.sessions) ? data.sessions : [])
    .filter((s) => s && typeof s.activityId === 'string' && typeof s.startedAt === 'string')
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  const counts = new Map<string, number>()
  const attempts = sessions.map((s): Attempt => {
    const activity = getActivity(s.activityId)
    const n = (counts.get(s.activityId) ?? 0) + 1
    counts.set(s.activityId, n)
    const metrics = s.metrics ?? {}
    return {
      id: s.id,
      studentId: LOCAL_STUDENT.id,
      subjectId: activity?.subjectId ?? s.skill,
      courseId: activity?.courseId ?? '',
      topicId: activity?.topicId ?? '',
      activityId: s.activityId,
      assessmentId: null,
      status: 'submitted',
      attemptNumber: n,
      startedAt: s.startedAt,
      submittedAt: new Date(new Date(s.startedAt).getTime() + (s.durationMs ?? 0)).toISOString(),
      durationMs: s.durationMs ?? 0,
      timeLimitMs: null,
      score: metrics.correct ?? s.score,
      maxScore: metrics.total ?? 100,
      percent: s.score,
      inputMode: s.inputMode,
      items: [], // v1 did not keep note-by-note detail
      metrics,
    }
  })
  const badges = (Array.isArray(data.badges) ? data.badges : []).map((b) => ({
    id: b.id,
    subjectId: b.skill,
    earnedAt: b.earnedAt,
  }))
  return { version: 2, attempts, badges }
}

// ---------------------------------------------------------------------------
// Store API (shaped for React's useSyncExternalStore)
// ---------------------------------------------------------------------------

function readSnapshotRaw(): string | null {
  const v2 = read(STORAGE_KEY)
  if (v2 !== null) return `2:${v2}`
  const v1 = read(LEGACY_STORAGE_KEY)
  return v1 !== null ? `1:${v1}` : null
}

/** Snapshot — referentially stable until the data changes. */
export function getProgress(): ProgressData {
  if (typeof window === 'undefined') return EMPTY
  if (memoryOnly) return cachedData
  const raw = readSnapshotRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedData = raw === null ? EMPTY : raw.startsWith('2:') ? parseV2(raw.slice(2)) : migrateV1(raw.slice(2))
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
  cachedRaw = `2:${raw}`
  cachedData = data
  listeners.forEach((l) => l())
}

export function subscribeProgress(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === LEGACY_STORAGE_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Save a finished attempt. Saving the same id twice is a no-op. */
export function addAttempt(attempt: Attempt): Attempt {
  const current = getProgress()
  if (current.attempts.some((a) => a.id === attempt.id)) return attempt
  write({ ...current, attempts: [...current.attempts, attempt] })
  return attempt
}

export function awardBadges(subjectId: ID, ids: ID[]) {
  if (ids.length === 0) return
  const current = getProgress()
  const now = new Date().toISOString()
  const have = new Set(current.badges.map((b) => `${b.subjectId}:${b.id}`))
  const fresh = ids
    .filter((id) => !have.has(`${subjectId}:${id}`))
    .map((id) => ({ id, subjectId, earnedAt: now }))
  if (fresh.length) write({ ...current, badges: [...current.badges, ...fresh] })
}

export function resetSubject(subjectId: ID) {
  const current = getProgress()
  write({
    ...current,
    attempts: current.attempts.filter((a) => a.subjectId !== subjectId),
    badges: current.badges.filter((b) => b.subjectId !== subjectId),
  })
}

/** Test helper: forget cached state between tests. */
export function __resetStoreForTests() {
  cachedRaw = undefined
  cachedData = EMPTY
  memoryOnly = false
  listeners.clear()
}
