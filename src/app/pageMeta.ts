import type { ReactNode } from 'react'

export interface PageMeta {
  icon: ReactNode
  title: string
  count?: { n: number; unit: string }
  onBack?: () => void
  actions?: ReactNode
  chips?: { key: string; label: string; count: number; active: boolean; onClick: () => void; accent?: boolean }[]
}
