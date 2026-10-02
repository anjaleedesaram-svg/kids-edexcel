'use client'

import Link from 'next/link'
import { ChevronRight, Lock } from 'lucide-react'
import { useProgress } from '@/hooks/use-progress'
import { COURSES, SUBJECTS } from '@/lib/catalog'
import { SUBJECT_ROUTES } from '@/lib/catalog/routes'
import { practiceStreak, subjectProgress } from '@/lib/domain/progress'
import type { Subject, SubjectProgress } from '@/lib/domain/types'
import { LOCAL_STUDENT } from '@/lib/students'
import { FloatingNotes, KidCard, ProgressRing } from '@/components/common/kid-ui'

/** Platform home: greets the student and lists every subject. */
export function LearningHome() {
  const { attempts } = useProgress()
  const streak = practiceStreak(attempts)

  return (
    <>
      <section
        aria-labelledby="home-heading"
        className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,oklch(0.52_0.19_268),var(--piano))] px-5 pt-6 pb-6 text-white shadow-[0_8px_0_oklch(0.38_0.15_275)] sm:px-8 sm:pt-8"
      >
        <FloatingNotes />
        <div className="relative flex flex-col gap-4">
          <p className="text-sm font-bold uppercase tracking-wider text-white/75">My learning</p>
          <h1 id="home-heading" className="text-3xl font-semibold text-balance sm:text-5xl">
            Hi {LOCAL_STUDENT.displayName}! What shall we learn today?
          </h1>
          <ul className="flex flex-wrap gap-2">
            <li className="flex items-center gap-2 rounded-full bg-white/18 px-4 py-2 font-bold backdrop-blur">
              <span className="text-xl" aria-hidden="true">🔥</span>
              <span className="font-heading text-xl tabular-nums">{streak}</span>
              <span className="text-sm text-white/85">day streak</span>
            </li>
            <li className="flex items-center gap-2 rounded-full bg-white/18 px-4 py-2 font-bold backdrop-blur">
              <span className="text-xl" aria-hidden="true">✅</span>
              <span className="font-heading text-xl tabular-nums">{attempts.length}</span>
              <span className="text-sm text-white/85">{attempts.length === 1 ? 'practice' : 'practices'}</span>
            </li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="subjects-heading" className="flex flex-col gap-4">
        <h2 id="subjects-heading" className="text-2xl font-semibold sm:text-3xl">
          My subjects
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2">
          {SUBJECTS.map((s) => (
            <SubjectCard key={s.id} subject={s} progress={subjectProgress(attempts, s.id, COURSES)} />
          ))}
        </ul>
      </section>
    </>
  )
}

function SubjectCard({ subject, progress }: { subject: Subject; progress: SubjectProgress }) {
  const route = SUBJECT_ROUTES[subject.id]
  const available = subject.status === 'available' && route

  if (!available) {
    return (
      <li>
        <div className="flex h-full items-center gap-4 rounded-[1.75rem] border-2 border-dashed border-border bg-card/60 p-5 sm:p-6">
          <span
            className="flex size-16 shrink-0 items-center justify-center rounded-3xl text-4xl opacity-70 grayscale-[40%]"
            style={{ background: subject.softColor }}
            aria-hidden="true"
          >
            {subject.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-semibold">{subject.name}</h3>
            <p className="text-sm text-muted-foreground">{subject.tagline}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
            <Lock className="size-3.5" aria-hidden="true" /> Coming soon
          </span>
        </div>
      </li>
    )
  }

  const pct = Math.round(progress.mastery * 100)
  return (
    <li>
      <Link
        href={route.home}
        className="group block h-full rounded-[1.75rem] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
      >
        <KidCard className="flex h-full items-center gap-4 transition-transform group-hover:-translate-y-0.5">
          <span
            className="flex size-16 shrink-0 items-center justify-center rounded-3xl text-4xl sm:size-20 sm:text-5xl"
            style={{ background: subject.softColor }}
            aria-hidden="true"
          >
            {subject.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-semibold sm:text-2xl">{subject.name}</h3>
            <p className="text-sm text-muted-foreground">{subject.tagline}</p>
            <p className="mt-1 text-sm font-bold" style={{ color: subject.color }}>
              {progress.completedActivities} of {progress.activityCount} done
            </p>
          </div>
          {progress.attemptCount > 0 ? (
            <ProgressRing value={pct} size={60} stroke={8} color={subject.color} label={`${subject.name} progress`} className="text-sm" />
          ) : (
            <ChevronRight className="size-6 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          )}
        </KidCard>
      </Link>
    </li>
  )
}
