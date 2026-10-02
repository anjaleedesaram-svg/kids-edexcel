import { PianoHome } from '@/components/piano/piano-home'
import { PianoShell } from '@/components/piano/piano-shell'

export default function HomePage() {
  return (
    <PianoShell>
      <PianoHome />
    </PianoShell>
  )
}
