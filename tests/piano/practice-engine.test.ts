import { describe, expect, it } from 'vitest'
import { getLesson } from '@/lib/piano/lessons'
import { noteNameToMidi } from '@/lib/piano/notes'
import {
  encouragement,
  isMatch,
  notePlayed,
  scorePractice,
  skipNote,
  starsFor,
  startPractice,
  type PracticeState,
} from '@/lib/piano/practice-engine'

const lesson1 = getLesson('meet-the-notes')!
const lesson2 = getLesson('simple-melody')!
const m = noteNameToMidi

/** Play every note of a lesson correctly, `secondsPerBeat` apart. */
function playPerfectly(state: PracticeState, notes: { note: string; beats: number }[], secondsPerBeat: number) {
  let t = 0
  for (const n of notes) {
    state = notePlayed(state, m(n.note), t)
    t += n.beats * secondsPerBeat
  }
  return state
}

describe('practice engine', () => {
  it('matches notes by letter in any octave', () => {
    expect(isMatch('C4', m('C4'))).toBe(true)
    expect(isMatch('C4', m('C5'))).toBe(true)
    expect(isMatch('C4', m('C#4'))).toBe(false)
    expect(isMatch('D4', m('E4'))).toBe(false)
  })

  it('advances on the right note with a "great" message', () => {
    const s = notePlayed(startPractice(lesson1, 0), m('C4'), 1)
    expect(s.index).toBe(1)
    expect(s.results[0]).toMatchObject({ outcome: 'correct', wrongTries: 0, hitAt: 1 })
    expect(s.feedback).toMatchObject({ kind: 'great', note: 'C' })
  })

  it('stays on the note after a wrong one and gives gentle feedback', () => {
    let s = notePlayed(startPractice(lesson1, 0), m('E4'), 1)
    expect(s.index).toBe(0)
    expect(s.feedback).toMatchObject({ kind: 'almost', expected: 'C', played: 'E4' })
    s = notePlayed(s, m('C4'), 2)
    expect(s.results[0]).toMatchObject({ outcome: 'retry', wrongTries: 1 })
  })

  it('marks skipped notes as missed and finishes at the end', () => {
    let s = startPractice(lesson1, 0)
    for (let i = 0; i < lesson1.notes.length; i++) s = skipNote(s, i)
    expect(s.done).toBe(true)
    expect(s.results.every((r) => r.outcome === 'missed')).toBe(true)
    expect(notePlayed(s, m('C4'), 99)).toBe(s) // no changes once done
  })

  it('scores a perfect, steady run at 100% accuracy and high rhythm', () => {
    const scores = scorePractice(playPerfectly(startPractice(lesson2, 0), lesson2.notes, 0.6))
    expect(scores).toMatchObject({ total: 13, correct: 13, firstTry: 13, incorrect: 0, missed: 0, noteAccuracy: 100 })
    expect(scores.rhythm).toBe(100)
    expect(scores.tempoBpm).toBe(100)
  })

  it('judges rhythm relative to the child’s own tempo', () => {
    const slow = scorePractice(playPerfectly(startPractice(lesson2, 0), lesson2.notes, 1.5))
    expect(slow.rhythm).toBe(100)
    expect(slow.tempoBpm).toBe(40)
  })

  it('lowers rhythm when long notes are rushed', () => {
    let s = startPractice(lesson2, 0)
    let t = 0
    for (const n of lesson2.notes) {
      s = notePlayed(s, m(n.note), t)
      t += 0.6 // every note one beat, ignoring the 2-beat notes
    }
    const scores = scorePractice(s)
    expect(scores.noteAccuracy).toBe(100)
    expect(scores.rhythm!).toBeLessThan(90)
  })

  it('applies the accuracy formula: right ÷ (total + ½ × wrong tries)', () => {
    let s = startPractice(lesson1, 0)
    s = notePlayed(s, m('C4'), 1)
    s = notePlayed(s, m('E4'), 2) // wrong
    s = notePlayed(s, m('D5'), 2.5) // right, other octave
    s = skipNote(s, 3) // missed
    for (let i = 3; i < lesson1.notes.length; i++) s = notePlayed(s, m(lesson1.notes[i].note), 3 + i)
    const scores = scorePractice(s)
    expect(scores).toMatchObject({ total: 8, correct: 7, firstTry: 6, incorrect: 1, missed: 1 })
    expect(scores.noteAccuracy).toBe(Math.round((100 * 7) / (8 + 0.5)))
  })

  it('has no rhythm score with fewer than two clean intervals', () => {
    let s = startPractice(lesson1, 0)
    s = notePlayed(s, m('C4'), 0)
    s = notePlayed(s, m('D4'), 1)
    for (let i = 2; i < lesson1.notes.length; i++) s = skipNote(s, i + 1)
    expect(scorePractice(s).rhythm).toBeNull()
  })

  it('always gives at least one star', () => {
    expect([0, 10, 30, 50, 70, 90, 100].map(starsFor)).toEqual([1, 1, 2, 3, 4, 5, 5])
  })

  it('uses encouraging messages', () => {
    const base = { total: 10, correct: 8, firstTry: 8, incorrect: 0, missed: 2, rhythm: null, tempoBpm: null }
    expect(encouragement({ ...base, noteAccuracy: 80 }, 90).message).toBe('Awesome work! You got 8 notes right!')
    expect(encouragement({ ...base, noteAccuracy: 60 }, null).message).toMatch(/one more time/)
    expect(encouragement({ ...base, noteAccuracy: 95 }, 90).title).toBe('New personal best!')
    expect(encouragement({ ...base, noteAccuracy: 20 }, null).title).toBe('Good start!')
  })
})
