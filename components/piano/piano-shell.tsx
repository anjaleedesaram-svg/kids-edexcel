'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { SiteHeader } from '@/components/common/site-header'

const headerLinks = [
  { href: '/', label: 'Lessons' },
  { href: '/journey', label: 'My Journey' },
  { href: '/parent', label: 'Parent View' },
]

const tabs = [
  { href: '/', label: 'Lessons', emoji: '🎹' },
  { href: '/journey', label: 'Journey', emoji: '⭐' },
  { href: '/parent', label: 'Grown-ups', emoji: '👪' },
]

/** Page frame for the Piano section: header, soft background and (on phones) a bottom tab bar. */
export function PianoShell({ children, bottomNav = true }: { children: React.ReactNode; bottomNav?: boolean }) {
  const pathname = usePathname()
  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,var(--piano-soft),transparent_60%)]">
      <SiteHeader links={headerLinks} homeHref="/" />
      <main
        className={cn(
          'mx-auto flex max-w-5xl flex-col gap-6 px-4 py-5 sm:gap-8 sm:py-8 md:px-6',
          bottomNav && 'pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10',
        )}
      >
        {children}
      </main>
      {bottomNav ? (
        <nav
          aria-label="Piano sections"
          className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        >
          <ul className="mx-auto grid max-w-md grid-cols-3">
            {tabs.map((t) => {
              const active = pathname === t.href
              return (
                <li key={t.href}>
                  <Link
                    href={t.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold transition-colors',
                      active ? 'text-piano' : 'text-muted-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-14 items-center justify-center rounded-full text-xl transition-colors',
                        active && 'bg-piano-soft',
                      )}
                      aria-hidden="true"
                    >
                      {t.emoji}
                    </span>
                    {t.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  )
}
