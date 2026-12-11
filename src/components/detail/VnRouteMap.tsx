// Route diagram of a VN, drawn from the routes and endings the user
// tracks: the common route branches into each route, and each route
// into its endings. Seen endings are filled; a click marks one seen.

import type { VnEnding } from '../../types/entities'
import { t } from '../../i18n'
import { CheckIcon } from '../../icons'
import { formatDay } from '../../utils/format'

interface Props {
  endings: VnEnding[]
  onToggle?: (id: string) => void
}

function routesOf(endings: VnEnding[]): { route: string; endings: VnEnding[] }[] {
  const map = new Map<string, VnEnding[]>()
  for (const e of endings) {
    const key = (e.route ?? '').trim()
    map.set(key, [...(map.get(key) ?? []), e])
  }
  return [...map.entries()].map(([route, list]) => ({ route, endings: list }))
}

export default function VnRouteMap({ endings, onToggle }: Props) {
  const routes = routesOf(endings)
  const common = routes.find((r) => r.route === '')
  const branches = routes.filter((r) => r.route !== '')

  const Ending = ({ e }: { e: VnEnding }) => (
    <button
      type="button"
      className={e.seen ? 'vn-route-ending seen' : 'vn-route-ending'}
      disabled={!onToggle}
      onClick={() => onToggle?.(e.id)}
      title={[e.note, e.seenAt ? t('Seen {date}', { date: formatDay(e.seenAt) }) : null].filter(Boolean).join(' · ') || undefined}
      aria-pressed={e.seen}
    >
      {e.seen && <CheckIcon size={12} />}
      <span>{e.name || t('Untitled ending')}</span>
      {e.kind && <span className="vn-route-kind">{e.kind}</span>}
    </button>
  )

  return (
    <div className="vn-route-map">
      <div className="vn-route-root">
        <span className="vn-route-node">{t('Common route')}</span>
        {common && <div className="vn-route-endings">{common.endings.map((e) => <Ending key={e.id} e={e} />)}</div>}
      </div>
      {branches.length > 0 && (
        <ul className="vn-route-branches">
          {branches.map((r) => {
            const seen = r.endings.filter((e) => e.seen).length
            return (
              <li key={r.route}>
                <span className={seen > 0 ? 'vn-route-node reached' : 'vn-route-node'}>
                  {r.route}
                  <span className="vn-route-count">{seen}/{r.endings.length}</span>
                </span>
                <div className="vn-route-endings">{r.endings.map((e) => <Ending key={e.id} e={e} />)}</div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
