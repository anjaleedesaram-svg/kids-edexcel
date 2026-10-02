import { describe, expect, it } from 'vitest'
import {
  activityProgress,
  bestMetric,
  dayKey,
  formatDay,
  latestMetric,
  practiceStreak,
  starsFor,
  subjectProgress,
  topicProgress,
  weakTopics,
} from '@/lib/domain/progress'
import { pianoCourse } from '@/lib/piano/course'
import { daysAgo, makeAttempt } from '../helpers/attempts'

const NOW = new Date('2026-10-02T12:00:00')

describe('dates and streaks', () => {
  it('builds local day keys', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })

  it('counts consecutive days ending today', () => {
    const attempts = [0, 1, 2].map((d) => makeAttempt({ startedAt: daysAgo(d, NOW) }))
    expect(practiceStreak(attempts, NOW)).toBe(3)
  })

  it('keeps a streak alive until a whole day is missed', () => {
    const attempts = [1, 2].map((d) => makeAttempt({ startedAt: daysAgo(d, NOW) }))
    expect(practiceStreak(attempts, NOW)).toBe(2)
    expect(practiceStreak([makeAttempt({ startedAt: daysAgo(2, NOW) })], NOW)).toBe(0)
  })

  it('stops at a gap and counts several attempts on one day once', () => {
    const attempts = [0, 0, 1, 3].map((d) => makeAttempt({ startedAt: daysAgo(d, NOW) }))
    expect(practiceStreak(attempts, NOW)).toBe(2)
  })

  it('formats friendly days', () => {
    expect(formatDay(null, NOW)).toBe('Not yet')
    expect(formatDay(daysAgo(0, NOW), NOW)).toBe('Today')
    expect(formatDay(daysAgo(1, NOW), NOW)).toBe('Yesterday')
  })

  it('gives 1–5 stars', () => {
    expect(starsFor(0)).toBe(1)
    expect(starsFor(85)).toBe(4)
    expect(starsFor(100)).toBe(5)
  })
})

describe('activityProgress', () => {
  const activity = { id: 'meet-the-notes', completionPercent: 80 }

  it('summarises best, latest, first and improvement in time order', () => {
    const attempts = [
      makeAttempt({ startedAt: daysAgo(1), percent: 70, metrics: { rhythm: 60 } }),
      makeAttempt({ startedAt: daysAgo(3), percent: 50, metrics: { rhythm: 90 } }),
      makeAttempt({ startedAt: daysAgo(0), percent: 65 }),
      makeAttempt({ activityId: 'other', percent: 100 }),
    ]
    const p = activityProgress(attempts, activity)
    expect(p).toMatchObject({ attemptCount: 3, bestPercent: 70, latestPercent: 65, firstPercent: 50, improvement: 15, completed: false })
    expect(p.lastAttemptAt).toBe(daysAgo(0))
    expect(latestMetric(p, 'rhythm')).toBeUndefined()
    expect(bestMetric(p, 'rhythm')).toBe(90)
  })

  it('marks completion at the activity threshold and ignores unfinished attempts', () => {
    expect(activityProgress([makeAttempt({ percent: 80 })], activity).completed).toBe(true)
    const p = activityProgress([makeAttempt({ percent: 95, status: 'in_progress' })], activity)
    expect(p.attemptCount).toBe(0)
    expect(p.completed).toBe(false)
  })

  it('handles no attempts', () => {
    expect(activityProgress([], activity)).toMatchObject({
      attemptCount: 0, bestPercent: 0, latestPercent: 0, improvement: 0, lastAttemptAt: null, completed: false,
    })
  })
})

describe('topic and subject progress', () => {
  const [firstNotes, melodies] = pianoCourse.topics

  it('averages best results across a topic’s activities', () => {
    const attempts = [makeAttempt({ percent: 60 }), makeAttempt({ percent: 90 })]
    expect(topicProgress(attempts, firstNotes)).toMatchObject({ activityCount: 1, completedActivities: 1, attemptCount: 2, mastery: 0.9 })
    expect(topicProgress(attempts, melodies)).toMatchObject({ attemptCount: 0, mastery: 0, lastAttemptAt: null })
  })

  it('rolls up a subject across topics (unstarted activities count as 0)', () => {
    const attempts = [
      makeAttempt({ percent: 90, startedAt: daysAgo(0, NOW), durationMs: 90000 }),
      makeAttempt({ subjectId: 'mathematics', percent: 10 }),
    ]
    const p = subjectProgress(attempts, 'piano', [pianoCourse], NOW)
    expect(p).toMatchObject({ attemptCount: 1, totalMinutes: 2, streakDays: 1, activityCount: 2, completedActivities: 1 })
    expect(p.mastery).toBeCloseTo(0.45)
  })

  it('finds weak topics only when there is enough evidence', () => {
    const list = [
      { topicId: 'a', activityCount: 1, completedActivities: 0, attemptCount: 3, mastery: 0.4, lastAttemptAt: null },
      { topicId: 'b', activityCount: 1, completedActivities: 0, attemptCount: 1, mastery: 0.1, lastAttemptAt: null },
      { topicId: 'c', activityCount: 1, completedActivities: 1, attemptCount: 5, mastery: 0.9, lastAttemptAt: null },
      { topicId: 'd', activityCount: 1, completedActivities: 0, attemptCount: 2, mastery: 0.2, lastAttemptAt: null },
    ]
    expect(weakTopics(list).map((t) => t.topicId)).toEqual(['d', 'a'])
  })
})
