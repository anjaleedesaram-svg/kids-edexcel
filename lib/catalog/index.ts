/**
 * Content catalogue: subjects and their courses. Today it is assembled from
 * typed files in the repo; later the same functions can read from a database.
 */

import type { Activity, Course, ID, Topic } from '@/lib/domain/types'
import { pianoCourse } from '@/lib/piano/course'
import { SUBJECTS } from './subjects'

export { SUBJECTS }

export const COURSES: Course[] = [pianoCourse]

export function getSubject(id: ID) {
  return SUBJECTS.find((s) => s.id === id)
}

export function coursesForSubject(subjectId: ID) {
  return COURSES.filter((c) => c.subjectId === subjectId)
}

export function getCourse(id: ID) {
  return COURSES.find((c) => c.id === id)
}

export function allTopics(): Topic[] {
  return COURSES.flatMap((c) => c.topics)
}

export function allActivities(): Activity[] {
  return allTopics().flatMap((t) => t.activities)
}

export function getActivity(id: ID) {
  return allActivities().find((a) => a.id === id)
}
