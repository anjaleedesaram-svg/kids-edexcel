'use client'

import { useState } from 'react'
import type { PracticeSession } from '@/lib/progress/store'

const W = 600
const H = 200
const PAD = { top: 16, right: 56, bottom: 28, left: 36 }

const SERIES = [
  { key: 'accuracy', label: 'Note accuracy', color: 'var(--piano)', dash: undefined },
  { key: 'rhythm', label: 'Rhythm', color: 'var(--math)', dash: '6 5' },
] as const

/**
 * Accuracy and rhythm (both 0–100%) across practice sessions for one lesson.
 * One shared % axis; rhythm is dashed so the two lines differ without colour.
 */
export function ProgressChart({ sessions, title }: { sessions: PracticeSession[]; title: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const n = sessions.length
  if (n === 0) return null

  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW)
  const y = (v: number) => PAD.top + plotH - (v / 100) * plotH

  const values = (key: (typeof SERIES)[number]['key']) =>
    sessions.map((s) => (key === 'accuracy' ? s.score : s.metrics.rhythm))

  const path = (vals: (number | undefined)[]) => {
    let d = ''
    let pen = false
    vals.forEach((v, i) => {
      if (v === undefined) {
        pen = false
        return
      }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`
      pen = true
    })
    return d
  }

  const hovered = hover !== null ? sessions[hover] : null

  // End-of-line value labels, nudged apart when the two lines finish close together
  const endLabels = SERIES.map((s) => {
    const vals = values(s.key)
    const i = vals.findLastIndex((v) => v !== undefined)
    return i < 0 ? null : { key: s.key, x: x(i) + 10, y: y(vals[i]!), text: `${vals[i]}%` }
  })
  const [a, b] = endLabels
  if (a && b && Math.abs(a.y - b.y) < 14) {
    const mid = (a.y + b.y) / 2
    const up = a.y <= b.y ? a : b
    const down = up === a ? b : a
    up.y = mid - 7
    down.y = mid + 7
  }

  return (
    <figure className="flex max-w-2xl flex-col gap-2">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-muted-foreground">
        <span className="sr-only">{title}. </span>
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <svg width="22" height="8" aria-hidden="true">
              <line x1="1" x2="21" y1="4" y2="4" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} strokeLinecap="round" />
            </svg>
            {s.label}
          </span>
        ))}
      </figcaption>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label={`${title}: line chart`}>
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" />
              <text x={PAD.left - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--muted-foreground)">
                {v}%
              </text>
            </g>
          ))}
          {sessions.map((s, i) =>
            n <= 8 || i === 0 || i === n - 1 || i % Math.ceil(n / 6) === 0 ? (
              <text key={s.id} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
                #{i + 1}
              </text>
            ) : null,
          )}

          {hover !== null ? (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} stroke="var(--muted-foreground)" strokeOpacity="0.4" strokeWidth="1" />
          ) : null}

          {SERIES.map((s) => {
            const vals = values(s.key)
            return (
              <g key={s.key}>
                <path d={path(vals)} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} strokeLinejoin="round" strokeLinecap="round" />
                {vals.map((v, i) =>
                  v === undefined ? null : (
                    <circle
                      key={i}
                      cx={x(i)}
                      cy={y(v)}
                      r={hover === i ? 6 : 4}
                      fill={s.color}
                      stroke="var(--card)"
                      strokeWidth="2"
                    />
                  ),
                )}
              </g>
            )
          })}
          {endLabels.map((l) =>
            l ? (
              <text key={l.key} x={l.x} y={l.y} dy="0.32em" fontSize="12" fontWeight="700" fill="var(--foreground)">
                {l.text}
              </text>
            ) : null,
          )}

          {/* Hit areas wider than the marks */}
          {sessions.map((s, i) => {
            const half = n === 1 ? plotW / 2 : plotW / (n - 1) / 2
            return (
              <rect
                key={s.id}
                x={x(i) - half}
                y={PAD.top}
                width={half * 2}
                height={plotH}
                fill="transparent"
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover((h) => (h === i ? null : h))}
                onPointerDown={() => setHover(i)}
              />
            )
          })}
        </svg>

        {hovered && hover !== null ? (
          <div
            className="pointer-events-none absolute top-0 z-10 w-max -translate-x-1/2 rounded-xl border bg-popover px-3 py-2 text-xs shadow-md"
            style={{ left: `${(x(hover) / W) * 100}%` }}
          >
            <p className="font-bold">
              Practice #{hover + 1} · {new Date(hovered.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </p>
            <p className="tabular-nums text-muted-foreground">
              Accuracy <span className="font-bold text-foreground">{hovered.score}%</span>
              {' · '}Rhythm{' '}
              <span className="font-bold text-foreground">
                {hovered.metrics.rhythm !== undefined ? `${hovered.metrics.rhythm}%` : '—'}
              </span>
            </p>
          </div>
        ) : null}
      </div>
    </figure>
  )
}
