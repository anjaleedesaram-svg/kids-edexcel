'use client'

import { cn } from '@/lib/utils'
import { isBlackKey, midiToName, midiToPitchClass, noteColor, noteNameToMidi } from '@/lib/piano/notes'

export type KeyFlash = { midi: number; kind: 'good' | 'almost'; id: number }

/**
 * On-screen keyboard. Shows where the target note is, flashes the key that
 * was heard, and (optionally) can be tapped as an input when no piano is
 * nearby.
 */
export function PianoKeyboard({
  from,
  to,
  target,
  flash,
  highlight = [],
  onPress,
  className,
}: {
  from: string
  to: string
  /** Exact note to show as "play me", e.g. "D4" */
  target?: string | null
  flash?: KeyFlash | null
  /** Notes to colour softly (e.g. the notes used by the lesson) */
  highlight?: string[]
  onPress?: (midi: number) => void
  className?: string
}) {
  const lo = noteNameToMidi(from)
  const hi = noteNameToMidi(to)
  const all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  const whites = all.filter((m) => !isBlackKey(m))
  const blacks = all.filter((m) => isBlackKey(m))
  const targetMidi = target ? noteNameToMidi(target) : null
  const highlightSet = new Set(highlight.map(noteNameToMidi))

  // Map a played note from another octave onto the drawn keyboard
  const flashMidi =
    flash == null
      ? null
      : flash.midi >= lo && flash.midi <= hi
        ? flash.midi
        : all.find((m) => m % 12 === ((flash.midi % 12) + 12) % 12) ?? null

  const interactive = !!onPress
  const Key = interactive ? 'button' : 'div'

  function keyProps(midi: number) {
    const name = midiToName(midi)
    return interactive
      ? {
          type: 'button' as const,
          'aria-label': `Play ${name}`,
          onPointerDown: (e: React.PointerEvent) => {
            e.preventDefault()
            onPress?.(midi)
          },
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onPress?.(midi)
            }
          },
        }
      : {}
  }

  return (
    <div
      className={cn('relative select-none touch-none', className)}
      role={interactive ? 'group' : 'img'}
      aria-label={interactive ? 'Piano keyboard' : `Piano keyboard${target ? `, play ${target}` : ''}`}
    >
      <div className="flex h-36 gap-[3px] rounded-b-2xl rounded-t-md bg-foreground/90 p-[3px] pt-2 sm:h-44">
        {whites.map((m) => {
          const isTarget = m === targetMidi
          const isFlash = m === flashMidi
          const isHi = highlightSet.has(m)
          const pc = midiToPitchClass(m)
          return (
            <Key
              key={m}
              {...keyProps(m)}
              className={cn(
                'relative flex flex-1 flex-col items-center justify-end rounded-b-xl bg-white pb-2 shadow-[inset_0_-6px_0_rgb(0_0_0/0.08)] outline-none transition-[background,transform] duration-150',
                interactive && 'cursor-pointer focus-visible:ring-4 focus-visible:ring-ring/60 active:translate-y-0.5',
                isFlash && flash?.kind === 'good' && 'bg-success/25',
                isFlash && flash?.kind === 'almost' && 'bg-sunny/35',
              )}
              style={isTarget ? { background: noteColor(pc, 'soft') } : undefined}
            >
              {isTarget ? (
                <span
                  className="absolute inset-x-1 top-1 bottom-9 rounded-lg opacity-40 motion-safe:animate-pulse"
                  style={{ background: noteColor(pc) }}
                  aria-hidden="true"
                />
              ) : null}
              <span
                className={cn(
                  'relative flex size-7 items-center justify-center rounded-full font-heading text-sm font-semibold sm:size-8 sm:text-base',
                  isTarget || isHi ? 'text-white' : 'text-muted-foreground/70',
                )}
                style={isTarget || isHi ? { background: noteColor(pc) } : undefined}
              >
                {pc}
              </span>
            </Key>
          )
        })}
      </div>
      {blacks.map((m) => {
        const whiteIndex = whites.filter((w) => w < m).length
        const pct = (whiteIndex / whites.length) * 100
        const isFlash = m === flashMidi
        const isTarget = m === targetMidi
        return (
          <Key
            key={m}
            {...keyProps(m)}
            className={cn(
              'absolute top-2 h-[54%] w-[9%] max-w-10 -translate-x-1/2 rounded-b-lg bg-foreground shadow-[inset_0_-5px_0_rgb(255_255_255/0.12)] outline-none transition-colors',
              interactive && 'cursor-pointer focus-visible:ring-4 focus-visible:ring-ring/60',
              isFlash && flash?.kind === 'good' && 'bg-success',
              isFlash && flash?.kind === 'almost' && 'bg-sunny',
              isTarget && 'bg-piano',
            )}
            style={{ left: `calc(${pct}% + 1.5px)` }}
          />
        )
      })}
    </div>
  )
}
