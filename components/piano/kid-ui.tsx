'use client'

import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { letterOf, noteColor } from '@/lib/piano/notes'
import { starsFor } from '@/lib/piano/practice-engine'

/** Circular progress ring with the percentage in the middle. */
export function ProgressRing({
  value,
  size = 88,
  stroke = 10,
  color = 'var(--piano)',
  label,
  children,
  className,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  label: string
  children?: React.ReactNode
  className?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div
      role="img"
      aria-label={`${label}: ${Math.round(pct)}%`}
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading font-semibold tabular-nums">
        {children ?? `${Math.round(pct)}%`}
      </span>
    </div>
  )
}

export function Stars({ percent, className, size = 'md' }: { percent: number; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const n = starsFor(percent)
  return (
    <span
      role="img"
      aria-label={`${n} out of 5 stars`}
      className={cn('inline-flex gap-0.5', size === 'sm' && 'text-base', size === 'md' && 'text-xl', size === 'lg' && 'text-3xl', className)}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn('motion-safe:animate-pop-in', i < n ? 'text-sunny' : 'text-muted-foreground/25')}
          style={{ animationDelay: `${i * 90}ms` }}
        >
          ★
        </span>
      ))}
    </span>
  )
}

/** Ten-block chunky bar (█████████░) — easy to read at a glance. */
export function BlockBar({ value, label, color = 'var(--piano)' }: { value: number; label: string; color?: string }) {
  const filled = Math.round(Math.max(0, Math.min(100, value)) / 10)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className="flex w-full gap-1"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className="h-4 flex-1 rounded-[5px] transition-colors duration-500 sm:h-5"
          style={{ background: i < filled ? color : 'var(--muted)', transitionDelay: `${i * 40}ms` }}
        />
      ))}
    </div>
  )
}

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

const CONFETTI_COLORS = ['var(--piano)', 'var(--sunny)', 'var(--math)', 'var(--reading)', 'oklch(0.7 0.18 20)']

/** Lightweight CSS confetti burst. Hidden for users who prefer reduced motion. */
export function Confetti({ pieces = 48 }: { pieces?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 12) * 0.09,
        drift: ((i * 53) % 160) - 80,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: i % 3 === 0,
        size: 7 + (i % 4) * 2,
      })),
    [pieces],
  )
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden" aria-hidden="true">
      {items.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 animate-confetti"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 1.6,
            background: p.color,
            borderRadius: p.round ? '999px' : '2px',
            animationDelay: `${p.delay}s`,
            ['--drift' as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  )
}

/** Floating music notes for hero backgrounds. */
export function FloatingNotes({ className }: { className?: string }) {
  const notes = [
    { c: '♪', x: '8%', y: '18%', d: '0s', r: '-12deg', s: 'text-3xl' },
    { c: '♫', x: '82%', y: '12%', d: '1.2s', r: '10deg', s: 'text-4xl' },
    { c: '♩', x: '70%', y: '58%', d: '2.1s', r: '-6deg', s: 'text-2xl' },
    { c: '♬', x: '18%', y: '64%', d: '0.6s', r: '14deg', s: 'text-3xl' },
  ]
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden="true">
      {notes.map((n, i) => (
        <span
          key={i}
          className={cn('absolute text-white/35 motion-safe:animate-float', n.s)}
          style={{ left: n.x, top: n.y, animationDelay: n.d, rotate: n.r }}
        >
          {n.c}
        </span>
      ))}
    </div>
  )
}

/** Decorative strip of piano keys. */
export function KeysStrip({ className }: { className?: string }) {
  const blacks = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]
  return (
    <div className={cn('pointer-events-none relative flex h-10 overflow-hidden', className)} aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="h-full flex-1 border-r border-piano/15 bg-white/95 last:border-r-0" />
      ))}
      {blacks.map((b) => (
        <span
          key={b}
          className="absolute top-0 h-[58%] w-[4.2%] rounded-b-sm bg-foreground/85"
          style={{ left: `calc(${((b + 1) / 14) * 100}% - 2.1%)` }}
        />
      ))}
    </div>
  )
}

/** Big friendly card used throughout the Piano section. */
export function KidCard({ className, children, ...props }: React.ComponentProps<'section'>) {
  return (
    <section
      className={cn('rounded-[1.75rem] border-2 border-border/70 bg-card p-5 shadow-[0_6px_0_var(--border)] sm:p-6', className)}
      {...props}
    >
      {children}
    </section>
  )
}
