/** Converts a finished piano practice into the generic Attempt model. */

import type { Attempt, AttemptItem, ID, InputMode, ItemOutcome } from '@/lib/domain/types'
import type { PianoLesson } from './lessons'
import { PIANO_COURSE_ID, PIANO_SUBJECT_ID } from './course'
import type { NoteOutcome, PracticeState, PracticeScores } from './practice-engine'

const OUTCOME: Record<NoteOutcome, ItemOutcome> = {
  correct: 'correct', // right first time
  retry: 'correct', // right after wrong tries (see incorrectTries)
  missed: 'unanswered', // skipped or timed out
  pending: 'unanswered',
}

export function buildPianoAttempt({
  id,
  studentId,
  lesson,
  state,
  scores,
  attemptNumber,
  startedAt,
  durationMs,
  inputMode,
}: {
  id: ID
  studentId: ID
  lesson: PianoLesson
  state: PracticeState
  scores: PracticeScores
  attemptNumber: number
  startedAt: Date
  durationMs: number
  inputMode: InputMode
}): Attempt {
  const items: AttemptItem[] = state.results.map((r, i) => ({
    position: i,
    itemKey: `note-${i}`,
    questionId: null,
    expected: { note: r.expected, beats: r.beats },
    outcome: OUTCOME[r.outcome],
    marksAwarded: r.outcome === 'correct' || r.outcome === 'retry' ? 1 : 0,
    maxMarks: 1,
    incorrectTries: r.wrongTries,
    ...(r.hitAt !== undefined
      ? { answeredAt: new Date(startedAt.getTime() + Math.max(0, r.hitAt - state.startedAt) * 1000).toISOString() }
      : {}),
  }))

  return {
    id,
    studentId,
    subjectId: PIANO_SUBJECT_ID,
    courseId: PIANO_COURSE_ID,
    topicId: lesson.topicId,
    activityId: lesson.id,
    assessmentId: null,
    status: 'submitted',
    attemptNumber,
    startedAt: startedAt.toISOString(),
    submittedAt: new Date(startedAt.getTime() + durationMs).toISOString(),
    durationMs,
    timeLimitMs: null,
    score: scores.correct,
    maxScore: scores.total,
    percent: scores.noteAccuracy,
    inputMode,
    items,
    metrics: {
      total: scores.total,
      correct: scores.correct,
      firstTry: scores.firstTry,
      incorrect: scores.incorrect,
      missed: scores.missed,
      ...(scores.rhythm !== null ? { rhythm: scores.rhythm } : {}),
      ...(scores.tempoBpm !== null ? { tempoBpm: scores.tempoBpm } : {}),
    },
  }
}
