import type { EarnedBadge, PracticeSession } from '@/lib/progress/store'
import { practiceStreak, summarizeActivity, type ActivitySummary } from '@/lib/progress/summary'
import { PIANO_LESSONS, type PianoLesson } from './lessons'

export const PIANO_SKILL = 'piano'

export type LessonProgress = ActivitySummary & {
  lesson: PianoLesson
  completed: boolean
  latestRhythm?: number
  bestRhythm?: number
}

export function lessonProgress(sessions: PracticeSession[], lesson: PianoLesson): LessonProgress {
  const s = summarizeActivity(sessions, lesson.id)
  return {
    ...s,
    lesson,
    completed: s.bestScore >= lesson.goalAccuracy,
    latestRhythm: s.latestMetric('rhythm'),
    bestRhythm: s.bestMetric('rhythm'),
  }
}

export function pianoOverview(sessions: PracticeSession[]) {
  const lessons = PIANO_LESSONS.map((l) => lessonProgress(sessions, l))
  return {
    lessons,
    streak: practiceStreak(sessions),
    totalSessions: sessions.length,
    totalMinutes: Math.round(sessions.reduce((a, s) => a + s.durationMs, 0) / 60000),
    completedCount: lessons.filter((l) => l.completed).length,
  }
}

// ---------------------------------------------------------------------------
// Badges — personal milestones only, never comparisons with other children.
// ---------------------------------------------------------------------------

export type BadgeDef = {
  id: string
  emoji: string
  title: string
  /** How to earn it, phrased for children */
  hint: string
  earned: (sessions: PracticeSession[]) => boolean
}

export const PIANO_BADGES: BadgeDef[] = [
  {
    id: 'first-practice',
    emoji: '⭐',
    title: 'First Practice',
    hint: 'Finish your first practice',
    earned: (s) => s.length >= 1,
  },
  {
    id: 'note-explorer',
    emoji: '🎹',
    title: 'Note Explorer',
    hint: 'Complete “Meet the Notes”',
    earned: (s) => lessonProgress(s, PIANO_LESSONS[0]).completed,
  },
  {
    id: 'streak-3',
    emoji: '🔥',
    title: '3-Day Streak',
    hint: 'Practice 3 days in a row',
    earned: (s) => practiceStreak(s) >= 3,
  },
  {
    id: 'steady-beat',
    emoji: '🥁',
    title: 'Steady Beat',
    hint: 'Get 85% rhythm or more',
    earned: (s) => s.some((x) => (x.metrics.rhythm ?? 0) >= 85),
  },
  {
    id: 'perfect-round',
    emoji: '💯',
    title: 'Perfect Round',
    hint: 'Play every note right first time',
    earned: (s) => s.some((x) => x.metrics.total > 0 && x.metrics.firstTry === x.metrics.total),
  },
  {
    id: 'busy-fingers',
    emoji: '🎵',
    title: 'Busy Fingers',
    hint: 'Practice 10 times',
    earned: (s) => s.length >= 10,
  },
  {
    id: 'lesson-master',
    emoji: '🏆',
    title: 'Lesson Master',
    hint: 'Complete every lesson',
    earned: (s) => PIANO_LESSONS.every((l) => lessonProgress(s, l).completed),
  },
]

export function earnedBadgeIds(sessions: PracticeSession[]) {
  return PIANO_BADGES.filter((b) => b.earned(sessions)).map((b) => b.id)
}

/** Badge list with earned state; stored badges keep their original date. */
export function badgeStatus(sessions: PracticeSession[], stored: EarnedBadge[]) {
  const computed = new Set(earnedBadgeIds(sessions))
  return PIANO_BADGES.map((b) => {
    const saved = stored.find((x) => x.id === b.id)
    return { ...b, isEarned: computed.has(b.id) || !!saved, earnedAt: saved?.earnedAt }
  })
}
