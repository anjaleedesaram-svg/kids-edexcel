'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Hand, Mic, SkipForward, Volume2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSubjectProgress } from '@/hooks/use-progress'
import type { InputMode } from '@/lib/domain/types'
import { addAttempt, awardBadges, getProgress, newId } from '@/lib/progress/store'
import { LOCAL_STUDENT } from '@/lib/students'
import { buildPianoAttempt } from '@/lib/piano/attempt'
import { lessonNoteSet, nextLesson, type PianoLesson } from '@/lib/piano/lessons'
import { letterOf, midiToName, noteColor, noteNameToMidi } from '@/lib/piano/notes'
import { MicError, PianoListener, type MicErrorKind, type PitchFrame } from '@/lib/piano/pitch-detector'
import {
  NOTE_TIMEOUT_SECONDS,
  notePlayed,
  scorePractice,
  skipNote,
  startPractice,
  type PracticeState,
} from '@/lib/piano/practice-engine'
import { earnedBadgeIds, lessonProgress, PIANO_SUBJECT_ID } from '@/lib/piano/progress'
import { pianoRoutes } from '@/lib/piano/routes'
import { KidCard } from '@/components/common/kid-ui'
import { NoteBubble } from './note-bubble'
import { PianoKeyboard, type KeyFlash } from './piano-keyboard'
import { PracticeResults, type PracticeOutcome } from './practice-results'

type Phase = 'ready' | 'requesting' | 'countdown' | 'playing' | 'results' | 'error'

const COUNTDOWN = ['3', '2', '1', 'Play!'] as const

