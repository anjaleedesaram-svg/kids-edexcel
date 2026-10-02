'use client'

import { useState } from 'react'
import { Info, Music, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSubjectProgress } from '@/hooks/use-progress'
import { formatDay } from '@/lib/domain/progress'
import { resetSubject } from '@/lib/progress/store'
import { LOCAL_STUDENT } from '@/lib/students'
import { getLesson } from '@/lib/piano/lessons'
import { pianoOverview, PIANO_SUBJECT_ID, type LessonProgress } from '@/lib/piano/progress'
import { ChangePill, SectionHeading } from '@/components/common/shared'
import { ProgressChart } from './progress-chart'

/** Detailed piano progress for parents — same data as the child view, more numbers. */
export function ParentPianoView() {
  const { attempts } = useSubjectProgress(PIANO_SUBJECT_ID)
  const o = pianoOverview(attempts)
  const recent = [...attempts].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 12)
  const last = recent[0]?.startedAt ?? null

  return (
    <>
      <section className="flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-sm md:p-6">
        <SectionHeading
          id="parent-piano-heading"
          icon={<Music className="size-5" />}
          iconClassName="bg-piano-soft text-piano"
          title="Piano Progress"
          description={`${LOCAL_STUDENT.displayName}'s microphone and tap-along practice, saved on this device.`}
          demo={false}
        />
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Practice sessions" value={o.totalAttempts} />
          <Stat label="Time practicing" value={`${o.totalMinutes} min`} />
          <Stat label="Current streak" value={`${o.streak} ${o.streak === 1 ? 'day' : 'days'}`} />
          <Stat label="Last practiced" value={formatDay(last)} />
        </dl>
      </section>

      {o.lessons.map((p) => (
        <LessonDetail key={p.lesson.id} p={p} />
      ))}

      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm md:p-6">
        <h2 className="text-xl font-semibold">Recent sessions</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No practice sessions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="py-2 pr-4">When</th>
                  <th scope="col" className="py-2 pr-4">Lesson</th>
                  <th scope="col" className="py-2 pr-4">Accuracy</th>
                  <th scope="col" className="py-2 pr-4">Rhythm</th>
                  <th scope="col" className="py-2 pr-4">Notes</th>
                  <th scope="col" className="py-2 pr-4">Input</th>
                  <th scope="col" className="py-2">Length</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((s) => (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="py-2.5 pr-4 whitespace-nowrap">
                      {formatDay(s.startedAt)}{' '}
                      <span className="text-muted-foreground">
                        {new Date(s.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">{getLesson(s.activityId)?.title ?? s.activityId}</td>
                    <td className="py-2.5 pr-4 font-semibold tabular-nums">{s.percent}%</td>
                    <td className="py-2.5 pr-4 tabular-nums">{s.metrics.rhythm !== undefined ? `${s.metrics.rhythm}%` : '—'}</td>
                    <td className="py-2.5 pr-4 tabular-nums">
                      {s.metrics.correct}/{s.metrics.total} right
                      <span className="text-muted-foreground">
                        {' '}· {s.metrics.incorrect} wrong tries · {s.metrics.missed} skipped
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">{s.inputMode === 'microphone' ? '🎤 Piano' : '👆 Screen taps'}</td>
                    <td className="py-2.5 tabular-nums">{Math.max(1, Math.round(s.durationMs / 1000))}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <MeasuresNote />
      <ResetProgress disabled={attempts.length === 0} />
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

function LessonDetail({ p }: { p: LessonProgress }) {
  const fromTaps = p.attempts.filter((a) => a.inputMode === 'touch').length
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-semibold">
          Lesson {p.lesson.number}: {p.lesson.title}
        </h2>
        <span
          className={
            p.completed
              ? 'rounded-full bg-success/12 px-2.5 py-0.5 text-xs font-bold text-success'
              : 'rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground'
          }
        >
          {p.completed ? 'Completed' : p.attemptCount ? `In progress · goal ${p.lesson.goalAccuracy}%` : 'Not started'}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Best accuracy" value={p.attemptCount ? `${p.bestPercent}%` : '—'} />
        <Stat label="Latest accuracy" value={p.attemptCount ? `${p.latestPercent}%` : '—'} />
        <Stat label="Practices" value={p.attemptCount} />
        <Stat label="Latest rhythm" value={p.latestRhythm !== undefined ? `${p.latestRhythm}%` : '—'} />
        <Stat label="Last practiced" value={formatDay(p.lastAttemptAt)} />
        <div className="rounded-xl border p-3">
          <dt className="text-xs font-semibold text-muted-foreground">Since first try</dt>
          <dd className="mt-2">
            {p.attemptCount > 1 ? <ChangePill value={p.improvement} suffix=" pts" /> : <span className="font-heading text-2xl">—</span>}
          </dd>
        </div>
      </dl>

      {p.attemptCount > 0 ? (
        <>
          <ProgressChart attempts={p.attempts} title={`${p.lesson.title}: accuracy and rhythm per practice`} />
          {fromTaps > 0 ? (
            <p className="text-xs text-muted-foreground">
              {fromTaps} of {p.attemptCount} sessions used on-screen taps instead of the piano.
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  )
}

function MeasuresNote() {
  return (
    <div className="flex gap-3 rounded-xl border border-primary/20 bg-secondary p-4 text-sm text-secondary-foreground">
      <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="flex flex-col gap-1.5 text-pretty">
        <p className="font-bold">What these numbers measure</p>
        <p>
          <b>Accuracy</b> = notes found ÷ (notes in the lesson + ½ × wrong notes heard). Notes are matched
          by name (any octave). <b>Rhythm</b> compares the gaps between consecutive correct notes with
          the written note lengths, relative to your child’s own tempo, so slow and steady scores well.
        </p>
        <p>
          Pitch detection listens for one note at a time and can be fooled by background noise, other
          instruments or speech. It does not assess dynamics, fingering, hand position, posture or
          musical expression — treat these scores as a practice guide, not a grade.
        </p>
        <p>Audio is analysed live in the browser and never recorded or uploaded.</p>
      </div>
    </div>
  )
}

function ResetProgress({ disabled }: { disabled: boolean }) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {confirming ? (
        <>
          <span className="text-sm font-semibold">Delete all piano progress on this device?</span>
          <Button variant="outline" size="lg" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="lg"
            onClick={() => {
              resetSubject(PIANO_SUBJECT_ID)
              setConfirming(false)
            }}
          >
            Yes, reset
          </Button>
        </>
      ) : (
        <Button variant="ghost" size="lg" disabled={disabled} onClick={() => setConfirming(true)}>
          <Trash2 aria-hidden="true" /> Reset piano progress
        </Button>
      )}
    </div>
  )
}
