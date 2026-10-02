/**
 * Piano lesson catalogue. To add a lesson, append an entry to `PIANO_LESSONS`
 * (and a topic to `PIANO_TOPICS` if needed) — routes, the generic course
 * catalogue, progress tracking, the journey screen and badges pick it up
 * automatically.
 */

export type LessonNote = {
  /** Scientific pitch name, e.g. "C4" */
  note: string
  /** Length in beats (1 = quarter note). Used for the basic rhythm score. */
  beats: number
}

export type PianoLesson = {
  id: string
  /** Topic within the piano course (see lib/piano/course.ts) */
  topicId: PianoTopicId
  number: number
  title: string
  /** One short line for children */
  tagline: string
  emoji: string
  /** Lowest/highest key drawn on the on-screen keyboard */
  keyboard: { from: string; to: string }
  /** Suggested tempo, used only for the example playback */
  tempoBpm: number
  notes: LessonNote[]
  /** Best note accuracy (%) needed to mark the lesson completed */
  goalAccuracy: number
  tips: string[]
}

export const PIANO_TOPICS = [
  { id: 'piano-first-notes', title: 'First Notes' },
  { id: 'piano-melodies', title: 'Simple Melodies' },
] as const

export type PianoTopicId = (typeof PIANO_TOPICS)[number]['id']

export const PIANO_LESSONS: PianoLesson[] = [
  {
    id: 'meet-the-notes',
    topicId: 'piano-first-notes',
    number: 1,
    title: 'Meet the Notes',
    tagline: 'Find C, D and E',
    emoji: '🐣',
    keyboard: { from: 'C4', to: 'C5' },
    tempoBpm: 60,
    notes: ['C4', 'D4', 'E4', 'D4', 'C4', 'E4', 'D4', 'C4'].map((note) => ({ note, beats: 1 })),
    goalAccuracy: 80,
    tips: ['Middle C is just left of the two black keys', 'Play one note at a time', 'Use a steady beat: 1, 2, 3, 4'],
  },
  {
    id: 'simple-melody',
    topicId: 'piano-melodies',
    number: 2,
    title: 'Play a Simple Melody',
    tagline: '“Mary Had a Little Lamb”',
    emoji: '🐑',
    keyboard: { from: 'C4', to: 'C5' },
    tempoBpm: 90,
    notes: [
      ['E4', 1], ['D4', 1], ['C4', 1], ['D4', 1],
      ['E4', 1], ['E4', 1], ['E4', 2],
      ['D4', 1], ['D4', 1], ['D4', 2],
      ['E4', 1], ['G4', 1], ['G4', 2],
    ].map(([note, beats]) => ({ note: note as string, beats: beats as number })),
    goalAccuracy: 80,
    tips: ['Lift your finger between the same notes (E E E)', 'Long notes get 2 beats', 'Go slowly — steady beats score best'],
  },
]

export function getLesson(id: string) {
  return PIANO_LESSONS.find((l) => l.id === id)
}

export function nextLesson(id: string) {
  const i = PIANO_LESSONS.findIndex((l) => l.id === id)
  return i >= 0 ? PIANO_LESSONS[i + 1] : undefined
}

/** Distinct note letters in a lesson, in order of first appearance. */
export function lessonNoteSet(lesson: PianoLesson) {
  return [...new Set(lesson.notes.map((n) => n.note))]
}
