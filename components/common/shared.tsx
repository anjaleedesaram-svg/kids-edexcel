import { TrendingDown, TrendingUp, Minus, FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ChangePill({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums',
        value > 0 && 'bg-success/12 text-success',
        value < 0 && 'bg-destructive/10 text-destructive',
        value === 0 && 'bg-muted text-muted-foreground',
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {value > 0 ? '+' : ''}
      {value}
      {suffix}
    </span>
  )
}

export function DemoTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-dashed border-muted-foreground/40 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground',
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      Demo data
    </span>
  )
}

export function SectionHeading({
  id,
  icon,
  title,
  description,
  iconClassName,
  demo = true,
}: {
  id: string
  icon: React.ReactNode
  title: string
  description?: string
  iconClassName?: string
  /** Show the "Demo data" tag (default true) */
  demo?: boolean
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary',
          iconClassName,
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id={id} className="text-xl font-semibold text-balance">
            {title}
          </h2>
          {demo ? <DemoTag /> : null}
        </div>
        {description ? (
          <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{description}</p>
        ) : null}
      </div>
    </div>
  )
}