export function PianoPractice({ lesson }: { lesson: PianoLesson }) {
  const { attempts } = useSubjectProgress(PIANO_SUBJECT_ID)
  const progress = lessonProgress(attempts, lesson)

  const [phase, setPhaseState] = useState<Phase>('ready')
  const [mode, setModeState] = useState<InputMode>('microphone')
  const [countdown, setCountdown] = useState(0)
  const [engine, setEngine] = useState<PracticeState>(() => startPractice(lesson, 0))
  const [flash, setFlash] = useState<KeyFlash | null>(null)
  const [level, setLevel] = useState(0)
  const [heard, setHeard] = useState<string | null>(null)
  const [error, setError] = useState<MicErrorKind | null>(null)
  const [outcome, setOutcome] = useState<PracticeOutcome | null>(null)

  const listenerRef = useRef<PianoListener | null>(null)
  const engineRef = useRef(engine)
  const phaseRef = useRef<Phase>(phase)
  const modeRef = useRef<InputMode>(mode)
  const startedAtRef = useRef<{ wall: Date; clock: number }>({ wall: new Date(), clock: 0 })
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null)

  // Audio callbacks run outside React, so they read phase/mode from refs kept in sync here
  const setPhase = (next: Phase) => {
    phaseRef.current = next
    setPhaseState(next)
  }
  const setMode = (next: InputMode) => {
    modeRef.current = next
    setModeState(next)
  }

  const listener = () => (listenerRef.current ??= new PianoListener())
  const clock = () => listenerRef.current?.currentTime ?? performance.now() / 1000

  const later = (fn: () => void, ms: number) => {
    timersRef.current.push(setTimeout(fn, ms))
  }

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }

  const releaseWakeLock = () => {
    void wakeLockRef.current?.release().catch(() => {})
    wakeLockRef.current = null
  }

  // Tidy up the microphone when leaving the page
  useEffect(
    () => () => {
      clearTimers()
      releaseWakeLock()
      listenerRef.current?.close()
    },
    [],
  )

  const finish = useCallback(
    (state: PracticeState) => {
      const scores = scorePractice(state)
      const before = getProgress()
      const pianoBefore = before.attempts.filter((a) => a.subjectId === PIANO_SUBJECT_ID)
      const lessonBefore = lessonProgress(pianoBefore, lesson)
      const badgesBefore = new Set([
        ...earnedBadgeIds(pianoBefore),
        ...before.badges.filter((b) => b.subjectId === PIANO_SUBJECT_ID).map((b) => b.id),
      ])

      addAttempt(
        buildPianoAttempt({
          id: newId(),
          studentId: LOCAL_STUDENT.id,
          lesson,
          state,
          scores,
          attemptNumber: lessonBefore.attemptCount + 1,
          startedAt: startedAtRef.current.wall,
          durationMs: Math.max(0, Math.round((clock() - startedAtRef.current.clock) * 1000)),
          inputMode: modeRef.current,
        }),
      )

      const pianoAfter = getProgress().attempts.filter((a) => a.subjectId === PIANO_SUBJECT_ID)
      const earnedNow = earnedBadgeIds(pianoAfter)
      awardBadges(PIANO_SUBJECT_ID, earnedNow)

      setOutcome({
        scores,
        results: state.results,
        attempts: lessonBefore.attemptCount + 1,
        previousBest: lessonBefore.attemptCount > 0 ? lessonBefore.bestPercent : null,
        previousLatest: lessonBefore.attemptCount > 0 ? lessonBefore.latestPercent : null,
        newBadges: earnedNow.filter((id) => !badgesBefore.has(id)),
      })

      listenerRef.current?.pause()
      releaseWakeLock()
      // Let the last "Great!" animation play before switching screens
      later(() => {
        listenerRef.current?.close()
        listenerRef.current = null
        setPhase('results')
      }, 900)
    },
    [lesson],
  )

  const apply = useCallback(
    (next: PracticeState) => {
      engineRef.current = next
      setEngine(next)
      if (next.done) finish(next)
    },
    [finish],
  )

  const handleNote = useCallback(
    (midi: number, time: number) => {
      if (phaseRef.current !== 'playing' || engineRef.current.done) return
      const prev = engineRef.current
      const next = notePlayed(prev, midi, time)
      const good = next.index > prev.index
      setFlash({ midi, kind: good ? 'good' : 'almost', id: Date.now() })
      apply(next)
    },
    [apply],
  )

  const handleFrame = useCallback((frame: PitchFrame) => {
    // Smooth, coarse values so React only re-renders when something visibly changes
    setLevel(Math.min(10, Math.round(Math.sqrt(frame.rms) * 40)))
    if (frame.midi !== null) setHeard(midiToName(frame.midi))
  }, [])

  // Clear the key flash shortly after it appears
  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 450)
    return () => clearTimeout(t)
  }, [flash])

  // Gently move on if a note isn't found for a while (counts as missed)
  useEffect(() => {
    if (phase !== 'playing' || engine.done) return
    const t = setTimeout(() => apply(skipNote(engineRef.current, clock())), NOTE_TIMEOUT_SECONDS * 1000)
    return () => clearTimeout(t)
  }, [phase, engine.index, engine.done, apply])

  function runCountdown(onDone: () => void) {
    setPhase('countdown')
    COUNTDOWN.forEach((_, i) => later(() => setCountdown(i), i * 850))
    later(onDone, COUNTDOWN.length * 850)
  }

  function beginPlaying() {
    const now = clock()
    startedAtRef.current = { wall: new Date(), clock: now }
    const fresh = startPractice(lesson, now)
    engineRef.current = fresh
    setEngine(fresh)
    setOutcome(null)
    setHeard(null)
    setPhase('playing')
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> }
    }
    nav.wakeLock
      ?.request('screen')
      .then((lock) => (wakeLockRef.current = lock))
      .catch(() => {})
  }

  async function startWithMicrophone() {
    clearTimers()
    setMode('microphone')
    setError(null)
    setPhase('requesting')
    const l = listener()
    try {
      l.ensureContext() // must happen synchronously inside the tap (iOS)
      await l.open()
    } catch (err) {
      l.close()
      listenerRef.current = null
      setError(err instanceof MicError ? err.kind : 'unknown')
      setPhase('error')
      return
    }
    l.beginCalibration()
    l.start({ onFrame: handleFrame, onNote: (n) => handleNote(n.midi, n.time) })
    runCountdown(() => {
      l.endCalibration()
      beginPlaying()
    })
  }

  function startWithTouch() {
    clearTimers()
    setMode('touch')
    setError(null)
    try {
      listener().ensureContext() // for the key sounds
    } catch {
      // Sound is optional in touch mode
    }
    runCountdown(beginPlaying)
  }

  function stop() {
    clearTimers()
    releaseWakeLock()
    listenerRef.current?.close()
    listenerRef.current = null
    setLevel(0)
    setPhase('ready')
  }

  function hearIt() {
    const target = engineRef.current.results[engineRef.current.index]
    if (!target) return
    try {
      listener().playTone(noteNameToMidi(target.expected))
    } catch {
      // No audio support — ignore
    }
  }

  function tapKey(midi: number) {
    try {
      listener().playTone(midi, 0.6)
    } catch {
      // Sound is optional
    }
    handleNote(midi, clock())
  }

  function playAgain() {
    if (mode === 'microphone') void startWithMicrophone()
    else startWithTouch()
  }

  // ---------------------------------------------------------------------------

  if (phase === 'results' && outcome) {
    return (
      <PracticeResults
        lesson={lesson}
        outcome={outcome}
        next={nextLesson(lesson.id)}
        onPlayAgain={playAgain}
      />
    )
  }

  if (phase === 'playing') {
    return (
      <PlayingView
        lesson={lesson}
        engine={engine}
        mode={mode}
        flash={flash}
        level={level}
        heard={heard}
        onStop={stop}
        onSkip={() => apply(skipNote(engineRef.current, clock()))}
        onHear={hearIt}
        onTapKey={tapKey}
      />
    )
  }

  return (
    <>
      <ReadyView
        lesson={lesson}
        attempts={progress.attemptCount}
        best={progress.attemptCount ? progress.bestPercent : null}
        onStartMic={startWithMicrophone}
        onStartTouch={startWithTouch}
        busy={phase === 'requesting' || phase === 'countdown'}
      />
      {phase === 'requesting' ? <RequestingOverlay /> : null}
      {phase === 'countdown' ? <CountdownOverlay step={countdown} mode={mode} /> : null}
      {phase === 'error' && error ? (
        <MicErrorDialog kind={error} onRetry={startWithMicrophone} onTouch={startWithTouch} onClose={() => setPhase('ready')} />
      ) : null}
    </>
  )
}

