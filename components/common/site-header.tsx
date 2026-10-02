import Link from 'next/link'
import { Footprints } from 'lucide-react'
import { APP_NAME } from '@/lib/site'
import { LOCAL_STUDENT } from '@/lib/students'

export type HeaderLink = { href: string; label: string }

const defaultLinks: HeaderLink[] = [
  { href: '/', label: 'Home' },
  { href: '/parent', label: 'Parent View' },
]

export function SiteHeader({ links = defaultLinks, homeHref = '/' }: { links?: HeaderLink[]; homeHref?: string }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 md:px-6">
        <Link href={homeHref} className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Footprints className="size-5" aria-hidden="true" />
          </span>
          <span className="font-heading text-xl font-semibold">{APP_NAME}</span>
        </Link>
        <nav aria-label="Site sections" className="ml-auto hidden md:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <span
            className="flex size-9 items-center justify-center rounded-full bg-reading-soft font-heading font-semibold text-reading"
            aria-hidden="true"
          >
            {LOCAL_STUDENT.displayName.charAt(0)}
          </span>
          <span className="text-sm font-semibold">{LOCAL_STUDENT.displayName}</span>
        </div>
      </div>
    </header>
  )
}
