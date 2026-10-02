import type { Metadata } from 'next'
import { PianoHome } from '@/components/piano/piano-home'
import { PianoShell } from '@/components/piano/piano-shell'

export const metadata: Metadata = { title: 'Piano Lessons' }

export default function PianoPage() {
  return (
    <PianoShell>
      <PianoHome />
    </PianoShell>
  )
}
