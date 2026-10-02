import { midiToFrequency } from '@/lib/piano/notes'

export const SAMPLE_RATE = 48000

/** Piano-like tone: several partials (strong 2nd), fast attack, exponential decay, slight inharmonicity. */
export function renderNotes(
  notes: { midi: number; start: number; dur: number }[],
  totalSeconds: number,
  { noise = 0.003, seed = 1 } = {},
) {
  const out = new Float32Array(Math.ceil(totalSeconds * SAMPLE_RATE))
  for (const n of notes) {
    const f = midiToFrequency(n.midi)
    const s0 = Math.floor(n.start * SAMPLE_RATE)
    for (let i = 0; i < n.dur * SAMPLE_RATE && s0 + i < out.length; i++) {
      const t = i / SAMPLE_RATE
      const env = Math.min(1, t / 0.005) * Math.exp(-t * 2.5)
      let v = 0
      ;[1, 1.3, 0.6, 0.4, 0.2].forEach((a, k) => {
        v += a * Math.sin(2 * Math.PI * f * (k + 1) * (1 + 0.0004 * k * k) * t)
      })
      out[s0 + i] += 0.15 * env * v
    }
  }
  // Deterministic pseudo-random noise so tests are repeatable
  let x = seed
  for (let i = 0; i < out.length; i++) {
    x = (x * 1103515245 + 12345) % 2147483648
    out[i] += (x / 2147483648 - 0.5) * 2 * noise
  }
  return out
}
