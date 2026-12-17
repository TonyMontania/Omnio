// Fetch metadata → Steam for games: the Steam Deck and ProtonDB ratings,
// and the screenshots Steam took of the game, in one window. Nothing is
// saved until Done; the ✕ leaves the game as it was.

import { useEffect, useState } from 'react'
import type { DeckCompat, ProtonRating, Screenshot, StoreLink } from '../../types/entities'
import { plural, t } from '../../i18n'
import { CheckIcon } from '../../icons'
import { convertFileSrc, isTauriHost } from '../../utils/ipc-shim'
import { parseSteamAppId, steamAppIdFromLinks } from '../../utils/steamAchievements'
import { importSteamShots, listSteamShots, newShots, type SteamShot } from '../../utils/steamScreenshots'
import FetchWindow from './FetchWindow'

interface Props {
  gameTitle: string
  categoryId: string
  storeLinks: StoreLink[]
  onStoreLinks: (next: StoreLink[]) => void
  deckCompat?: DeckCompat
  onDeckCompat: (next: DeckCompat | undefined) => void
  protonRating?: ProtonRating
  onProtonRating: (next: ProtonRating | undefined) => void
  screenshots: Screenshot[]
  onScreenshots: (next: Screenshot[]) => void
  onClose: () => void
}

type Tab = 'compat' | 'shots'

const DECK_LABEL: Record<DeckCompat, string> = {
  verified: 'Verified', playable: 'Playable', unsupported: 'Unsupported', unknown: 'Unknown',
}
const PROTON_LABEL: Record<ProtonRating, string> = {
  platinum: 'Platinum', gold: 'Gold', silver: 'Silver', bronze: 'Bronze', borked: 'Borked',
}
const GOOD = 'var(--status-played)'
const FAIR = 'var(--status-completed)'
const BAD = 'var(--danger)'
const DECK_TONE: Record<DeckCompat, string> = { verified: GOOD, playable: FAIR, unsupported: BAD, unknown: 'var(--text-dim)' }
const PROTON_TONE: Record<ProtonRating, string> = { platinum: GOOD, gold: FAIR, silver: FAIR, bronze: BAD, borked: BAD }

function Rating({ label, tone }: { label: string; tone: string }) {
  return <span className="fetch-rating" style={{ color: tone, background: `color-mix(in srgb, ${tone} 16%, transparent)` }}>{label}</span>
}

