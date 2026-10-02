import type { Metadata } from 'next'
import { PianoJourney } from '@/components/piano/piano-journey'
import { PianoShell } from '@/components/piano/piano-shell'

export const metadata: Metadata = { title: 'My Piano Journey' }

export default function PianoJourneyPage() {
  return (
    <PianoShell>
      <PianoJourney />
    </PianoShell>
  )
}