// -----------------------------------------------------------------------------
// Ready screen
// -----------------------------------------------------------------------------

function ReadyView({
  lesson,
  attempts,
  best,
  onStartMic,
  onStartTouch,
  busy,
}: {
  lesson: PianoLesson
  attempts: number
  best: number | null
  onStartMic: () => void
  onStartTouch: () => void
  busy: boolean
}) {
  return (
    <>
      <Link
        href={pianoRoutes.home}
        className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-2 font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ArrowLeft className="size-5" aria-hidden="true" /> Lessons
      </Link>

      <KidCard className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <span className="flex size-20 shrink-0 items-center justify-center rounded-3xl bg-piano-soft text-5xl" aria-hidden="true">
            {lesson.emoji}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold uppercase tracking-wider text-piano">Lesson {lesson.number}</p>
            <h1 className="text-3xl font-semibold leading-tight text-balance sm:text-4xl">{lesson.title}</h1>
            <p className="text-lg text-muted-foreground">{lesson.tagline}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Your notes</h2>
          <ol className="flex flex-wrap gap-2" aria-label="Notes to play, in order">
            {lesson.notes.map((n, i) => (
              <li key={i} className="flex flex-col items-center gap-1">
                <NoteBubble note={n.note} />
                {n.beats > 1 ? (
                  <span className="text-[11px] font-bold text-muted-foreground">{n.beats} beats</span>
                ) : null}
              </li>
            ))}
          </ol>
        </div>

        <PianoKeyboard from={lesson.keyboard.from} to={lesson.keyboard.to} highlight={lessonNoteSet(lesson)} />

        <ul className="grid gap-2 sm:grid-cols-3">
          {lesson.tips.map((tip, i) => (
            <li key={tip} className="flex items-start gap-2 rounded-2xl bg-muted/60 p-3 text-sm font-semibold">
              <span className="text-lg leading-none" aria-hidden="true">{['💡', '☝️', '🥁'][i % 3]}</span>
              {tip}
            </li>
          ))}
        </ul>

        <div className="flex flex-col items-stretch gap-3">
          <button
            type="button"
            onClick={onStartMic}
            disabled={busy}
            className="flex h-16 items-center justify-center gap-3 rounded-2xl bg-piano font-heading text-2xl font-semibold text-white shadow-[0_6px_0_oklch(0.42_0.17_300)] transition-all hover:brightness-105 active:translate-y-1 active:shadow-[0_2px_0_oklch(0.42_0.17_300)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50 disabled:opacity-60 sm:h-20"
          >
            <Mic className="size-7" aria-hidden="true" />
            Start Practice
          </button>
          <button
            type="button"
            onClick={onStartTouch}
            disabled={busy}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl font-bold text-piano transition-colors hover:bg-piano-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50 disabled:opacity-60"
          >
            <Hand className="size-5" aria-hidden="true" />
            No piano nearby? Tap the keys instead
          </button>
          <p className="text-center text-sm text-muted-foreground">
            {attempts > 0 ? (
              <>
                Practiced <span className="font-bold text-foreground">{attempts}</span>{' '}
                {attempts === 1 ? 'time' : 'times'} · Best <span className="font-bold text-foreground">{best}%</span>
              </>
            ) : (
              '🔒 Put your device near the piano. Sound stays on this device.'
            )}
          </p>
        </div>
      </KidCard>
    </>
  )
}

// -----------------------------------------------------------------------------
// Playing screen
// -----------------------------------------------------------------------------

