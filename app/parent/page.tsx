import type { Metadata } from 'next'
import { ParentPianoView } from '@/components/piano/parent-piano-view'
import { PianoShell } from '@/components/piano/piano-shell'

export const metadata: Metadata = { title: 'Parent View — Piano Practice' }

export default function ParentPage() {
  return (
    <PianoShell>
      <ParentPianoView />
    </PianoShell>
  )
}
