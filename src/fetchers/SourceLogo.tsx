// The small square logo on each Fetch metadata card: the source's mark,
// or its initials, on its own colour.

import { TrophyIcon } from '../icons'
import { SOURCE_LOGOS } from './sourceLogos'

/** Black marks on light colours, white on dark ones. */
function inkFor(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.68 ? '#111217' : '#ffffff'
}

export default function SourceLogo({ id }: { id: string }) {
  // Achievements gathers several platforms, so it gets the app's own trophy.
  if (id === 'achievements') {
    return <span className="ms-logo ms-logo-app" aria-hidden="true"><TrophyIcon size={15} /></span>
  }
  const logo = SOURCE_LOGOS[id]
  if (!logo) return <span className="ms-logo ms-logo-app" aria-hidden="true" />
  const ink = inkFor(logo.hex)
  return (
    <span className="ms-logo" style={{ background: logo.hex, color: ink }} aria-hidden="true">
      {logo.path
        ? <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d={logo.path} /></svg>
        : <span className={logo.initials!.length > 2 ? 'ms-initials small' : 'ms-initials'}>{logo.initials}</span>}
    </span>
  )
}
