/**
 * Subject-agnostic progress calculations. Everything is derived from
 * attempts, so the same functions work on localStorage data today and on
 * database rows later.
 */

import type {
  ActivityBase,
  ActivityProgress,
  Attempt,
  Course,
  ID,
  ISODateTime,
  SubjectProgress,
  Topic,
  TopicProgress,
} from './types'

/** 1–5 stars. Always at least one: showing up to practise deserves a star. */
export function starsFor(percent: number) {
  return Math.min(5, Math.max(1, Math.round(percent / 20)))
}

/** Local calendar day key, e.g. "2026-10-02". */
export function dayKey(date: Date | ISODateTime) {
  const d = typeof date === 'string' ? new Date(date) : date
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * Consecutive days with at least one attempt, ending today — or yesterday,
 * so a streak isn't "lost" until a whole day is skipped.
 */
export function practiceStreak(attempts: Pick<Attempt, 'startedAt'>[], now = new Date()) {
  const days = new Set(attempts.map((a) => dayKey(a.startedAt)))
  const cursor = new Date(now)
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function formatDay(iso: ISODateTime | null, now = new Date()) {
  if (!iso) return 'Not yet'
  const key = dayKey(iso)
  if (key === dayKey(now)) return 'Today'
  const y = new Date(now)
  y.setDate(y.getDate() - 1)
  if (key === dayKey(y)) return 'Yesterday'
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const byStart = (a: Attempt, b: Attempt) => a.startedAt.localeCompare(b.startedAt)

/** Only finished attempts count towards progress. */
export function finishedAttempts(attempts: Attempt[]) {
  return attempts.filter((a) => a.status === 'submitted' || a.status === 'timed_out')
}

export function activityProgress(
  all: Attempt[],
  activity: Pick<ActivityBase, 'id' | 'completionPercent'>,
): ActivityProgress {
  const attempts = finishedAttempts(all).filter((a) => a.activityId === activity.id).sort(byStart)
  const percents = attempts.map((a) => a.percent)
  const best = percents.length ? Math.max(...percents) : 0
  const latest = attempts.at(-1)
  return {
    activityId: activity.id,
    attempts,
    attemptCount: attempts.length,
    bestPercent: best,
    latestPercent: latest?.percent ?? 0,
    firstPercent: attempts[0]?.percent ?? 0,
    improvement: attempts.length > 1 ? latest!.percent - attempts[0].percent : 0,
    lastAttemptAt: latest?.startedAt ?? null,
    completed: attempts.length > 0 && best >= activity.completionPercent,
  }
}

/** Most recent / best value of an activity-specific metric (e.g. piano rhythm). */
export function latestMetric(progress: ActivityProgress, name: string): number | undefined {
  return progress.attempts.at(-1)?.metrics[name]
}

export function bestMetric(progress: ActivityProgress, name: string): number | undefined {
  const values = progress.attempts.map((a) => a.metrics[name]).filter((v): v is number => typeof v === 'number')
  return values.length ? Math.max(...values) : undefined
}

function latestOf(dates: (ISODateTime | null)[]) {
  return dates.reduce<ISODateTime | null>((acc, d) => (d && (!acc || d > acc) ? d : acc), null)
}

export function topicProgress(attempts: Attempt[], topic: Topic): TopicProgress {
  const acts = topic.activities.map((a) => activityProgress(attempts, a))
  return {
    topicId: topic.id,
    activityCount: acts.length,
    completedActivities: acts.filter((a) => a.completed).length,
    attemptCount: acts.reduce((n, a) => n + a.attemptCount, 0),
    mastery: acts.length ? acts.reduce((n, a) => n + a.bestPercent, 0) / acts.length / 100 : 0,
    lastAttemptAt: latestOf(acts.map((a) => a.lastAttemptAt)),
  }
}

export function subjectProgress(attempts: Attempt[], subjectId: ID, courses: Course[], now = new Date()): SubjectProgress {
  const mine = finishedAttempts(attempts).filter((a) => a.subjectId === subjectId)
  const topics = courses.filter((c) => c.subjectId === subjectId).flatMap((c) => c.topics)
  const tps = topics.map((t) => topicProgress(mine, t))
  const activityCount = tps.reduce((n, t) => n + t.activityCount, 0)
  return {
    subjectId,
    attemptCount: mine.length,
    totalMinutes: Math.round(mine.reduce((n, a) => n + a.durationMs, 0) / 60000),
    streakDays: practiceStreak(mine, now),
    lastAttemptAt: latestOf(mine.map((a) => a.startedAt)),
    activityCount,
    completedActivities: tps.reduce((n, t) => n + t.completedActivities, 0),
    mastery: activityCount
      ? tps.reduce((n, t) => n + t.mastery * t.activityCount, 0) / activityCount
      : 0,
  }
}

/**
 * Topics that need attention: practised enough to judge (≥ `minAttempts`)
 * but below the mastery threshold. Weakest first.
 */
export function weakTopics(progress: TopicProgress[], { threshold = 0.7, minAttempts = 2 } = {}) {
  return progress
    .filter((t) => t.attemptCount >= minAttempts && t.mastery < threshold)
    .sort((a, b) => a.mastery - b.mastery)
}
