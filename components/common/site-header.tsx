import { Music } from 'lucide-react'
import { CHILD_NAME } from '@/lib/child'

export type HeaderLink = { href: string; label: string }

const defaultLinks: HeaderLink[] = [
  { href: '/', label: 'Lessons' },
  { href: '/journey', label: 'My Journey' },
  { href: '/parent', label: 'Parent View' },
]

export function SiteHeader({ links = defaultLinks, homeHref = '/' }: { links?: HeaderLink[]; homeHref?: string }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 md:px-6">
        <a href={homeHref} className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Music className="size-5" aria-hidden="true" />
          </span>
          <span className="font-heading text-xl font-semibold">Piano Practice</span>
        </a>
        <nav aria-label="Site sections" className="ml-auto hidden md:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <span
            className="flex size-9 items-center justify-center rounded-full bg-reading-soft font-heading font-semibold text-reading"
            aria-hidden="true"
          >
            {CHILD_NAME.charAt(0)}
          </span>
          <span className="text-sm font-semibold">{CHILD_NAME}</span>
        </div>
      </div>
    </header>
  )
}
