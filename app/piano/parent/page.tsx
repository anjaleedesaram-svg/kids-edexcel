import type { Metadata } from 'next'
import { ParentPianoView } from '@/components/piano/parent-piano-view'
import { PianoShell } from '@/components/piano/piano-shell'

export const metadata: Metadata = { title: 'Piano Progress · Parent View' }

export default function PianoParentPage() {
  return (
    <PianoShell>
      <ParentPianoView />
    </PianoShell>
  )
}
