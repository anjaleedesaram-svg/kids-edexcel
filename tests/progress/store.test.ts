import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  __resetStoreForTests,
  addAttempt,
  awardBadges,
  getProgress,
  LEGACY_STORAGE_KEY,
  migrateV1,
  resetSubject,
  STORAGE_KEY,
  subscribeProgress,
} from '@/lib/progress/store'
import { makeAttempt } from '../helpers/attempts'

class MemoryStorage {
  data = new Map<string, string>()
  failWrites = false
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new Error('QuotaExceededError')
    this.data.set(k, v)
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

let storage: MemoryStorage

beforeEach(() => {
  storage = new MemoryStorage()
  vi.stubGlobal('window', { localStorage: storage, addEventListener: vi.fn(), removeEventListener: vi.fn() })
  __resetStoreForTests()
})

afterEach(() => vi.unstubAllGlobals())

const LEGACY = {
  sessions: [
    {
      id: 's2', skill: 'piano', activityId: 'meet-the-notes', startedAt: '2026-10-02T10:00:00.000Z', durationMs: 30000,
      inputMode: 'touch', score: 90, metrics: { total: 8, correct: 8, firstTry: 7, incorrect: 1, missed: 0, rhythm: 88 },
    },
    {
      id: 's1', skill: 'piano', activityId: 'meet-the-notes', startedAt: '2026-10-01T10:00:00.000Z', durationMs: 45000,
      inputMode: 'microphone', score: 62, metrics: { total: 8, correct: 6, firstTry: 5, incorrect: 2, missed: 2 },
    },
  ],
  badges: [{ id: 'first-practice', skill: 'piano', earnedAt: '2026-10-01T10:01:00.000Z' }],
}

describe('progress store', () => {
  it('starts empty', () => {
    expect(getProgress()).toEqual({ version: 2, attempts: [], badges: [] })
  })

  it('saves attempts, notifies subscribers and returns a stable snapshot', () => {
    const listener = vi.fn()
    subscribeProgress(listener)
    addAttempt(makeAttempt({ id: 'x' }))
    expect(listener).toHaveBeenCalledTimes(1)
    expect(getProgress().attempts.map((a) => a.id)).toEqual(['x'])
    expect(getProgress()).toBe(getProgress())
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).attempts).toHaveLength(1)
  })

  it('ignores a duplicate attempt id', () => {
    addAttempt(makeAttempt({ id: 'x' }))
    addAttempt(makeAttempt({ id: 'x', percent: 1 }))
    expect(getProgress().attempts).toHaveLength(1)
  })

  it('awards each badge once per subject', () => {
    awardBadges('piano', ['first-practice'])
    awardBadges('piano', ['first-practice', 'streak-3'])
    awardBadges('mathematics', ['first-practice'])
    expect(getProgress().badges.map((b) => `${b.subjectId}:${b.id}`)).toEqual([
      'piano:first-practice', 'piano:streak-3', 'mathematics:first-practice',
    ])
  })

  it('resets one subject only', () => {
    addAttempt(makeAttempt({ id: 'p' }))
    addAttempt(makeAttempt({ id: 'm', subjectId: 'mathematics' }))
    awardBadges('piano', ['first-practice'])
    resetSubject('piano')
    expect(getProgress().attempts.map((a) => a.id)).toEqual(['m'])
    expect(getProgress().badges).toEqual([])
  })

  it('keeps working in memory when storage is full or blocked', () => {
    storage.failWrites = true
    addAttempt(makeAttempt({ id: 'x' }))
    expect(getProgress().attempts.map((a) => a.id)).toEqual(['x'])
  })

  it('survives corrupt data', () => {
    storage.setItem(STORAGE_KEY, '{not json')
    expect(getProgress().attempts).toEqual([])
  })
})

describe('v1 → v2 migration (existing piano progress)', () => {
  it('converts legacy sessions into attempts in time order with attempt numbers', () => {
    const data = migrateV1(JSON.stringify(LEGACY))
    expect(data.attempts.map((a) => [a.id, a.attemptNumber, a.percent])).toEqual([
      ['s1', 1, 62],
      ['s2', 2, 90],
    ])
    expect(data.attempts[1]).toMatchObject({
      subjectId: 'piano', courseId: 'piano-beginner', topicId: 'piano-first-notes', activityId: 'meet-the-notes',
      status: 'submitted', score: 8, maxScore: 8, inputMode: 'touch', items: [], metrics: { rhythm: 88 },
      submittedAt: '2026-10-02T10:00:30.000Z',
    })
    expect(data.badges).toEqual([{ id: 'first-practice', subjectId: 'piano', earnedAt: '2026-10-01T10:01:00.000Z' }])
  })

  it('reads legacy data automatically and writes v2 on the next save, leaving v1 untouched', () => {
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(LEGACY))
    expect(getProgress().attempts).toHaveLength(2)
    addAttempt(makeAttempt({ id: 'new' }))
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).attempts.map((a: { id: string }) => a.id)).toEqual(['s1', 's2', 'new'])
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBe(JSON.stringify(LEGACY))
  })

  it('prefers v2 data when both exist', () => {
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(LEGACY))
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, attempts: [], badges: [] }))
    expect(getProgress().attempts).toEqual([])
  })

  it('tolerates malformed legacy data', () => {
    expect(migrateV1('oops').attempts).toEqual([])
    expect(migrateV1(JSON.stringify({ sessions: [{ foo: 1 }] })).attempts).toEqual([])
  })
})
