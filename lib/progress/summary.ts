import type { PracticeSession } from './store'

/** Local calendar day key, e.g. "2026-10-02". */
export function dayKey(date: Date | string) {
  const d = typeof date === 'string' ? new Date(date) : date
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * Consecutive days practiced, ending today (or yesterday, so a streak isn't
 * "lost" until a full day is skipped).
 */
export function practiceStreak(sessions: PracticeSession[], now = new Date()) {
  const days = new Set(sessions.map((s) => dayKey(s.startedAt)))
  const cursor = new Date(now)
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export type ActivitySummary = {
  activityId: string
  sessions: PracticeSession[]
  practiceCount: number
  bestScore: number
  latestScore: number
  firstScore: number
  /** latest − first, in points */
  improvement: number
  lastPracticed: string | null
  /** Most recent value of a named metric (e.g. rhythm) */
  latestMetric: (name: string) => number | undefined
  bestMetric: (name: string) => number | undefined
}

export function summarizeActivity(all: PracticeSession[], activityId: string): ActivitySummary {
  const sessions = all
    .filter((s) => s.activityId === activityId)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  const scores = sessions.map((s) => s.score)
  const latest = sessions.at(-1)
  return {
    activityId,
    sessions,
    practiceCount: sessions.length,
    bestScore: scores.length ? Math.max(...scores) : 0,
    latestScore: latest?.score ?? 0,
    firstScore: sessions[0]?.score ?? 0,
    improvement: sessions.length > 1 ? (latest!.score - sessions[0].score) : 0,
    lastPracticed: latest?.startedAt ?? null,
    latestMetric: (name) => latest?.metrics[name],
    bestMetric: (name) => {
      const vals = sessions.map((s) => s.metrics[name]).filter((v): v is number => typeof v === 'number')
      return vals.length ? Math.max(...vals) : undefined
    },
  }
}

export function formatDay(iso: string | null, now = new Date()) {
  if (!iso) return 'Not yet'
  const key = dayKey(iso)
  if (key === dayKey(now)) return 'Today'
  const y = new Date(now)
  y.setDate(y.getDate() - 1)
  if (key === dayKey(y)) return 'Yesterday'
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
