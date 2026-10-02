/**
 * On-device piano pitch detection using the Web Audio API.
 *
 * Pipeline:
 *   microphone → AnalyserNode (raw samples) → YIN pitch estimate per frame
 *   → NoteTracker (stability + onset detection) → discrete "note played" events
 *
 * Audio never leaves the browser: samples are analysed in memory and discarded.
 *
 * Limits (by design): this detects one note at a time (monophonic) and its
 * approximate timing. It cannot judge chords, dynamics, fingering, hand
 * position or expression.
 */

import { frequencyToMidi, midiToFrequency } from './notes'

// ---------------------------------------------------------------------------
// 1. YIN pitch estimation (de Cheveigné & Kawahara, 2002)
// ---------------------------------------------------------------------------

export type PitchEstimate = { frequency: number; clarity: number }

export function detectPitchYin(
  buf: Float32Array,
  sampleRate: number,
  { minFreq = 60, maxFreq = 2100, threshold = 0.15 } = {},
): PitchEstimate | null {
  const tauMin = Math.max(2, Math.floor(sampleRate / maxFreq))
  const tauMax = Math.min(Math.floor(sampleRate / minFreq), Math.floor(buf.length / 2))
  const windowSize = buf.length - tauMax
  if (tauMax <= tauMin || windowSize <= 0) return null

  // Difference function d(τ) and cumulative mean normalised difference d'(τ)
  const cmnd = new Float32Array(tauMax + 1)
  cmnd[0] = 1
  let runningSum = 0
  for (let tau = 1; tau <= tauMax; tau++) {
    let sum = 0
    for (let i = 0; i < windowSize; i++) {
      const delta = buf[i] - buf[i + tau]
      sum += delta * delta
    }
    runningSum += sum
    cmnd[tau] = runningSum === 0 ? 1 : (sum * tau) / runningSum
  }

  // First dip below the threshold, then walk down to its local minimum
  let tau = -1
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < threshold) {
      while (t + 1 <= tauMax && cmnd[t + 1] < cmnd[t]) t++
      tau = t
      break
    }
  }
  if (tau === -1) return null

  // Parabolic interpolation for sub-sample accuracy
  let better = tau
  if (tau > 1 && tau < tauMax) {
    const s0 = cmnd[tau - 1]
    const s1 = cmnd[tau]
    const s2 = cmnd[tau + 1]
    const denom = 2 * (2 * s1 - s2 - s0)
    if (denom !== 0) better = tau + (s2 - s0) / denom
  }

  return { frequency: sampleRate / better, clarity: 1 - cmnd[tau] }
}

export function rootMeanSquare(buf: Float32Array) {
  let sum = 0
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
  return Math.sqrt(sum / buf.length)
}

// ---------------------------------------------------------------------------
// 2. Turning frame-by-frame pitch into discrete note events
// ---------------------------------------------------------------------------

export type PitchFrame = {
  /** seconds */
  time: number
  rms: number
  midi: number | null
  frequency: number | null
  cents: number | null
}

export type NoteEvent = {
  midi: number
  frequency: number
  /** seconds, comparable with other events from the same listener */
  time: number
}

/**
 * Emits a NoteEvent when a pitch is held steadily for a few frames and is
 * either a new pitch or a fresh key strike (volume jump / gap of silence).
 * This lets repeated notes (E–E–E) count separately while ignoring the
 * long ringing tail of a single key press.
 */
export class NoteTracker {
  private noiseFloor = 0.004
  private candidatePc: number | null = null
  private candidateMidi = 0
  private candidateFreq = 0
  private candidateStart = 0
  private stableFrames = 0
  private lastEmittedPc: number | null = null
  private lastEmitTime = -Infinity
  private armed = true
  private recentRms: number[] = []

  constructor(
    private readonly opts = { minStableFrames: 3, onsetRatio: 1.5, minGapSeconds: 0.12 },
  ) {}

  setNoiseFloor(rms: number) {
    this.noiseFloor = Math.max(0.002, rms)
  }

  get gate() {
    return Math.max(0.008, this.noiseFloor * 3)
  }

  reset() {
    this.candidatePc = null
    this.stableFrames = 0
    this.lastEmittedPc = null
    this.armed = true
    this.recentRms = []
  }

  process(frame: PitchFrame): NoteEvent | null {
    const { rms } = frame
    const minRecent = this.recentRms.length ? Math.min(...this.recentRms) : 0
    this.recentRms.push(rms)
    if (this.recentRms.length > 4) this.recentRms.shift()

    if (rms < this.gate) {
      // Silence: the next note may be the same key played again
      this.armed = true
      this.candidatePc = null
      this.stableFrames = 0
      return null
    }

    // A clear volume jump means a new key strike
    if (minRecent > 0 && rms > minRecent * this.opts.onsetRatio) {
      this.armed = true
      this.candidatePc = null
      this.stableFrames = 0
    }

    if (frame.midi === null || frame.frequency === null) return null

    // Compare pitch classes so octave flicker on one note doesn't re-trigger
    const pc = ((frame.midi % 12) + 12) % 12
    if (pc === this.candidatePc) {
      this.stableFrames++
    } else {
      this.candidatePc = pc
      this.candidateMidi = frame.midi
      this.candidateFreq = frame.frequency
      this.candidateStart = frame.time
      this.stableFrames = 1
    }

    const isNew = this.armed || pc !== this.lastEmittedPc
    if (
      this.stableFrames >= this.opts.minStableFrames &&
      isNew &&
      frame.time - this.lastEmitTime >= this.opts.minGapSeconds
    ) {
      this.armed = false
      this.lastEmittedPc = pc
      this.lastEmitTime = frame.time
      return { midi: this.candidateMidi, frequency: this.candidateFreq, time: this.candidateStart }
    }
    return null
  }
}

