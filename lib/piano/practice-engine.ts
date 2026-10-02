/**
 * Pure practice logic: follows the expected note sequence, reacts to played
 * notes and computes the end-of-session scores. No audio or React here, so
 * the same engine works with microphone input, on-screen key taps or tests.
 */

import type { PianoLesson } from './lessons'
import { letterOf, midiToName, midiToPitchClass } from './notes'

export type NoteOutcome = 'pending' | 'correct' | 'retry' | 'missed'

export type NoteResult = {
  expected: string
  beats: number
  outcome: NoteOutcome
  /** Wrong notes played while this note was the target */
  wrongTries: number
  /** Seconds (session clock) when the right note was played */
  hitAt?: number
}

export type Feedback =
  | { kind: 'great'; note: string; id: number }
  | { kind: 'almost'; expected: string; played: string; id: number }
  | { kind: 'skipped'; expected: string; id: number }

export type PracticeState = {
  index: number
  results: NoteResult[]
  /** Session clock time when the current target note became active */
  targetSince: number
  feedback: Feedback | null
  done: boolean
}

/** Seconds without the right note before gently moving on (counts as missed). */
export const NOTE_TIMEOUT_SECONDS = 15

let feedbackId = 0

export function startPractice(lesson: PianoLesson, now: number): PracticeState {
  return {
    index: 0,
    results: lesson.notes.map((n) => ({ expected: n.note, beats: n.beats, outcome: 'pending', wrongTries: 0 })),
    targetSince: now,
    feedback: null,
    done: false,
  }
}

/**
 * Notes are matched by letter (pitch class), not octave: young players often
 * use a different C, and microphones sometimes pick up a piano's overtone an
 * octave up. The detected octave is still shown to the child.
 */
export function isMatch(expected: string, playedMidi: number) {
  return letterOf(expected) === midiToPitchClass(playedMidi)
}

export function notePlayed(state: PracticeState, playedMidi: number, time: number): PracticeState {
  if (state.done) return state
  const current = state.results[state.index]
  if (isMatch(current.expected, playedMidi)) {
    const results = state.results.map((r, i) =>
      i === state.index ? { ...r, outcome: r.wrongTries === 0 ? 'correct' : 'retry', hitAt: time } as NoteResult : r,
    )
    const index = state.index + 1
    return {
      index,
      results,
      targetSince: time,
      feedback: { kind: 'great', note: letterOf(current.expected), id: ++feedbackId },
      done: index >= results.length,
    }
  }
  const results = state.results.map((r, i) => (i === state.index ? { ...r, wrongTries: r.wrongTries + 1 } : r))
  return {
    ...state,
    results,
    feedback: {
      kind: 'almost',
      expected: letterOf(current.expected),
      played: midiToName(playedMidi),
      id: ++feedbackId,
    },
  }
}

/** Skip the current note (button or timeout). */
export function skipNote(state: PracticeState, time: number): PracticeState {
  if (state.done) return state
  const current = state.results[state.index]
  const results = state.results.map((r, i) => (i === state.index ? { ...r, outcome: 'missed' as const } : r))
  const index = state.index + 1
  return {
    index,
    results,
    targetSince: time,
    feedback: { kind: 'skipped', expected: letterOf(current.expected), id: ++feedbackId },
    done: index >= results.length,
  }
}

export type PracticeScores = {
  total: number
  correct: number
  firstTry: number
  incorrect: number
  missed: number
  /** 0–100 */
  noteAccuracy: number
  /** 0–100, or null when there weren't enough consecutive notes to judge */
  rhythm: number | null
  /** The child's own average tempo, beats per minute */
  tempoBpm: number | null
}

/**
 * Note accuracy = right notes ÷ (all notes + ½ × wrong tries).
 *   Missed notes count fully; wrong tries count half, because a stray
 *   detection (or a child correcting themselves) shouldn't weigh as much as
 *   skipping a note.
 *
 * Rhythm compares the time between consecutive right notes with the written
 * note lengths. It is tempo-independent: we first measure the child's own
 * average beat, so slow-and-steady playing scores well. Intervals that
 * include a wrong try are ignored (searching for a key isn't a rhythm error).
 */
export function scorePractice(state: PracticeState): PracticeScores {
  const r = state.results
  const total = r.length
  const correct = r.filter((x) => x.outcome === 'correct' || x.outcome === 'retry').length
  const firstTry = r.filter((x) => x.outcome === 'correct').length
  const incorrect = r.reduce((a, x) => a + x.wrongTries, 0)
  const missed = r.filter((x) => x.outcome === 'missed').length
  const noteAccuracy = total === 0 ? 0 : Math.round((100 * correct) / (total + 0.5 * incorrect))

  const intervals: { seconds: number; beats: number }[] = []
  for (let i = 1; i < r.length; i++) {
    const prev = r[i - 1]
    const cur = r[i]
    if (prev.hitAt !== undefined && cur.hitAt !== undefined && cur.wrongTries === 0) {
      const seconds = cur.hitAt - prev.hitAt
      if (seconds > 0.05) intervals.push({ seconds, beats: prev.beats })
    }
  }

  let rhythm: number | null = null
  let tempoBpm: number | null = null
  if (intervals.length >= 2) {
    const perBeat = intervals.map((x) => x.seconds / x.beats).sort((a, b) => a - b)
    const beatSeconds = perBeat[Math.floor(perBeat.length / 2)] // median
    const maxError = Math.log2(1.6) // 60% too long/short → 0 for that interval
    const scores = intervals.map((x) => {
      const ratio = x.seconds / (x.beats * beatSeconds)
      return Math.max(0, 1 - Math.abs(Math.log2(ratio)) / maxError)
    })
    rhythm = Math.round((100 * scores.reduce((a, b) => a + b, 0)) / scores.length)
    tempoBpm = Math.round(60 / beatSeconds)
  }

  return { total, correct, firstTry, incorrect, missed, noteAccuracy, rhythm, tempoBpm }
}

/** 1–5 stars. Always at least one: showing up to practise deserves a star. */
export function starsFor(percent: number) {
  return Math.min(5, Math.max(1, Math.round(percent / 20)))
}

export function encouragement(scores: PracticeScores, previousBest: number | null) {
  const { correct, total, noteAccuracy } = scores
  if (previousBest !== null && noteAccuracy > previousBest) {
    return { title: 'New personal best!', message: `You beat your best score. You got ${correct} notes right!` }
  }
  if (noteAccuracy >= 90) return { title: 'Superstar practice!', message: `Wow! ${correct} out of ${total} notes right!` }
  if (noteAccuracy >= 75) return { title: 'Great practice!', message: `Awesome work! You got ${correct} notes right!` }
  if (noteAccuracy >= 50) {
    return { title: 'Nice practice!', message: `You're getting better! Practice this lesson one more time.` }
  }
  return { title: 'Good start!', message: 'Every practice helps your fingers learn. Let’s try it again!' }
}
