import type { Metadata } from 'next'
import { AppShell } from '@/components/common/app-shell'
import { ParentHub } from '@/components/learning/parent-hub'

export const metadata: Metadata = { title: 'Parent View' }

export default function ParentPage() {
  return (
    <AppShell>
      <ParentHub />
    </AppShell>
  )
}
