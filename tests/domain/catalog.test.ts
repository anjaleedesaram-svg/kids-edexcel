import { describe, expect, it } from 'vitest'
import { allActivities, COURSES, coursesForSubject, getActivity, getSubject, SUBJECTS } from '@/lib/catalog'
import { SUBJECT_ROUTES } from '@/lib/catalog/routes'
import { PIANO_LESSONS } from '@/lib/piano/lessons'

describe('catalog', () => {
  it('lists piano as available and future subjects as coming soon', () => {
    expect(getSubject('piano')?.status).toBe('available')
    for (const id of ['mathematics', 'science', 'ict']) expect(getSubject(id)?.status).toBe('coming-soon')
  })

  it('exposes every piano lesson as a piano_lesson activity with the same id', () => {
    for (const lesson of PIANO_LESSONS) {
      const activity = getActivity(lesson.id)
      expect(activity).toMatchObject({
        kind: 'piano_lesson',
        subjectId: 'piano',
        courseId: 'piano-beginner',
        topicId: lesson.topicId,
        completionPercent: lesson.goalAccuracy,
        config: { lessonId: lesson.id },
      })
    }
    expect(coursesForSubject('piano')[0].topics.flatMap((t) => t.activities)).toHaveLength(PIANO_LESSONS.length)
  })

  it('has unique ids and consistent parent references', () => {
    const ids = allActivities().map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const course of COURSES) {
      expect(getSubject(course.subjectId)).toBeDefined()
      for (const topic of course.topics) {
        expect(topic.courseId).toBe(course.id)
        for (const a of topic.activities) expect([a.courseId, a.topicId, a.subjectId]).toEqual([course.id, topic.id, course.subjectId])
      }
    }
  })

  it('has a route for every available subject', () => {
    for (const s of SUBJECTS.filter((x) => x.status === 'available')) expect(SUBJECT_ROUTES[s.id]?.home).toBeTruthy()
  })
})
