'use client'

import { AppShell, type ShellNav } from '@/components/common/app-shell'
import { pianoRoutes } from '@/lib/piano/routes'

const PIANO_NAV: ShellNav = {
  links: [
    { href: '/', label: 'Home' },
    { href: pianoRoutes.home, label: 'Piano Lessons' },
    { href: pianoRoutes.journey, label: 'My Journey' },
    { href: pianoRoutes.parent, label: 'Parent View' },
  ],
  tabs: [
    { href: '/', label: 'Home', emoji: '🏠' },
    { href: pianoRoutes.home, label: 'Lessons', emoji: '🎹' },
    { href: pianoRoutes.journey, label: 'Journey', emoji: '⭐' },
    { href: pianoRoutes.parent, label: 'Grown-ups', emoji: '👪' },
  ],
  accent: { text: 'text-piano', bg: 'bg-piano-soft' },
}

/** Frame for the Piano section: shared AppShell with piano navigation and tint. */
export function PianoShell({ children, bottomNav = true }: { children: React.ReactNode; bottomNav?: boolean }) {
  return (
    <AppShell nav={PIANO_NAV} bottomNav={bottomNav} tint="var(--piano-soft)">
      {children}
    </AppShell>
  )
}
