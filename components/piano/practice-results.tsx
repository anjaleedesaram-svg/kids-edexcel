'use client'

import Link from 'next/link'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PianoLesson } from '@/lib/piano/lessons'
import { encouragement, type NoteResult, type PracticeScores } from '@/lib/piano/practice-engine'
import { PIANO_BADGES } from '@/lib/piano/progress'
import { pianoRoutes } from '@/lib/piano/routes'
import { BadgeTile } from './badges'
import { Confetti, KidCard, ProgressRing, Stars } from '@/components/common/kid-ui'
import { NoteBubble } from './note-bubble'

export type PracticeOutcome = {
  scores: PracticeScores
  results: NoteResult[]
  /** Practice attempts for this lesson, including this one */
  attempts: number
  previousBest: number | null
  previousLatest: number | null
  newBadges: string[]
}

export function PracticeResults({
  lesson,
  outcome,
  next,
  onPlayAgain,
}: {
  lesson: PianoLesson
  outcome: PracticeOutcome
  next?: PianoLesson
  onPlayAgain: () => void
}) {
  const { scores, results, attempts, previousBest, previousLatest, newBadges } = outcome
  const cheer = encouragement(scores, previousBest)
  const change = previousLatest !== null ? scores.noteAccuracy - previousLatest : null
  const badges = PIANO_BADGES.filter((b) => newBadges.includes(b.id))

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Confetti />

      <div className="flex flex-col items-center gap-2 pt-2 text-center">
        <span className="text-7xl motion-safe:animate-pop-in" aria-hidden="true">🎉</span>
        <h1 className="text-4xl font-semibold text-balance sm:text-5xl">{cheer.title}</h1>
        <p className="max-w-md text-lg text-muted-foreground text-pretty">{cheer.message}</p>
        {change !== null && change > 0 ? (
          <span className="mt-1 rounded-full bg-success/15 px-4 py-1.5 font-bold text-success motion-safe:animate-pop-in">
            📈 +{change}% since last time!
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <ResultTile label="Note Accuracy" className="col-span-2 sm:col-span-1">
          <div className="flex items-center gap-4">
            <ProgressRing value={scores.noteAccuracy} size={84} label="Note accuracy" className="text-xl" />
            <Stars percent={scores.noteAccuracy} size="lg" />
          </div>
        </ResultTile>

        <ResultTile label="Rhythm" className="col-span-2 sm:col-span-1">
          {scores.rhythm !== null ? (
            <div className="flex items-center gap-4">
              <ProgressRing value={scores.rhythm} size={84} color="var(--math)" label="Rhythm" className="text-xl" />
              <Stars percent={scores.rhythm} size="lg" />
            </div>
          ) : (
            <p className="text-sm font-semibold text-muted-foreground">
              Play a few notes in a row to get a rhythm score 🥁
            </p>
          )}
        </ResultTile>

        <ResultTile label="Correct Notes">
          <p className="font-heading text-4xl font-semibold tabular-nums">
            {scores.correct}
            <span className="text-2xl text-muted-foreground"> / {scores.total}</span>
          </p>
        </ResultTile>

        <ResultTile label="Practice Attempts">
          <p className="font-heading text-4xl font-semibold tabular-nums">{attempts}</p>
        </ResultTile>
      </div>

      <KidCard className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Your notes</h2>
        <ol className="flex flex-wrap gap-2" aria-label="Note by note">
          {results.map((r, i) => (
            <li key={i}>
              <NoteBubble note={r.expected} size="sm" state={r.outcome === 'pending' ? 'missed' : r.outcome} />
              <span className="sr-only">
                {r.outcome === 'correct' ? 'right first time' : r.outcome === 'retry' ? 'got it after trying' : 'skipped'}
              </span>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted-foreground">
          ✓ = you found it
          {scores.missed > 0 ? ' · faded = let’s practice these next time' : ''}
        </p>
      </KidCard>

      {badges.length > 0 ? (
        <KidCard className="flex flex-col gap-3 border-sunny/60 bg-sunny-soft">
          <h2 className="text-center text-2xl font-semibold">
            {badges.length === 1 ? 'You earned a badge!' : `You earned ${badges.length} badges!`}
          </h2>
          <ul className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
            {badges.map((b) => (
              <BadgeTile key={b.id} emoji={b.emoji} title={b.title} hint={b.hint} earned fresh />
            ))}
          </ul>
        </KidCard>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex h-16 items-center sm:flex-1 justify-center gap-2 rounded-2xl bg-piano font-heading text-xl font-semibold text-white shadow-[0_6px_0_oklch(0.42_0.17_300)] transition-all hover:brightness-105 active:translate-y-1 active:shadow-[0_2px_0_oklch(0.42_0.17_300)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          <RotateCcw className="size-5" aria-hidden="true" /> Play again
        </button>
        {next ? (
          <Link
            href={pianoRoutes.lesson(next.id)}
            className="flex h-16 items-center sm:flex-1 justify-center gap-2 rounded-2xl border-2 border-piano/30 bg-card font-heading text-xl font-semibold text-piano transition-colors hover:bg-piano-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
          >
            Next lesson <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <Link href={pianoRoutes.home} className="mx-auto rounded-full px-4 py-2 font-bold text-muted-foreground hover:bg-muted">
        Back to lessons
      </Link>

      <p className="text-center text-xs text-muted-foreground text-pretty">
        Piano Practice listens for which notes you play and when, for “{lesson.title}”. It can’t hear hand
        position, fingering or expression — that’s what your teacher is for!
      </p>
    </div>
  )
}

function ResultTile({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <KidCard className={cn('flex flex-col gap-2 p-4 sm:p-5', className)}>
      <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      {children}
    </KidCard>
  )
}
