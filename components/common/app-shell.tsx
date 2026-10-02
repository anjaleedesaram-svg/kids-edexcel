'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { SiteHeader, type HeaderLink } from '@/components/common/site-header'

export type NavTab = { href: string; label: string; emoji: string }

export type ShellNav = {
  /** Desktop header links */
  links: HeaderLink[]
  /** Phone bottom tab bar */
  tabs: NavTab[]
  /** Tailwind classes for the active tab (defaults to the platform colours) */
  accent?: { text: string; bg: string }
}

/** Platform-wide navigation (home, grown-ups). Subjects pass their own `nav`. */
export const PLATFORM_NAV: ShellNav = {
  links: [
    { href: '/', label: 'Home' },
    { href: '/parent', label: 'Parent View' },
  ],
  tabs: [
    { href: '/', label: 'Home', emoji: '🏠' },
    { href: '/parent', label: 'Grown-ups', emoji: '👪' },
  ],
}

/**
 * Page frame: header, soft tinted background and (on phones) a bottom tab
 * bar. `tint` is a CSS colour for the background glow.
 */
export function AppShell({
  children,
  nav = PLATFORM_NAV,
  bottomNav = true,
  tint = 'var(--secondary)',
}: {
  children: React.ReactNode
  nav?: ShellNav
  bottomNav?: boolean
  tint?: string
}) {
  const pathname = usePathname()
  const accent = nav.accent ?? { text: 'text-primary', bg: 'bg-secondary' }
  return (
    <div className="min-h-dvh" style={{ background: `radial-gradient(ellipse at top, ${tint}, transparent 60%)` }}>
      <SiteHeader links={nav.links} homeHref="/" />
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
          aria-label="Sections"
          className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        >
          <ul
            className="mx-auto grid max-w-md"
            style={{ gridTemplateColumns: `repeat(${nav.tabs.length}, minmax(0, 1fr))` }}
          >
            {nav.tabs.map((t) => {
              const active = pathname === t.href
              return (
                <li key={t.href}>
                  <Link
                    href={t.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold transition-colors',
                      active ? accent.text : 'text-muted-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-14 items-center justify-center rounded-full text-xl transition-colors',
                        active && accent.bg,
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
