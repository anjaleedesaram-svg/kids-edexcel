'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { getProgress, getServerProgress, subscribeProgress } from '@/lib/progress/store'

/** All saved attempts and badges, re-rendering when they change (also across tabs). */
export function useProgress() {
  return useSyncExternalStore(subscribeProgress, getProgress, getServerProgress)
}

/** Attempts and badges for one subject. */
export function useSubjectProgress(subjectId: string) {
  const data = useProgress()
  return useMemo(
    () => ({
      attempts: data.attempts.filter((a) => a.subjectId === subjectId),
      badges: data.badges.filter((b) => b.subjectId === subjectId),
    }),
    [data, subjectId],
  )
}

/** False during SSR / first paint, so progress UI can avoid hydration flashes. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}