function PlayingView({
  lesson,
  engine,
  mode,
  flash,
  level,
  heard,
  onStop,
  onSkip,
  onHear,
  onTapKey,
}: {
  lesson: PianoLesson
  engine: PracticeState
  mode: InputMode
  flash: KeyFlash | null
  level: number
  heard: string | null
  onStop: () => void
  onSkip: () => void
  onHear: () => void
  onTapKey: (midi: number) => void
}) {
  const current = engine.results[engine.index]
  const target = current?.expected ?? engine.results.at(-1)!.expected
  const letter = letterOf(target)
  const trackRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const el = trackRef.current?.children[engine.index] as HTMLElement | undefined
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [engine.index])

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-piano">Lesson {lesson.number}</p>
          <p className="truncate font-heading text-lg font-semibold">{lesson.title}</p>
        </div>
        <span className="rounded-full bg-piano-soft px-3 py-1 font-heading font-semibold tabular-nums text-piano">
          {Math.min(engine.index + 1, engine.results.length)} / {engine.results.length}
        </span>
        <button
          type="button"
          onClick={onStop}
          className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-border focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
          aria-label="Stop practice"
        >
          <X className="size-5" />
        </button>
      </div>

      <ol
        ref={trackRef}
        className="-mx-4 flex gap-2.5 overflow-x-auto px-6 py-3 [scrollbar-width:none]"
        aria-label="Practice progress"
      >
        {engine.results.map((r, i) => (
          <li key={i} className="shrink-0">
            <NoteBubble
              note={r.expected}
              size="sm"
              state={i === engine.index ? 'current' : r.outcome === 'pending' ? 'idle' : r.outcome}
              className={cn(i > engine.index && 'opacity-50')}
            />
            <span className="sr-only">
              {i === engine.index ? 'current note' : r.outcome === 'pending' ? 'coming up' : r.outcome}
            </span>
          </li>
        ))}
      </ol>

      <KidCard className="relative flex flex-col items-center gap-4 overflow-hidden py-6 text-center sm:py-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground">🎹 Play this note</p>
        <div
          key={engine.index}
          className="flex size-36 items-center justify-center rounded-full font-heading text-8xl font-semibold text-white shadow-[inset_0_-10px_0_rgb(0_0_0/0.12),0_10px_30px_-10px_var(--piano)] motion-safe:animate-pop-in sm:size-44 sm:text-9xl"
          style={{ background: noteColor(letter) }}
          aria-live="polite"
          aria-label={`Play ${letter}`}
        >
          {letter}
        </div>
        {current && current.beats > 1 ? (
          <span className="rounded-full bg-sunny-soft px-3 py-1 text-sm font-bold text-[oklch(0.45_0.12_70)]">
            Long note · hold for {current.beats} beats
          </span>
        ) : null}
        <FeedbackBubble engine={engine} mode={mode} />
      </KidCard>

      {mode === 'microphone' ? <ListeningMeter level={level} heard={heard} /> : null}

      <PianoKeyboard
        from={lesson.keyboard.from}
        to={lesson.keyboard.to}
        target={target}
        flash={flash}
        onPress={mode === 'touch' ? onTapKey : undefined}
      />

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onHear}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl border-2 bg-card font-bold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          <Volume2 className="size-5 text-piano" aria-hidden="true" /> Hear it
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl border-2 bg-card font-bold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          <SkipForward className="size-5 text-muted-foreground" aria-hidden="true" /> Skip
        </button>
      </div>
    </div>
  )
}

function FeedbackBubble({ engine, mode }: { engine: PracticeState; mode: InputMode }) {
  const f = engine.feedback
  let content: React.ReactNode
  let tone = 'bg-muted text-muted-foreground'
  if (!f) {
    content = mode === 'microphone' ? 'I’m listening… play when you’re ready!' : 'Tap the glowing key!'
  } else if (f.kind === 'great') {
    tone = 'bg-success/15 text-success'
    content = (
      <>
        <span aria-hidden="true">✓ </span>Great! {f.note}
      </>
    )
  } else if (f.kind === 'almost') {
    tone = 'bg-sunny-soft text-[oklch(0.45_0.12_70)]'
    content = (
      <>
        Almost! Try {f.expected} again.
        <span className="ml-1 text-sm font-semibold opacity-75">(I heard {letterOf(f.played)})</span>
      </>
    )
  } else {
    tone = 'bg-secondary text-secondary-foreground'
    content = 'Let’s try the next one!'
  }
  return (
    <p
      key={f?.id ?? 'idle'}
      role="status"
      className={cn(
        'min-h-12 rounded-full px-5 py-2.5 font-heading text-xl font-semibold motion-safe:animate-pop-in',
        tone,
        f?.kind === 'almost' && 'motion-safe:animate-wiggle',
      )}
    >
      {content}
    </p>
  )
}

