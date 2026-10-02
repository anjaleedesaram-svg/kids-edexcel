'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useSubjectProgress } from '@/hooks/use-progress'
import { dayKey } from '@/lib/domain/progress'
import { pianoOverview, PIANO_SUBJECT_ID, type LessonProgress } from '@/lib/piano/progress'
import { pianoRoutes } from '@/lib/piano/routes'
import { BadgeShelf } from './badges'
import { BlockBar, KidCard, Stars } from '@/components/common/kid-ui'

export function PianoJourney() {
  const { attempts } = useSubjectProgress(PIANO_SUBJECT_ID)
  const o = pianoOverview(attempts)

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold sm:text-4xl">🎹 My Piano Journey</h1>
        <p className="text-lg text-muted-foreground">Look how far you’ve come!</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <KidCard className="col-span-2 flex items-center gap-4 border-[oklch(0.85_0.1_50)] bg-[linear-gradient(135deg,oklch(0.97_0.04_60),oklch(0.94_0.07_40))] sm:col-span-1">
          <span className={cn('text-5xl', o.streak > 0 && 'motion-safe:animate-float')} aria-hidden="true">🔥</span>
          <div>
            <p className="text-sm font-bold text-muted-foreground">Practice Streak</p>
            <p className="font-heading text-4xl font-semibold tabular-nums">
              {o.streak} <span className="text-xl">{o.streak === 1 ? 'day' : 'days'}</span>
            </p>
          </div>
        </KidCard>
        <BigStat emoji="🎵" label="Practice Sessions" value={o.totalAttempts} />
        <BigStat emoji="⭐" label="Lessons Completed" value={`${o.completedCount}/${o.lessons.length}`} />
      </div>

      <KidCard aria-labelledby="week-heading" className="flex flex-col gap-3">
        <h2 id="week-heading" className="text-xl font-semibold">This week</h2>
        <WeekDots days={new Set(attempts.map((a) => dayKey(a.startedAt)))} />
      </KidCard>

      <section aria-labelledby="journey-lessons" className="flex flex-col gap-4">
        <h2 id="journey-lessons" className="text-2xl font-semibold">My lessons</h2>
        <ul className="flex flex-col gap-4">
          {o.lessons.map((p) => (
            <JourneyLesson key={p.lesson.id} p={p} />
          ))}
        </ul>
      </section>

      <KidCard aria-labelledby="journey-badges" className="flex flex-col gap-4">
        <h2 id="journey-badges" className="text-2xl font-semibold">My badges</h2>
        <BadgeShelf />
      </KidCard>
    </>
  )
}

function BigStat({ emoji, label, value }: { emoji: string; label: string; value: React.ReactNode }) {
  return (
    <KidCard className="flex flex-col gap-1 p-4 sm:p-5">
      <span className="text-3xl" aria-hidden="true">{emoji}</span>
      <p className="font-heading text-3xl font-semibold tabular-nums">{value}</p>
      <p className="text-sm font-bold text-muted-foreground">{label}</p>
    </KidCard>
  )
}

function WeekDots({ days }: { days: Set<string> }) {
  const today = new Date()
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today)
    d.setDate(d.getDate() - (6 - i))
    return d
  })
  return (
    <ol className="grid grid-cols-7 gap-1.5 sm:gap-3">
      {week.map((d, i) => {
        const done = days.has(dayKey(d))
        const isToday = i === 6
        return (
          <li key={i} className="flex flex-col items-center gap-1.5">
            <span
              className={cn(
                'flex aspect-square w-full max-w-14 items-center justify-center rounded-full text-xl sm:text-2xl',
                done ? 'bg-piano text-white shadow-[0_4px_0_oklch(0.42_0.17_300)]' : 'border-2 border-dashed border-muted-foreground/25',
                isToday && !done && 'border-piano/50',
              )}
              aria-hidden="true"
            >
              {done ? '♪' : ''}
            </span>
            <span className={cn('text-xs font-bold', isToday ? 'text-piano' : 'text-muted-foreground')}>
              {isToday ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })}
            </span>
            <span className="sr-only">{done ? 'practiced' : 'no practice'}</span>
          </li>
        )
      })}
    </ol>
  )
}

function JourneyLesson({ p }: { p: LessonProgress }) {
  const recent = p.attempts.slice(-8)
  return (
    <li>
      <KidCard className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span className="text-4xl" aria-hidden="true">{p.lesson.emoji}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-piano">Lesson {p.lesson.number}</p>
            <h3 className="truncate text-xl font-semibold">{p.lesson.title}</h3>
          </div>
          <span className="font-heading text-3xl font-semibold tabular-nums">{p.bestPercent}%</span>
        </div>
        <BlockBar value={p.bestPercent} label={`${p.lesson.title} best score`} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {p.completed ? (
            <span className="rounded-full bg-sunny-soft px-3 py-1 font-bold text-[oklch(0.45_0.12_70)]">⭐ Completed</span>
          ) : p.attemptCount > 0 ? (
            <span className="rounded-full bg-piano-soft px-3 py-1 font-bold text-piano">Keep practicing!</span>
          ) : (
            <Link href={pianoRoutes.lesson(p.lesson.id)} className="rounded-full bg-math-soft px-3 py-1 font-bold text-math hover:brightness-95">
              ✨ Try it!
            </Link>
          )}
          {p.attemptCount > 0 ? <Stars percent={p.bestPercent} size="sm" /> : null}
          {p.improvement > 0 ? (
            <span className="text-sm font-bold text-success">📈 +{p.improvement}% since your first try</span>
          ) : null}
        </div>
        {recent.length > 1 ? (
          <div className="flex flex-col gap-1">
            <div className="flex h-14 items-end gap-1.5" aria-hidden="true">
              {recent.map((s) => (
                <span
                  key={s.id}
                  className="flex-1 rounded-t-[4px] bg-piano/70 last:bg-piano"
                  style={{ height: `${Math.max(8, s.percent)}%` }}
                />
              ))}
            </div>
            <p className="text-xs font-semibold text-muted-foreground">
              Your last {recent.length} practices
              <span className="sr-only">: {recent.map((s) => `${s.percent}%`).join(', ')}</span>
            </p>
          </div>
        ) : null}
      </KidCard>
    </li>
  )
}
