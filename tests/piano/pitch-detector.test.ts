import { describe, expect, it } from 'vitest'
import { detectPitchYin, NoteTracker, rootMeanSquare, type NoteEvent } from '@/lib/piano/pitch-detector'
import { frequencyToMidi, midiToName, noteNameToMidi } from '@/lib/piano/notes'
import { renderNotes, SAMPLE_RATE } from '../helpers/synth'

/** Run audio through YIN + NoteTracker the same way PianoListener does (30 ms hops, 2048 window). */
function detectEvents(audio: Float32Array, noiseFloor = 0.003) {
  const tracker = new NoteTracker()
  tracker.setNoiseFloor(noiseFloor)
  const events: NoteEvent[] = []
  const hop = Math.round(0.03 * SAMPLE_RATE)
  for (let s = 0; s + 2048 < audio.length; s += hop) {
    const buf = audio.subarray(s, s + 2048)
    const rms = rootMeanSquare(buf)
    let midi: number | null = null
    let frequency: number | null = null
    if (rms >= tracker.gate) {
      const est = detectPitchYin(buf, SAMPLE_RATE)
      if (est && est.clarity > 0.8) {
        midi = frequencyToMidi(est.frequency).midi
        frequency = est.frequency
      }
    }
    const ev = tracker.process({ time: (s + 2048) / SAMPLE_RATE, rms, midi, frequency, cents: 0 })
    if (ev) events.push(ev)
  }
  return events
}

describe('detectPitchYin', () => {
  it('identifies single piano-like notes from A2 to C6', () => {
    const misses: string[] = []
    for (let m = noteNameToMidi('A2'); m <= noteNameToMidi('C6'); m++) {
      const buf = renderNotes([{ midi: m, start: 0, dur: 0.3 }], 0.3).slice(4800, 4800 + 2048)
      const est = detectPitchYin(buf, SAMPLE_RATE)
      if (!est || frequencyToMidi(est.frequency).midi !== m) misses.push(midiToName(m))
    }
    expect(misses).toEqual([])
  })

  it('returns null for silence and for pure noise', () => {
    expect(detectPitchYin(new Float32Array(2048), SAMPLE_RATE)).toBeNull()
    const noise = renderNotes([], 0.05, { noise: 0.2 }).slice(0, 2048)
    expect(detectPitchYin(noise, SAMPLE_RATE)).toBeNull()
  })
})

describe('NoteTracker', () => {
  it('emits one event per key press, including repeated notes', () => {
    const spb = 60 / 90
    const seq = ['E4', 'D4', 'C4', 'D4', 'E4', 'E4', 'E4']
    const notes = seq.map((n, i) => ({ midi: noteNameToMidi(n), start: 0.5 + i * spb, dur: spb * 0.95 }))
    const events = detectEvents(renderNotes(notes, 0.5 + seq.length * spb + 0.5))
    expect(events.map((e) => midiToName(e.midi))).toEqual(seq)
  })

  it('reports onset times close to the real key presses', () => {
    const notes = [0.5, 1.5, 2.5].map((start, i) => ({ midi: 60 + i * 2, start, dur: 0.9 }))
    const events = detectEvents(renderNotes(notes, 3.5))
    expect(events).toHaveLength(3)
    events.forEach((e, i) => expect(Math.abs(e.time - notes[i].start)).toBeLessThan(0.15))
  })

  it('does not re-trigger on a single ringing note', () => {
    const events = detectEvents(renderNotes([{ midi: 64, start: 0.2, dur: 2.5 }], 3))
    expect(events).toHaveLength(1)
  })

  it('ignores background noise below the gate', () => {
    expect(detectEvents(renderNotes([], 2, { noise: 0.004 }), 0.004)).toEqual([])
  })
})
