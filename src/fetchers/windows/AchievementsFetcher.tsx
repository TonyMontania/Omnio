// Fetch metadata → Achievements for games: one tab per platform (Steam,
// Xbox, PlayStation, RetroAchievements) that imports or updates the
// game's achievement list, as the Play & achievements tab does. The list
// changes here first; Done saves it, the ✕ leaves the game as it was.

import { useState } from 'react'
import type { Achievement, StoreLink } from '../../types/entities'
import { getLanguage, plural, t } from '../../i18n'
import { CheckIcon } from '../../icons'
import { fetchSteamAchievements, mergeSteamAchievements, parseSteamAppId, steamAppIdFromLinks } from '../../utils/steamAchievements'
import {
  consoleGames, hasPsnAccount, hasRaAccount, hasSteamAccount, hasXboxAccount, importFromConsole, importFromRetroAchievements,
  AchievementSyncError, parseRaGameId, psnGameFrom, raGameIdFrom, rankConsoleGames, syncAchievementUnlocks, syncErrorText, xboxGameFrom,
  type AchievementAccounts, type ConsoleGame, type ConsoleKind,
} from '../../utils/achievementSync'
import FetchWindow from './FetchWindow'
import FetchErrorNote from '../../components/FetchErrorNote'

interface Props {
  gameTitle: string
  storeLinks: StoreLink[]
  achievements: Achievement[]
  onAchievements: (next: Achievement[]) => void
  accounts: AchievementAccounts
  onClose: () => void
}

type Tab = 'steam' | ConsoleKind | 'ra'

const TAB_LABEL: Record<Tab, string> = { steam: 'Steam', xbox: 'Xbox', psn: 'PlayStation', ra: 'RetroAchievements' }

/** Errors the achievement sync names get its own words; the rest are explained. */
function errorStatus(e: unknown): { error: true; text: string; raw?: unknown } {
  return e instanceof AchievementSyncError ? { error: true, text: syncErrorText(e, t) } : { error: true, text: '', raw: e }
}