export default function SteamFetcher(props: Props) {
  const { gameTitle, categoryId, storeLinks, deckCompat, protonRating, screenshots, onClose } = props
  const desktop = isTauriHost()
  const linked = steamAppIdFromLinks(storeLinks)
  // The id typed here, when the game has no Steam link or it's being changed.
  const [typed, setTyped] = useState('')
  const [editing, setEditing] = useState(!linked)
  const appId = editing ? parseSteamAppId(typed) : linked
  const [tab, setTab] = useState<Tab>('compat')

  // Ratings found on Steam and ProtonDB; null while looking.
  const [compat, setCompat] = useState<{ deck: DeckCompat | null; proton: ProtonRating | null } | null>(null)
  const [compatError, setCompatError] = useState('')
  // Screenshots on Steam not yet in the gallery, and the ones ticked.
  const [shots, setShots] = useState<SteamShot[] | null>(null)
  const [shotsError, setShotsError] = useState('')
  const [ticked, setTicked] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!desktop || !appId) return
    let alive = true
    setCompat(null); setCompatError(''); setShots(null); setShotsError('')
    window.ipcRenderer.invoke('compat:lookup', Number(appId))
      .then((r) => { if (alive) setCompat(r as { deck: DeckCompat | null; proton: ProtonRating | null }) })
      .catch((e) => { if (alive) setCompatError(t("Couldn't look it up: {error}", { error: String(e) })) })
    listSteamShots(appId)
      .then((files) => {
        if (!alive) return
        // Newest first, like the gallery; all ticked to start with.
        const fresh = newShots(files, screenshots).reverse()
        setShots(fresh)
        setTicked(new Set(fresh.map((f) => f.path)))
      })
      .catch((e) => {
        if (!alive) return
        const msg = e instanceof Error ? e.message : String(e)
        setShotsError(msg === 'no-steam' ? t("Steam wasn't found on this computer.") : msg)
      })
    return () => { alive = false }
    // Screenshots only matter for the first look; Done re-reads nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desktop, appId])

  const toggle = (path: string) => setTicked((prev) => {
    const next = new Set(prev)
    if (next.has(path)) next.delete(path); else next.add(path)
    return next
  })

  // Files outside the library load through Tauri's asset protocol, as assetSrc does.
  const thumbOf = (f: SteamShot) => convertFileSrc(f.thumb || f.path) ?? undefined

  const done = async () => {
    setSaving(true)
    try {
      if (editing && appId && appId !== linked) {
        const url = `https://store.steampowered.com/app/${appId}/`
        const steam = storeLinks.find((l) => l.store === 'steam')
        props.onStoreLinks(steam
          ? storeLinks.map((l) => (l.id === steam.id ? { ...l, url } : l))
          : [...storeLinks, { id: crypto.randomUUID(), store: 'steam', url }])
      }
      if (compat?.deck) props.onDeckCompat(compat.deck)
      if (compat?.proton) props.onProtonRating(compat.proton)
      const chosen = (shots ?? []).filter((f) => ticked.has(f.path))
      if (chosen.length > 0 && gameTitle.trim()) {
        // importSteamShots takes them oldest first and hands back newest first.
        const { added } = await importSteamShots([...chosen].reverse(), categoryId, gameTitle.trim())
        if (added.length > 0) props.onScreenshots([...added, ...screenshots])
      }
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const tickedCount = (shots ?? []).filter((f) => ticked.has(f.path)).length

  return (
    <FetchWindow title={gameTitle.trim() ? `Steam · ${gameTitle.trim()}` : 'Steam'} onClose={onClose} onDone={done} saving={saving} wide={tab === 'shots'}>
      {!desktop ? (
        <p className="hint">{t('Steam ratings and screenshots need the desktop app.')}</p>
      ) : (
        <>
          {editing ? (
            <div className="fetch-search-row">
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={t("The game's Steam store link or app ID")}
                aria-label={t("The game's Steam store link or app ID")}
                autoFocus
              />
              {linked && <button type="button" className="secondary-btn" onClick={() => { setEditing(false); setTyped('') }}>{t('Cancel')}</button>}
            </div>
          ) : (
            <p className="fetch-selected-game">
              <span>{t('Steam app {id}, from the Steam link in Stores', { id: linked ?? '' })}</span>
              <button type="button" className="link-btn" onClick={() => setEditing(true)}>{t('Change')}</button>
            </p>
          )}
          {editing && typed.trim() && !appId && <p className="hint" style={{ color: 'var(--danger)' }}>{t('That is not a Steam store link or app ID.')}</p>}
          {editing && appId && appId !== linked && <p className="hint">{t('Done saves this link in Stores.')}</p>}

          {appId && (
            <>
              <div className="seg sgdb-kind-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={tab === 'compat'} className={tab === 'compat' ? 'on' : ''} onClick={() => setTab('compat')}>{t('Compatibility')}</button>
                <button type="button" role="tab" aria-selected={tab === 'shots'} className={tab === 'shots' ? 'on' : ''} onClick={() => setTab('shots')}>
                  {t('Screenshots')}{tickedCount > 0 && <CheckIcon size={13} />}
                </button>
              </div>

              {tab === 'compat' && (
                compatError ? <p className="hint" style={{ color: 'var(--danger)' }}>{compatError}</p>
                  : !compat ? <p className="hint">{t('Looking up…')}</p>
                  : (
                    <>
                      <ul className="fetch-pick-list">
                        <li className="fetch-pick-row">
                          <span className="fetch-pick-main">{t('Steam Deck')}</span>
                          {compat.deck ? <Rating label={t(DECK_LABEL[compat.deck])} tone={DECK_TONE[compat.deck]} /> : <span className="fetch-pick-meta">{t('No rating yet')}</span>}
                          <span className="fetch-pick-meta">{t('now: {value}', { value: deckCompat ? t(DECK_LABEL[deckCompat]) : t('not tracked') })}</span>
                        </li>
                        <li className="fetch-pick-row">
                          <span className="fetch-pick-main">{t('ProtonDB')}</span>
                          {compat.proton ? <Rating label={t(PROTON_LABEL[compat.proton])} tone={PROTON_TONE[compat.proton]} /> : <span className="fetch-pick-meta">{t('No rating yet')}</span>}
                          <span className="fetch-pick-meta">{t('now: {value}', { value: protonRating ? t(PROTON_LABEL[protonRating]) : t('not tracked') })}</span>
                        </li>
                      </ul>
                      <p className="hint">{compat.deck || compat.proton ? t('Done saves both ratings to the game.') : t('Neither ProtonDB nor Steam has a rating for this game yet.')}</p>
                    </>
                  )
              )}

              {tab === 'shots' && (
                shotsError ? <p className="hint" style={{ color: 'var(--danger)' }}>{shotsError}</p>
                  : !shots ? <p className="hint">{t('Looking up…')}</p>
                  : shots.length === 0 ? <p className="hint">{t('No new Steam screenshots for this game.')}</p>
                  : (
                    <>
                      <p className="hint fetch-hit-count">
                        {plural(shots.length, '{n} new screenshot on Steam', '{n} new screenshots on Steam')}
                        {' · '}{t('{n} ticked', { n: tickedCount })}
                        {' · '}
                        <button type="button" className="link-btn" onClick={() => setTicked(tickedCount === shots.length ? new Set() : new Set(shots.map((f) => f.path)))}>
                          {tickedCount === shots.length ? t('Untick all') : t('Tick all')}
                        </button>
                      </p>
                      <div className="fetch-asset-grid heroes">
                        {shots.map((f) => (
                          <button
                            key={f.path}
                            type="button"
                            className={ticked.has(f.path) ? 'fetch-asset picked' : 'fetch-asset'}
                            onClick={() => toggle(f.path)}
                            aria-pressed={ticked.has(f.path)}
                            title={f.name}
                          >
                            <img src={thumbOf(f)} alt="" loading="lazy" />
                            {ticked.has(f.path) && <span className="fetch-asset-tick"><CheckIcon size={14} /></span>}
                          </button>
                        ))}
                      </div>
                      {!gameTitle.trim() && <p className="hint" style={{ color: 'var(--danger)' }}>{t('Give the game a title before adding screenshots.')}</p>}
                    </>
                  )
              )}
            </>
          )}
        </>
      )}
    </FetchWindow>
  )
}
