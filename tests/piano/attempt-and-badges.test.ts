import { describe, expect, it } from 'vitest'
import { buildPianoAttempt } from '@/lib/piano/attempt'
import { getLesson, PIANO_LESSONS } from '@/lib/piano/lessons'
import { noteNameToMidi } from '@/lib/piano/notes'
import { notePlayed, scorePractice, skipNote, startPractice } from '@/lib/piano/practice-engine'
import { badgeStatus, earnedBadgeIds, lessonProgress, pianoOverview } from '@/lib/piano/progress'
import { daysAgo, makeAttempt } from '../helpers/attempts'

const lesson = getLesson('meet-the-notes')!

function playLesson() {
  let s = startPractice(lesson, 100) // session clock starts at 100 s
  s = notePlayed(s, noteNameToMidi('C4'), 101)
  s = notePlayed(s, noteNameToMidi('E4'), 102) // wrong
  s = notePlayed(s, noteNameToMidi('D4'), 102.5)
  s = skipNote(s, 103)
  for (let i = 3; i < lesson.notes.length; i++) s = notePlayed(s, noteNameToMidi(lesson.notes[i].note), 100 + i + 1)
  return s
}

describe('buildPianoAttempt', () => {
  it('maps a practice to a generic attempt with one item per note', () => {
    const state = playLesson()
    const scores = scorePractice(state)
    const attempt = buildPianoAttempt({
      id: 'att', studentId: 'stu', lesson, state, scores, attemptNumber: 3,
      startedAt: new Date('2026-10-02T10:00:00.000Z'), durationMs: 9000, inputMode: 'microphone',
    })
    expect(attempt).toMatchObject({
      id: 'att', studentId: 'stu', subjectId: 'piano', courseId: 'piano-beginner', topicId: 'piano-first-notes',
      activityId: 'meet-the-notes', status: 'submitted', attemptNumber: 3, durationMs: 9000,
      submittedAt: '2026-10-02T10:00:09.000Z', score: 7, maxScore: 8, percent: scores.noteAccuracy, inputMode: 'microphone',
      metrics: { total: 8, correct: 7, firstTry: 6, incorrect: 1, missed: 1 },
    })
    expect(attempt.items).toHaveLength(8)
    expect(attempt.items[0]).toMatchObject({ itemKey: 'note-0', outcome: 'correct', marksAwarded: 1, incorrectTries: 0, expected: { note: 'C4', beats: 1 }, answeredAt: '2026-10-02T10:00:01.000Z' })
    expect(attempt.items[1]).toMatchObject({ outcome: 'correct', incorrectTries: 1 })
    expect(attempt.items[2]).toMatchObject({ outcome: 'unanswered', marksAwarded: 0 })
    expect(attempt.items[2].answeredAt).toBeUndefined()
  })

  it('omits rhythm when it cannot be measured', () => {
    let s = startPractice(lesson, 0)
    for (let i = 0; i < lesson.notes.length; i++) s = skipNote(s, i)
    const a = buildPianoAttempt({
      id: 'x', studentId: 's', lesson, state: s, scores: scorePractice(s), attemptNumber: 1,
      startedAt: new Date(), durationMs: 1, inputMode: 'touch',
    })
    expect(a.metrics.rhythm).toBeUndefined()
    expect(a.percent).toBe(0)
  })
})

describe('piano progress and badges', () => {
  it('completes a lesson at its goal accuracy and reports rhythm', () => {
    const p = lessonProgress([makeAttempt({ percent: 85, metrics: { rhythm: 70 } })], lesson)
    expect(p).toMatchObject({ completed: true, latestRhythm: 70, bestRhythm: 70, attemptCount: 1 })
  })

  it('builds the overview used by the journey and parent screens', () => {
    const o = pianoOverview([makeAttempt({ percent: 90, startedAt: daysAgo(0, new Date()) })])
    expect(o).toMatchObject({ totalAttempts: 1, completedCount: 1, streak: 1 })
    expect(o.lessons).toHaveLength(PIANO_LESSONS.length)
  })

  it('earns badges from attempts', () => {
    expect(earnedBadgeIds([])).toEqual([])
    const now = new Date()
    const attempts = [
      makeAttempt({ percent: 90, startedAt: daysAgo(0, now), metrics: { total: 8, firstTry: 8, rhythm: 90 } }),
      makeAttempt({ percent: 50, startedAt: daysAgo(1, now) }),
      makeAttempt({ percent: 50, startedAt: daysAgo(2, now) }),
    ]
    expect(earnedBadgeIds(attempts).sort()).toEqual(['first-practice', 'note-explorer', 'perfect-round', 'steady-beat', 'streak-3'])
    const melody = makeAttempt({ activityId: 'simple-melody', topicId: 'piano-melodies', percent: 85 })
    expect(earnedBadgeIds([...attempts, melody])).toContain('lesson-master')
  })

  it('keeps stored badges earned even if attempts were removed', () => {
    const status = badgeStatus([], [{ id: 'streak-3', subjectId: 'piano', earnedAt: '2026-01-01T00:00:00.000Z' }])
    expect(status.find((b) => b.id === 'streak-3')).toMatchObject({ isEarned: true, earnedAt: '2026-01-01T00:00:00.000Z' })
    expect(status.find((b) => b.id === 'first-practice')?.isEarned).toBe(false)
  })
})
