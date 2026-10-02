'use client'

import Link from 'next/link'
import { ChevronRight, Play } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSubjectProgress } from '@/hooks/use-progress'
import { lessonNoteSet } from '@/lib/piano/lessons'
import { badgeStatus, pianoOverview, PIANO_SUBJECT_ID, type LessonProgress } from '@/lib/piano/progress'
import { pianoRoutes } from '@/lib/piano/routes'
import { LOCAL_STUDENT } from '@/lib/students'
import { BadgeShelf } from './badges'
import { FloatingNotes, KeysStrip, KidCard, ProgressRing } from '@/components/common/kid-ui'
import { NoteBubble } from './note-bubble'

export function PianoHome() {
  const { attempts, badges } = useSubjectProgress(PIANO_SUBJECT_ID)
  const overview = pianoOverview(attempts)
  const earnedBadges = badgeStatus(attempts, badges).filter((b) => b.isEarned).length

  return (
    <>
      <PianoHero
        streak={overview.streak}
        totalSessions={overview.totalAttempts}
        badges={earnedBadges}
      />

      <section aria-labelledby="lessons-heading" className="flex flex-col gap-4">
        <h2 id="lessons-heading" className="text-2xl font-semibold sm:text-3xl">
          Pick a lesson
        </h2>
        <ul className="grid gap-5 md:grid-cols-2">
          {overview.lessons.map((p) => (
            <LessonCard key={p.lesson.id} progress={p} />
          ))}
          <li className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-[1.75rem] border-2 border-dashed border-piano/25 p-6 text-center text-muted-foreground">
            <span className="text-4xl" aria-hidden="true">🎁</span>
            <p className="font-heading text-lg font-semibold">More lessons coming soon!</p>
          </li>
        </ul>
      </section>

      <KidCard aria-labelledby="home-badges-heading" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="home-badges-heading" className="text-2xl font-semibold">
            My badges
          </h2>
          <Link
            href={pianoRoutes.journey}
            className="inline-flex items-center gap-1 rounded-full bg-piano-soft px-4 py-2 text-sm font-bold text-piano transition-colors hover:bg-piano/15"
          >
            My journey <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <BadgeShelf limit={4} />
      </KidCard>

      <PrivacyNote />
    </>
  )
}

function PianoHero({ streak, totalSessions, badges }: { streak: number; totalSessions: number; badges: number }) {
  return (
    <section
      aria-labelledby="piano-hero-heading"
      className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,var(--piano),oklch(0.52_0.19_268))] text-white shadow-[0_8px_0_oklch(0.4_0.16_290)]"
    >
      <FloatingNotes />
      <div className="relative flex flex-col gap-4 px-5 pt-6 pb-5 sm:px-8 sm:pt-8">
        <p className="text-sm font-bold uppercase tracking-wider text-white/75">Piano Practice</p>
        <h1 id="piano-hero-heading" className="text-3xl font-semibold text-balance sm:text-5xl">
          Hi {LOCAL_STUDENT.displayName}! Ready to play? 🎹
        </h1>
        <ul className="flex flex-wrap gap-2">
          <HeroChip emoji="🔥" value={streak} label="day streak" />
          <HeroChip emoji="🎵" value={totalSessions} label={totalSessions === 1 ? 'practice' : 'practices'} />
          <HeroChip emoji="🏅" value={badges} label={badges === 1 ? 'badge' : 'badges'} />
        </ul>
      </div>
      <KeysStrip className="h-12 sm:h-14" />
    </section>
  )
}

function HeroChip({ emoji, value, label }: { emoji: string; value: number; label: string }) {
  return (
    <li className="flex items-center gap-2 rounded-full bg-white/18 px-4 py-2 font-bold backdrop-blur">
      <span className="text-xl" aria-hidden="true">{emoji}</span>
      <span className="font-heading text-xl tabular-nums">{value}</span>
      <span className="text-sm text-white/85">{label}</span>
    </li>
  )
}

function LessonCard({ progress }: { progress: LessonProgress }) {
  const { lesson, completed, attemptCount: practiceCount, bestPercent: bestScore } = progress
  const notes = lessonNoteSet(lesson)
  const status = completed
    ? { text: '⭐ Completed', cls: 'bg-sunny-soft text-[oklch(0.45_0.12_70)]' }
    : practiceCount > 0
      ? { text: 'Keep practicing!', cls: 'bg-piano-soft text-piano' }
      : { text: '✨ New', cls: 'bg-math-soft text-math' }

  return (
    <li>
      <KidCard className="flex h-full flex-col gap-4 transition-transform hover:-translate-y-0.5">
        <div className="flex items-start gap-4">
          <span
            className="flex size-16 shrink-0 items-center justify-center rounded-3xl bg-piano-soft text-4xl sm:size-20 sm:text-5xl"
            aria-hidden="true"
          >
            {lesson.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-piano">Lesson {lesson.number}</p>
            <h3 className="text-xl font-semibold leading-tight sm:text-2xl">{lesson.title}</h3>
            <p className="mt-0.5 text-muted-foreground">{lesson.tagline}</p>
          </div>
          {practiceCount > 0 ? (
            <ProgressRing value={bestScore} size={64} stroke={8} label={`${lesson.title} best score`} className="text-sm" />
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notes.map((n) => (
            <NoteBubble key={n} note={n} size="sm" />
          ))}
          <span className="text-sm font-semibold text-muted-foreground">· {lesson.notes.length} notes</span>
          <span className={cn('ml-auto rounded-full px-3 py-1 text-xs font-bold', status.cls)}>{status.text}</span>
        </div>

        <Link
          href={pianoRoutes.lesson(lesson.id)}
          className="mt-auto flex h-14 items-center justify-center gap-2 rounded-2xl bg-piano font-heading text-xl font-semibold text-white shadow-[0_5px_0_oklch(0.42_0.17_300)] transition-all hover:brightness-105 active:translate-y-1 active:shadow-[0_1px_0_oklch(0.42_0.17_300)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          <Play className="size-5 fill-current" aria-hidden="true" />
          {practiceCount > 0 ? 'Play again' : 'Start lesson'}
        </Link>
      </KidCard>
    </li>
  )
}

export function PrivacyNote() {
  return (
    <p className="mx-auto max-w-xl text-center text-xs text-muted-foreground text-pretty">
      🔒 Listening happens only on this device. No sound is recorded or uploaded. Piano Practice checks
      which notes are played and when — not hand position, fingering or expression.
    </p>
  )
}
