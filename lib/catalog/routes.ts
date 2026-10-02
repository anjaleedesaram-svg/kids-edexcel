import type { ID } from '@/lib/domain/types'
import { pianoRoutes } from '@/lib/piano/routes'

/** Where each available subject lives, and its detailed parent page. */
export const SUBJECT_ROUTES: Record<ID, { home: string; parent?: string }> = {
  piano: { home: pianoRoutes.home, parent: pianoRoutes.parent },
}
