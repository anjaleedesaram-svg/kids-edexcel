'use client'

import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSubjectProgress } from '@/hooks/use-progress'
import { badgeStatus, PIANO_SUBJECT_ID } from '@/lib/piano/progress'

export function BadgeTile({
  emoji,
  title,
  hint,
  earned,
  fresh,
}: {
  emoji: string
  title: string
  hint: string
  earned: boolean
  fresh?: boolean
}) {
  return (
    <li
      className={cn(
        'flex flex-col items-center gap-1.5 rounded-3xl border-2 p-3 text-center transition-colors sm:p-4',
        earned ? 'border-sunny/60 bg-sunny-soft' : 'border-dashed border-border bg-muted/40',
        fresh && 'motion-safe:animate-pop-in',
      )}
    >
      <span
        className={cn(
          'relative flex size-14 items-center justify-center rounded-full text-3xl sm:size-16 sm:text-4xl',
          earned ? 'bg-white shadow-[0_4px_0_var(--sunny)]' : 'bg-muted grayscale',
        )}
        aria-hidden="true"
      >
        <span className={cn(!earned && 'opacity-30')}>{emoji}</span>
        {!earned ? <Lock className="absolute size-5 text-muted-foreground" /> : null}
      </span>
      <span className="font-heading text-sm font-semibold leading-tight sm:text-base">{title}</span>
      <span className="text-xs leading-snug text-muted-foreground">{earned ? 'Earned!' : hint}</span>
      <span className="sr-only">{earned ? 'Badge earned' : 'Badge not earned yet'}</span>
    </li>
  )
}

export function BadgeShelf({ limit }: { limit?: number }) {
  const { attempts, badges } = useSubjectProgress(PIANO_SUBJECT_ID)
  const list = badgeStatus(attempts, badges)
  // Earned first, then the next ones to aim for
  const sorted = [...list].sort((a, b) => Number(b.isEarned) - Number(a.isEarned))
  const shown = limit ? sorted.slice(0, limit) : sorted
  return (
    <ul className="grid grid-cols-2 gap-3 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-7">
      {shown.map((b) => (
        <BadgeTile key={b.id} emoji={b.emoji} title={b.title} hint={b.hint} earned={b.isEarned} />
      ))}
    </ul>
  )
}
