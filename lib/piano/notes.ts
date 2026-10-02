/** Musical note helpers. Uses scientific pitch notation (middle C = C4 = MIDI 60). */

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export type PitchClass = (typeof NOTE_NAMES)[number]

const A4_FREQ = 440
const A4_MIDI = 69

/** Fractional MIDI number for a frequency (e.g. 261.6 Hz → ~60). */
export function frequencyToMidiFloat(freq: number) {
  return A4_MIDI + 12 * Math.log2(freq / A4_FREQ)
}

/** Nearest MIDI note and how far off it is in cents (−50…+50). */
export function frequencyToMidi(freq: number) {
  const exact = frequencyToMidiFloat(freq)
  const midi = Math.round(exact)
  return { midi, cents: Math.round((exact - midi) * 100) }
}

export function midiToFrequency(midi: number) {
  return A4_FREQ * 2 ** ((midi - A4_MIDI) / 12)
}

export function midiToPitchClass(midi: number): PitchClass {
  return NOTE_NAMES[((midi % 12) + 12) % 12]
}

/** 60 → "C4" */
export function midiToName(midi: number) {
  return `${midiToPitchClass(midi)}${Math.floor(midi / 12) - 1}`
}

/** "C4" → 60, "F#3" → 54 */
export function noteNameToMidi(name: string) {
  const m = /^([A-G]#?)(-?\d)$/.exec(name)
  if (!m) throw new Error(`Invalid note name: ${name}`)
  const pc = NOTE_NAMES.indexOf(m[1] as PitchClass)
  return (Number(m[2]) + 1) * 12 + pc
}

/** "C4" → "C" */
export function letterOf(name: string) {
  return name.replace(/-?\d+$/, '')
}

export function isBlackKey(midi: number) {
  return midiToPitchClass(midi).includes('#')
}

/**
 * Friendly per-note colours (same idea as colour-coded beginner piano
 * stickers), so children can match the card colour to the key.
 */
const NOTE_HUES: Record<string, number> = {
  C: 25, // red-orange
  D: 60, // orange
  E: 90, // yellow
  F: 145, // green
  G: 195, // teal
  A: 250, // blue
  B: 300, // purple
}

export function noteColor(name: string, variant: 'solid' | 'soft' | 'text' = 'solid') {
  const hue = NOTE_HUES[letterOf(name).charAt(0)] ?? 300
  if (variant === 'soft') return `oklch(0.95 0.05 ${hue})`
  if (variant === 'text') return `oklch(0.45 0.14 ${hue})`
  return `oklch(0.72 0.17 ${hue})`
}
