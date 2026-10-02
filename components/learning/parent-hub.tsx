'use client'

import Link from 'next/link'
import { ChevronRight, Info, Users } from 'lucide-react'
import { useProgress } from '@/hooks/use-progress'
import { COURSES, SUBJECTS } from '@/lib/catalog'
import { SUBJECT_ROUTES } from '@/lib/catalog/routes'
import { formatDay, practiceStreak, subjectProgress } from '@/lib/domain/progress'
import { LOCAL_STUDENT } from '@/lib/students'
import { SectionHeading } from '@/components/common/shared'

/** Grown-ups overview across every subject; links to each subject's detailed view. */
export function ParentHub() {
  const { attempts } = useProgress()
  const last = attempts.reduce<string | null>((acc, a) => (!acc || a.startedAt > acc ? a.startedAt : acc), null)
  const totalMinutes = Math.round(attempts.reduce((n, a) => n + a.durationMs, 0) / 60000)
  const streak = practiceStreak(attempts)

  return (
    <>
      <section className="flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-sm md:p-6">
        <SectionHeading
          id="parent-hub-heading"
          icon={<Users className="size-5" />}
          title="Parent View"
          description={`${LOCAL_STUDENT.displayName}'s learning across all subjects, saved on this device.`}
          demo={false}
        />
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Practice sessions" value={attempts.length} />
          <Stat label="Time practising" value={`${totalMinutes} min`} />
          <Stat label="Current streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} />
          <Stat label="Last practised" value={formatDay(last)} />
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Subjects</h2>
        <ul className="flex flex-col gap-3">
          {SUBJECTS.map((s) => {
            const p = subjectProgress(attempts, s.id, COURSES)
            const route = SUBJECT_ROUTES[s.id]
            const available = s.status === 'available' && route
            return (
              <li key={s.id} className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl text-2xl"
                    style={{ background: s.softColor }}
                    aria-hidden="true"
                  >
                    {s.emoji}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold">{s.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {available
                        ? p.attemptCount
                          ? `${p.attemptCount} sessions · ${p.completedActivities}/${p.activityCount} activities completed · last ${formatDay(p.lastAttemptAt).toLowerCase()}`
                          : 'Not started yet'
                        : 'Coming soon'}
                    </p>
                  </div>
                </div>
                {available ? (
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-muted-foreground">Progress</p>
                      <p className="font-heading text-2xl font-semibold tabular-nums">{Math.round(p.mastery * 100)}%</p>
                    </div>
                    {route.parent ? (
                      <Link
                        href={route.parent}
                        className="inline-flex h-10 items-center gap-1 rounded-xl border px-3 text-sm font-bold transition-colors hover:bg-muted"
                      >
                        Details <ChevronRight className="size-4" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </section>

      <div className="flex gap-3 rounded-xl border border-primary/20 bg-secondary p-4 text-sm text-secondary-foreground">
        <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-pretty">
          <b>Progress</b> is the average best result across each subject&apos;s activities (activities not
          tried yet count as 0). Open a subject&apos;s details for scores, trends and session history.
        </p>
      </div>
    </>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border p-3">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-heading text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}