export default function AchievementsFetcher({ gameTitle, storeLinks, achievements, onAchievements, accounts, onClose }: Props) {
  const [list, setList] = useState<Achievement[]>(achievements)
  const [busy, setBusy] = useState(false)
  // `raw` is set for errors Omnio has no own words for; they get explained.
  const [status, setStatus] = useState<{ error: boolean; text: string; raw?: unknown } | null>(null)
  // Which platforms changed the list in this window, for the tab ticks.
  const [touched, setTouched] = useState<Set<Tab>>(new Set())

  const psnGame = psnGameFrom(list)
  const xboxGame = xboxGameFrom(list)
  const raGame = raGameIdFrom(list)
  const linkedTo: Tab | null = psnGame ? 'psn' : xboxGame ? 'xbox' : raGame ? 'ra' : null
  const [tab, setTab] = useState<Tab>(linkedTo ?? 'steam')

  const linkedAppId = steamAppIdFromLinks(storeLinks)
  const [appInput, setAppInput] = useState('')
  const [raInput, setRaInput] = useState('')
  const [pick, setPick] = useState<{ kind: ConsoleKind; games: ConsoleGame[]; chosen: string } | null>(null)

  const run = async (source: Tab, work: () => Promise<Achievement[]>, message: (next: Achievement[]) => string) => {
    setBusy(true)
    setStatus(null)
    try {
      const next = await work()
      setList(next)
      setTouched((prev) => new Set(prev).add(source))
      setStatus({ error: false, text: message(next) })
    } catch (e) {
      setStatus(errorStatus(e))
    } finally {
      setBusy(false)
    }
  }

  // -- Steam -------------------------------------------------------
  const steamAppId = linkedAppId ?? parseSteamAppId(appInput)
  const fromSteam = () => {
    if (!steamAppId) {
      setStatus({ error: true, text: t('Add the game\'s Steam store link, or paste its Steam app ID or URL here.') })
      return
    }
    void run('steam', async () => mergeSteamAchievements(list, await fetchSteamAchievements(steamAppId, getLanguage()), () => crypto.randomUUID()),
      (next) => plural(next.length, 'Imported {n} achievement from Steam.', 'Imported {n} achievements from Steam.'))
  }
  const syncSteam = () => {
    const links = linkedAppId || !steamAppId ? storeLinks : [{ id: 'typed', store: 'steam', url: `https://store.steampowered.com/app/${steamAppId}/` } as StoreLink]
    void run('steam', () => syncAchievementUnlocks(list, links, accounts, getLanguage()),
      (next) => plural(next.filter((a) => a.unlockedAt).length, '{n} achievement unlocked.', '{n} achievements unlocked.'))
  }
  const steamImported = list.some((e) => e.apiName && !/^(ra|psn|xbox):/.test(e.apiName))

  // -- Xbox / PlayStation -----------------------------------------
  const importConsole = (kind: ConsoleKind, game: { id: string; service?: string }) => {
    void run(kind, async () => {
      const next = await importFromConsole(list, kind, game, accounts, getLanguage())
      setPick(null)
      return next
    }, (next) => plural(next.length, 'Imported {n} achievement from {source}.', 'Imported {n} achievements from {source}.', { source: TAB_LABEL[kind] }))
  }
  const findConsoleGame = async (kind: ConsoleKind) => {
    setBusy(true)
    setStatus(null)
    try {
      const games = rankConsoleGames(await consoleGames(kind, accounts), gameTitle)
      if (games.length === 0) setStatus({ error: true, text: t('No games with achievements on this account.') })
      else setPick({ kind, games, chosen: games[0].id })
    } catch (e) {
      setStatus(errorStatus(e))
    } finally {
      setBusy(false)
    }
  }

  // -- RetroAchievements ------------------------------------------
  const fromRa = () => {
    const game = raGame ?? parseRaGameId(raInput)
    if (!game) { setStatus({ error: true, text: t('Paste the game\'s RetroAchievements ID or URL.') }); return }
    void run('ra', () => importFromRetroAchievements(list, game, accounts),
      (next) => plural(next.length, 'Imported {n} achievement from RetroAchievements.', 'Imported {n} achievements from RetroAchievements.'))
  }

  const hasAccount: Record<Tab, boolean> = {
    steam: true,
    xbox: hasXboxAccount(accounts),
    psn: hasPsnAccount(accounts),
    ra: hasRaAccount(accounts),
  }
  const unlocked = list.filter((a) => a.unlockedAt).length

  const noAccount = (
    <ul className="fetch-pick-list">
      <li className="fetch-pick-row needs-account">
        <span className="fetch-pick-main">{t('{source} · no account', { source: TAB_LABEL[tab] })}</span>
        <span className="fetch-pick-meta">{t('Add it in Settings → Integrations')}</span>
      </li>
    </ul>
  )
  // A list that came from one console stays with it, as in the editor.
  const otherConsole = linkedTo && linkedTo !== tab && tab !== 'steam'
    ? <p className="hint">{t('This game\'s achievements come from {source}.', { source: TAB_LABEL[linkedTo] })}</p>
    : null

  return (
    <FetchWindow
      title={gameTitle.trim() ? t('Achievements · {title}', { title: gameTitle.trim() }) : t('Achievements')}
      onClose={onClose}
      onDone={() => { onAchievements(list); onClose() }}
      saving={busy}
    >
      <p className="fetch-selected-game">
        <span>{list.length > 0
          ? t('{total} achievements · {unlocked} unlocked', { total: list.length, unlocked })
          : t('No achievements in the list yet')}</span>
      </p>
      <div className="seg sgdb-kind-tabs" role="tablist">
        {(['steam', 'xbox', 'psn', 'ra'] as Tab[]).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setStatus(null) }}>
            {TAB_LABEL[k]}{touched.has(k) && <CheckIcon size={13} />}
          </button>
        ))}
      </div>

      {tab === 'steam' && (
        <>
          {!linkedAppId && (
            <div className="fetch-search-row">
              <input value={appInput} onChange={(e) => setAppInput(e.target.value)} placeholder={t('Steam app ID or store URL')} aria-label={t('Steam app ID or store URL')} />
            </div>
          )}
          <ul className="fetch-pick-list">
            <li className="fetch-pick-row">
              <span className="fetch-pick-main">{steamAppId ? t('Steam app {id}', { id: steamAppId }) : 'Steam'}</span>
              <button type="button" className="secondary-btn compact" onClick={fromSteam} disabled={busy}>
                {steamImported ? t('Update from Steam') : t('Import from Steam')}
              </button>
              {hasSteamAccount(accounts) && !linkedTo && (
                <button type="button" className="secondary-btn compact" onClick={syncSteam} disabled={busy}>{t('Sync my unlocks')}</button>
              )}
            </li>
          </ul>
          {!hasSteamAccount(accounts) && <p className="hint">{t('Your own unlocks need your Steam account in Settings → Integrations.')}</p>}
        </>
      )}

      {(tab === 'xbox' || tab === 'psn') && (
        !hasAccount[tab] ? noAccount
          : otherConsole ?? (
            pick && pick.kind === tab ? (
              <>
                <p className="hint">{t('Pick the game on your {source} account.', { source: TAB_LABEL[tab] })}</p>
                <ul className="fetch-pick-list">
                  {pick.games.slice(0, 12).map((g) => (
                    <li key={g.id}>
                      <label>
                        <input type="radio" name="console-game" checked={pick.chosen === g.id} onChange={() => setPick({ ...pick, chosen: g.id })} />
                        <span className="fetch-pick-main">{g.name}</span>
                        <span className="fetch-pick-meta">{[g.platform, g.total ? `${g.earned ?? 0}/${g.total}` : null].filter(Boolean).join(' · ')}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="fetch-search-row">
                  <button type="button" className="secondary-btn" disabled={busy} onClick={() => {
                    const game = pick.games.find((g) => g.id === pick.chosen)
                    if (game) importConsole(tab, game)
                  }}>{busy ? t('Importing…') : t('Import')}</button>
                  <button type="button" className="secondary-btn" onClick={() => setPick(null)}>{t('Cancel')}</button>
                </div>
              </>
            ) : (
              <ul className="fetch-pick-list">
                <li className="fetch-pick-row">
                  <span className="fetch-pick-main">{TAB_LABEL[tab]}</span>
                  <button type="button" className="secondary-btn compact" disabled={busy} onClick={() => {
                    const linkedGame = tab === 'psn' ? psnGame : xboxGame ? { id: xboxGame } : null
                    if (linkedGame) importConsole(tab, linkedGame)
                    else void findConsoleGame(tab)
                  }}>
                    {(tab === 'psn' ? psnGame : xboxGame) ? t('Update from {source}', { source: TAB_LABEL[tab] }) : t('Import from {source}', { source: TAB_LABEL[tab] })}
                  </button>
                </li>
              </ul>
            )
          )
      )}

      {tab === 'ra' && (
        !hasAccount.ra ? noAccount
          : otherConsole ?? (
            <>
              {!raGame && (
                <div className="fetch-search-row">
                  <input value={raInput} onChange={(e) => setRaInput(e.target.value)} placeholder={t('RetroAchievements game ID or URL')} aria-label={t('RetroAchievements game ID or URL')} />
                </div>
              )}
              <ul className="fetch-pick-list">
                <li className="fetch-pick-row">
                  <span className="fetch-pick-main">{raGame ? t('RetroAchievements game {id}', { id: raGame }) : 'RetroAchievements'}</span>
                  <button type="button" className="secondary-btn compact" onClick={fromRa} disabled={busy}>
                    {raGame ? t('Update from RetroAchievements') : t('Import from RetroAchievements')}
                  </button>
                </li>
              </ul>
            </>
          )
      )}

      {busy && !pick && <p className="hint">{t('Importing…')}</p>}
      {status && (status.raw !== undefined
        ? <FetchErrorNote error={status.raw} source={TAB_LABEL[tab]} />
        : <p className={status.error ? 'hint sync-error' : 'hint'}>{status.text}</p>)}
    </FetchWindow>
  )
}
