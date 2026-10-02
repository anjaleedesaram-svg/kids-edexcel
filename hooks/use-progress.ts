'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { getProgress, getServerProgress, subscribeProgress } from '@/lib/progress/store'

/** All saved practice data, re-rendering when it changes (also across tabs). */
export function useProgress() {
  return useSyncExternalStore(subscribeProgress, getProgress, getServerProgress)
}

/** Sessions and badges for one skill. */
export function useSkillProgress(skill: string) {
  const data = useProgress()
  return useMemo(
    () => ({
      sessions: data.sessions.filter((s) => s.skill === skill),
      badges: data.badges.filter((b) => b.skill === skill),
    }),
    [data, skill],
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
