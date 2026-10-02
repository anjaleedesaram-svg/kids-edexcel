'use client'

import { cn } from '@/lib/utils'
import { letterOf, noteColor } from '@/lib/piano/notes'

/** A round, colour-coded note "bubble" (C, D, E…). */
export function NoteBubble({
  note,
  size = 'md',
  state = 'idle',
  className,
}: {
  note: string
  size?: 'sm' | 'md' | 'lg'
  state?: 'idle' | 'current' | 'correct' | 'retry' | 'missed'
  className?: string
}) {
  const letter = letterOf(note)
  const faded = state === 'missed'
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full font-heading font-semibold text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.15)] transition-all',
        size === 'sm' && 'size-8 text-sm',
        size === 'md' && 'size-11 text-lg',
        size === 'lg' && 'size-14 text-2xl',
        state === 'current' && 'scale-110 ring-4 ring-offset-2 ring-offset-card motion-safe:animate-pulse-ring',
        faded && 'opacity-35 grayscale',
        className,
      )}
      style={{
        background: noteColor(letter),
        ['--tw-ring-color' as string]: noteColor(letter, 'soft'),
      }}
    >
      {letter}
      {state === 'correct' || state === 'retry' ? (
        <span
          className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-success text-[11px] text-white ring-2 ring-card motion-safe:animate-pop-in"
          aria-hidden="true"
        >
          ✓
        </span>
      ) : null}
    </span>
  )
}