// ---------------------------------------------------------------------------
// 3. Microphone listener (browser only)
// ---------------------------------------------------------------------------

export type MicErrorKind = 'unsupported' | 'insecure' | 'denied' | 'no-device' | 'unknown'

export class MicError extends Error {
  constructor(public readonly kind: MicErrorKind, message: string) {
    super(message)
  }
}

export type ListenerCallbacks = {
  onFrame?: (frame: PitchFrame) => void
  onNote?: (note: NoteEvent) => void
}

export class PianoListener {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private analyser: AnalyserNode | null = null
  private buffer: Float32Array<ArrayBuffer> | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private tracker = new NoteTracker()
  private ignoreUntil = 0
  private calibration: number[] | null = null

  /** Create the AudioContext synchronously inside a tap handler (required on iOS). */
  ensureContext() {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) throw new MicError('unsupported', 'Web Audio is not supported in this browser.')
      this.ctx = new Ctor()
    }
    void this.ctx.resume()
    return this.ctx
  }

  /** Ask for microphone permission and connect it. Call from a user gesture. */
  async open() {
    const ctx = this.ensureContext()
    if (!window.isSecureContext) {
      throw new MicError('insecure', 'The microphone only works on secure (https) pages.')
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new MicError('unsupported', 'This browser cannot use the microphone.')
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          // Voice-call processing distorts sustained musical tones — turn it off
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
    } catch (err) {
      const name = (err as DOMException)?.name
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        throw new MicError('denied', 'Microphone permission was not given.')
      }
      if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        throw new MicError('no-device', 'No microphone was found.')
      }
      throw new MicError('unknown', 'The microphone could not be started.')
    }
    await ctx.resume()
    const source = ctx.createMediaStreamSource(this.stream)
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 2048 // ~43 ms window at 48 kHz — enough for notes down to ~60 Hz
    source.connect(this.analyser)
    this.buffer = new Float32Array(this.analyser.fftSize)
  }

  /** Start analysing. Frames arrive ~every 30 ms. */
  start(callbacks: ListenerCallbacks) {
    if (!this.analyser || !this.buffer || !this.ctx) return
    this.stopLoop()
    this.tracker.reset()
    const analyser = this.analyser
    const buf = this.buffer
    const ctx = this.ctx
    this.timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf)
      const time = ctx.currentTime
      const rms = rootMeanSquare(buf)
      this.calibration?.push(rms)

      let midi: number | null = null
      let frequency: number | null = null
      let cents: number | null = null
      if (rms >= this.tracker.gate) {
        const est = detectPitchYin(buf, ctx.sampleRate)
        if (est && est.clarity > 0.8) {
          const n = frequencyToMidi(est.frequency)
          midi = n.midi
          cents = n.cents
          frequency = est.frequency
        }
      }
      const frame: PitchFrame = { time, rms, midi, frequency, cents }
      callbacks.onFrame?.(frame)

      const note = this.tracker.process(frame)
      if (note && time >= this.ignoreUntil) callbacks.onNote?.(note)
    }, 30)
  }

  /** Measure room noise (e.g. during the countdown) to set the volume gate. */
  beginCalibration() {
    this.calibration = []
  }

  endCalibration() {
    const samples = this.calibration ?? []
    this.calibration = null
    if (samples.length < 3) return
    const sorted = [...samples].sort((a, b) => a - b)
    this.tracker.setNoiseFloor(sorted[Math.floor(sorted.length * 0.6)])
  }

  get currentTime() {
    return this.ctx?.currentTime ?? performance.now() / 1000
  }

  /**
   * Play a soft example tone. While it plays (plus a short tail) detected
   * notes are ignored so the app doesn't "hear itself".
   */
  playTone(midi: number, seconds = 0.9) {
    const ctx = this.ensureContext()
    const now = ctx.currentTime
    this.ignoreUntil = now + seconds + 0.35
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
    gain.connect(ctx.destination)
    const freq = midiToFrequency(midi)
    for (const [type, mult, level] of [
      ['triangle', 1, 1],
      ['sine', 2, 0.25],
    ] as const) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.value = freq * mult
      g.gain.value = level
      osc.connect(g).connect(gain)
      osc.start(now)
      osc.stop(now + seconds + 0.05)
    }
  }

  private stopLoop() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  pause() {
    this.stopLoop()
  }

  close() {
    this.stopLoop()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = null
    this.analyser = null
    void this.ctx?.close().catch(() => {})
    this.ctx = null
  }
}
