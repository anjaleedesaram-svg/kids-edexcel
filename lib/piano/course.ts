/** The piano course expressed in the generic Course → Topic → Activity model. */

import type { Activity, Course } from '@/lib/domain/types'
import { PIANO_LESSONS, PIANO_TOPICS } from './lessons'

export const PIANO_SUBJECT_ID = 'piano'
export const PIANO_COURSE_ID = 'piano-beginner'

export const pianoCourse: Course = {
  id: PIANO_COURSE_ID,
  subjectId: PIANO_SUBJECT_ID,
  curriculumId: 'skillsteps',
  levelId: 'beginner',
  title: 'Beginner Piano',
  description: 'Find the notes and play your first melodies.',
  plannedDays: 365,
  topics: PIANO_TOPICS.map((t, i) => ({
    id: t.id,
    courseId: PIANO_COURSE_ID,
    title: t.title,
    sortOrder: i,
    activities: PIANO_LESSONS.filter((l) => l.topicId === t.id).map(
      (l): Activity<'piano_lesson'> => ({
        // Activity id = lesson id, so existing saved progress keeps matching
        id: l.id,
        kind: 'piano_lesson',
        subjectId: PIANO_SUBJECT_ID,
        courseId: PIANO_COURSE_ID,
        topicId: t.id,
        title: l.title,
        sortOrder: l.number,
        estimatedMinutes: 5,
        completionPercent: l.goalAccuracy,
        config: { lessonId: l.id },
      }),
    ),
  })),
}
