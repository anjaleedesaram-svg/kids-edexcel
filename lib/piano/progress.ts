import type { ActivityProgress, Attempt, EarnedBadge } from '@/lib/domain/types'
import { activityProgress, bestMetric, latestMetric, practiceStreak, subjectProgress } from '@/lib/domain/progress'
import { pianoCourse, PIANO_SUBJECT_ID } from './course'
import { PIANO_LESSONS, type PianoLesson } from './lessons'

export { PIANO_SUBJECT_ID }

export type LessonProgress = ActivityProgress & {
  lesson: PianoLesson
  latestRhythm?: number
  bestRhythm?: number
}

/** Generic activity progress plus piano-specific rhythm figures. */
export function lessonProgress(attempts: Attempt[], lesson: PianoLesson): LessonProgress {
  const p = activityProgress(attempts, { id: lesson.id, completionPercent: lesson.goalAccuracy })
  return { ...p, lesson, latestRhythm: latestMetric(p, 'rhythm'), bestRhythm: bestMetric(p, 'rhythm') }
}

export function pianoOverview(attempts: Attempt[], now = new Date()) {
  const lessons = PIANO_LESSONS.map((l) => lessonProgress(attempts, l))
  const subject = subjectProgress(attempts, PIANO_SUBJECT_ID, [pianoCourse], now)
  return {
    lessons,
    subject,
    streak: subject.streakDays,
    totalAttempts: subject.attemptCount,
    totalMinutes: subject.totalMinutes,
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
  earned: (attempts: Attempt[]) => boolean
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

export function earnedBadgeIds(attempts: Attempt[]) {
  return PIANO_BADGES.filter((b) => b.earned(attempts)).map((b) => b.id)
}

/** Badge list with earned state; stored badges keep their original date. */
export function badgeStatus(attempts: Attempt[], stored: EarnedBadge[]) {
  const computed = new Set(earnedBadgeIds(attempts))
  return PIANO_BADGES.map((b) => {
    const saved = stored.find((x) => x.id === b.id)
    return { ...b, isEarned: computed.has(b.id) || !!saved, earnedAt: saved?.earnedAt }
  })
}
