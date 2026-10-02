import type { Attempt } from '@/lib/domain/types'

let n = 0

/** Minimal valid attempt for tests; override what matters. */
export function makeAttempt(overrides: Partial<Attempt> = {}): Attempt {
  n++
  return {
    id: `a${n}`,
    studentId: 'local-student',
    subjectId: 'piano',
    courseId: 'piano-beginner',
    topicId: 'piano-first-notes',
    activityId: 'meet-the-notes',
    assessmentId: null,
    status: 'submitted',
    attemptNumber: 1,
    startedAt: '2026-10-01T17:00:00.000Z',
    submittedAt: '2026-10-01T17:01:00.000Z',
    durationMs: 60000,
    timeLimitMs: null,
    score: 8,
    maxScore: 8,
    percent: 100,
    items: [],
    metrics: {},
    ...overrides,
  }
}

/** ISO timestamp for local noon `daysAgo` days before `now`. */
export function daysAgo(days: number, now = new Date('2026-10-02T12:00:00')) {
  const d = new Date(now)
  d.setDate(d.getDate() - days)
  return d.toISOString()
}
