import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PianoPractice } from '@/components/piano/piano-practice'
import { PianoShell } from '@/components/piano/piano-shell'
import { getLesson, PIANO_LESSONS } from '@/lib/piano/lessons'

export function generateStaticParams() {
  return PIANO_LESSONS.map((l) => ({ id: l.id }))
}

export const dynamicParams = false

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const lesson = getLesson((await params).id)
  return { title: lesson ? `${lesson.title} — Piano Practice` : 'Piano Practice' }
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const lesson = getLesson((await params).id)
  if (!lesson) notFound()
  return (
    <PianoShell bottomNav={false}>
      <PianoPractice key={lesson.id} lesson={lesson} />
    </PianoShell>
  )
}
