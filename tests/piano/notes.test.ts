import { describe, expect, it } from 'vitest'
import {
  frequencyToMidi,
  isBlackKey,
  letterOf,
  midiToFrequency,
  midiToName,
  midiToPitchClass,
  noteNameToMidi,
} from '@/lib/piano/notes'

describe('notes', () => {
  it('converts between note names and MIDI numbers', () => {
    expect(noteNameToMidi('C4')).toBe(60)
    expect(noteNameToMidi('A4')).toBe(69)
    expect(noteNameToMidi('F#3')).toBe(54)
    expect(midiToName(60)).toBe('C4')
    expect(midiToName(61)).toBe('C#4')
    expect(midiToName(noteNameToMidi('G2'))).toBe('G2')
  })

  it('rejects invalid note names', () => {
    expect(() => noteNameToMidi('H4')).toThrow()
    expect(() => noteNameToMidi('C')).toThrow()
  })

  it('maps frequencies to the nearest note with cents offset', () => {
    expect(frequencyToMidi(440)).toEqual({ midi: 69, cents: 0 })
    expect(frequencyToMidi(261.63).midi).toBe(60)
    const sharp = frequencyToMidi(midiToFrequency(60) * 2 ** (20 / 1200))
    expect(sharp).toEqual({ midi: 60, cents: 20 })
    expect(frequencyToMidi(midiToFrequency(64) * 2 ** (-40 / 1200)).midi).toBe(64)
  })

  it('round-trips MIDI → frequency → MIDI across the piano range', () => {
    for (let m = 21; m <= 108; m++) expect(frequencyToMidi(midiToFrequency(m)).midi).toBe(m)
  })

  it('knows pitch classes, letters and black keys', () => {
    expect(midiToPitchClass(72)).toBe('C')
    expect(midiToPitchClass(-1)).toBe('B')
    expect(letterOf('C#4')).toBe('C#')
    expect(letterOf('E5')).toBe('E')
    expect(isBlackKey(61)).toBe(true)
    expect(isBlackKey(64)).toBe(false)
  })
})
