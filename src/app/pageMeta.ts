import type { ReactNode } from 'react'

// Top-bar meta a view publishes (title, count, chips, actions) so the
// app chrome renders it like a library page.
export interface PageMeta {
  icon: ReactNode
  title: string
  count?: { n: number; unit: string }
  onBack?: () => void
  actions?: ReactNode
  chips?: { key: string; label: string; count: number; active: boolean; onClick: () => void; accent?: boolean }[]
}