function ListeningMeter({ level, heard }: { level: number; heard: string | null }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card/80 px-4 py-2.5 ring-1 ring-border">
      <span className="relative flex size-9 items-center justify-center rounded-full bg-piano-soft text-piano">
        <Mic className="size-5" aria-hidden="true" />
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-destructive motion-safe:animate-pulse" />
      </span>
      <div className="flex h-7 flex-1 items-end gap-1" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={cn('flex-1 rounded-sm transition-all duration-100', i < level ? 'bg-piano' : 'bg-muted')}
            style={{ height: `${30 + i * 7}%` }}
          />
        ))}
      </div>
      <span className="w-24 text-right text-sm font-bold text-muted-foreground tabular-nums">
        {heard ? `I hear ${heard}` : 'Listening…'}
      </span>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Overlays
// -----------------------------------------------------------------------------

function Overlay({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[oklch(0.3_0.12_290/0.82)] p-6 backdrop-blur-sm"
    >
      {children}
    </div>
  )
}

function RequestingOverlay() {
  return (
    <Overlay label="Microphone permission">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center text-white">
        <span className="flex size-24 items-center justify-center rounded-full bg-white/15 text-5xl motion-safe:animate-pulse" aria-hidden="true">
          🎤
        </span>
        <p className="font-heading text-3xl font-semibold">Can I listen?</p>
        <p className="text-lg text-white/85">Tap “Allow” so I can hear your piano. The sound stays on this device.</p>
      </div>
    </Overlay>
  )
}

function CountdownOverlay({ step, mode }: { step: number; mode: InputMode }) {
  const label = COUNTDOWN[step]
  const isGo = step === COUNTDOWN.length - 1
  return (
    <Overlay label="Get ready">
      <div className="flex flex-col items-center gap-6 text-center text-white">
        <span
          key={step}
          className={cn(
            'font-heading font-semibold leading-none drop-shadow-lg motion-safe:animate-countdown',
            isGo ? 'text-8xl text-sunny sm:text-9xl' : 'text-[10rem] sm:text-[12rem]',
          )}
          aria-live="assertive"
        >
          {label}
        </span>
        <p className="text-lg font-semibold text-white/80">
          {isGo ? 'Here we go!' : mode === 'microphone' ? 'Shh… hands ready on the keys' : 'Get your fingers ready'}
        </p>
      </div>
    </Overlay>
  )
}

const ERROR_COPY: Record<MicErrorKind, { emoji: string; title: string; body: string }> = {
  denied: {
    emoji: '🙉',
    title: 'I can’t hear you yet',
    body: 'Ask a grown-up to allow the microphone for this site in the browser settings, then try again.',
  },
  'no-device': {
    emoji: '🔌',
    title: 'No microphone found',
    body: 'Connect a microphone or try on a phone or tablet.',
  },
  insecure: {
    emoji: '🔒',
    title: 'The microphone needs a secure page',
    body: 'Open Piano Practice from its https:// address to use the microphone.',
  },
  unsupported: {
    emoji: '🧭',
    title: 'This browser can’t listen',
    body: 'Try the latest Safari, Chrome or Edge.',
  },
  unknown: {
    emoji: '🎧',
    title: 'The microphone didn’t start',
    body: 'Close other apps that might be using it, then try again.',
  },
}

function MicErrorDialog({
  kind,
  onRetry,
  onTouch,
  onClose,
}: {
  kind: MicErrorKind
  onRetry: () => void
  onTouch: () => void
  onClose: () => void
}) {
  const copy = ERROR_COPY[kind]
  return (
    <Overlay label={copy.title}>
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-[2rem] bg-card p-6 text-center shadow-xl">
        <span className="text-6xl" aria-hidden="true">{copy.emoji}</span>
        <h2 className="text-2xl font-semibold">{copy.title}</h2>
        <p className="text-muted-foreground text-pretty">{copy.body}</p>
        <div className="flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="h-14 rounded-2xl bg-piano font-heading text-xl font-semibold text-white shadow-[0_5px_0_oklch(0.42_0.17_300)] active:translate-y-1 active:shadow-none"
          >
            Try again
          </button>
          <button type="button" onClick={onTouch} className="h-12 rounded-2xl font-bold text-piano hover:bg-piano-soft">
            Tap the keys instead
          </button>
          <button type="button" onClick={onClose} className="h-10 text-sm font-semibold text-muted-foreground">
            Back
          </button>
        </div>
      </div>
    </Overlay>
  )
}
