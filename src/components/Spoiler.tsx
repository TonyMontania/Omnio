// Text that may spoil something you haven't seen yet: episode and chapter
// titles past where you are. With "Hide spoilers" on it shows blurred
// until clicked.

import { createContext, useContext, useState, type ReactNode } from 'react'
import { t } from '../i18n'

export const SpoilerContext = createContext(false)

export default function Spoiler({ hide, children }: { hide: boolean; children: ReactNode }) {
  const enabled = useContext(SpoilerContext)
  const [shown, setShown] = useState(false)
  if (!enabled || !hide || shown) return <>{children}</>
  return (
    <button
      type="button"
      className="spoiler-blur"
      onClick={(e) => { e.stopPropagation(); setShown(true) }}
      title={t('Hidden to avoid spoilers. Click to show it.')}
      aria-label={t('Hidden to avoid spoilers. Click to show it.')}
    >
      <span aria-hidden>{children}</span>
    </button>
  )
}
