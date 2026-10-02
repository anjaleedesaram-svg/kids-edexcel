import type { Subject } from '@/lib/domain/types'

/**
 * Subjects shown on the home screen. Add a subject here, then add its
 * course(s) to lib/catalog/index.ts and set status to 'available'.
 */
export const SUBJECTS: Subject[] = [
  {
    id: 'piano',
    name: 'Piano',
    tagline: 'Play real notes and melodies',
    emoji: '🎹',
    color: 'var(--piano)',
    softColor: 'var(--piano-soft)',
    status: 'available',
  },
  {
    id: 'mathematics',
    name: 'Mathematics',
    tagline: 'Numbers, shapes and problem solving',
    emoji: '➗',
    color: 'var(--math)',
    softColor: 'var(--math-soft)',
    status: 'coming-soon',
  },
  {
    id: 'science',
    name: 'Science',
    tagline: 'Explore how the world works',
    emoji: '🔬',
    color: 'var(--science)',
    softColor: 'var(--science-soft)',
    status: 'coming-soon',
  },
  {
    id: 'ict',
    name: 'ICT',
    tagline: 'Computers, coding and staying safe online',
    emoji: '💻',
    color: 'var(--ict)',
    softColor: 'var(--ict-soft)',
    status: 'coming-soon',
  },
]
