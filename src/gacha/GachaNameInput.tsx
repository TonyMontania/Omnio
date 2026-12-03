// A name field that suggests the game's own characters and weapons
// (catalog.ts) besides the ones already on the roster. When more than one
// unit goes by the typed name (Ch'en and Ch'en the Holungday, the three
// Amiyas, the Traveler of each element, NIKKE's "Anis: Sparkling Summer"),
// their versions show under the field to pick from.

import { useEffect, useId, useMemo, useState } from 'react'
import type { GachaGame, GachaUnitKind } from '../types/gacha'
import { t } from '../i18n'
import { findInCatalog, hasCatalog, loadCatalog, type CatalogEntry } from './catalog'
import { kindLabel, rarityLabel } from './roster'

interface Props {
  game: GachaGame
  /** Kinds to suggest; all of the game's when left out. */
  kinds: GachaUnitKind[]
  value: string
  onChange: (name: string) => void
  /** A name from the game's list was typed or picked. */
  onPick?: (entry: CatalogEntry) => void
  /** Names to offer first (the roster). */
  known?: string[]
  placeholder?: string
  ariaLabel?: string
  autoFocus?: boolean
  className?: string
}

export default function GachaNameInput({ game, kinds, value, onChange, onPick, known = [], placeholder, ariaLabel, autoFocus, className }: Props) {
  const listId = useId()
  const [catalog, setCatalog] = useState<CatalogEntry[]>([])
  const [wantList, setWantList] = useState(false)
  const kindKey = kinds.join(',')
  useEffect(() => {
    if (!wantList) return
    let live = true
    const ks = kindKey.split(',') as GachaUnitKind[]
    void Promise.all(ks.filter((k) => hasCatalog(game.preset, k)).map((k) => loadCatalog(game.preset, k).catch(() => [])))
      .then((lists) => { if (live) setCatalog(lists.flat()) })
    return () => { live = false }
  }, [wantList, game.preset, kindKey])

  // Versions of the typed name: the name itself and "Name (…)" / "Name the …".
  const versions = useMemo(() => {
    const n = value.trim().toLowerCase()
    if (n.length < 2) return []
    const base = n.replace(/\s*\(.*\)$/, '')
    const list = catalog.filter((e) => {
      const m = e.name.toLowerCase()
      return m === base || m.startsWith(`${base} (`) || m.startsWith(`${base} the `) || m.startsWith(`${base} • `) || m.startsWith(`${base}: `)
    })
    return list.length > 1 ? list : []
  }, [catalog, value])

  const change = (v: string) => {
    onChange(v)
    const hit = findInCatalog(catalog, v)
    if (hit) onPick?.(hit)
  }
  const pick = (e: CatalogEntry) => { onChange(e.name); onPick?.(e) }
  const knownSet = new Set(known.map((k) => k.toLowerCase()))

  return (
    <span className={`gacha-name-input${className ? ` ${className}` : ''}`}>
      <input
        value={value}
        list={listId}
        onFocus={() => setWantList(true)}
        onChange={(e) => change(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        autoComplete="off"
      />
      <datalist id={listId}>
        {known.map((n) => <option key={`k-${n}`} value={n} />)}
        {catalog.filter((e) => !knownSet.has(e.name.toLowerCase())).map((e) => (
          <option key={`${e.kind}-${e.id}`} value={e.name}>{`${rarityLabel(game, e.rarity)} · ${kindLabel(e.kind, game)}`}</option>
        ))}
      </datalist>
      {versions.length > 0 && (
        <span className="gacha-name-versions" role="group" aria-label={t('Versions')}>
          <span className="gacha-attr-filter-label">{t('Versions')}</span>
          {versions.map((e) => (
            <button key={`${e.kind}-${e.id}`} type="button" className={e.name.toLowerCase() === value.trim().toLowerCase() ? 'pill active' : 'pill'} onClick={() => pick(e)}>
              {e.name} <small>{rarityLabel(game, e.rarity)}</small>
            </button>
          ))}
        </span>
      )}
    </span>
  )
}
