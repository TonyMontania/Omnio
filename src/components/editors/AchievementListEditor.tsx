// Detailed achievements editor for a Game. Coexists with the flat
// achievementsUnlocked / achievementsTotal string counters — those stay
// as the fast summary; this array is the deep list, typed in by hand or
// imported from Steam (names, descriptions and icons in the app's
// language, English where the game has no translation).
//
// Rows are split into the base game and sections (DLC), which Steam
// fills in when the developer grouped them and the user can set per row.
// Each row: icon, name, optional description, section, unlock date,
// Steam's unlock rate and an Unlocked toggle.

import { useState } from 'react'
import type { Achievement, StoreLink } from '../../types'
import { getLanguage, plural, t } from '../../i18n'
import { AchievementIcon, AchievementRarity } from '../AchievementParts'
import { CheckIcon, TrashIcon } from '../../icons'
import { fetchSteamAchievements, groupAchievements, isSpoiler, mergeSteamAchievements, parseSteamAppId } from '../../utils/steamAchievements'
import { consoleGames, hasPsnAccount, hasXboxAccount, importFromConsole, psnGameFrom, rankConsoleGames, xboxGameFrom, type ConsoleGame, type ConsoleKind } from '../../utils/achievementSync'
import { hasRaAccount, hasSteamAccount, importFromRetroAchievements, parseRaGameId, raGameIdFrom, syncAchievementUnlocks, syncErrorText, type AchievementAccounts } from '../../utils/achievementSync'

type Props = {
  entries: Achievement[]
  onChange: (next: Achievement[]) => void
  /** App id from the game's Steam store link, when it has one. */
  steamAppId?: string | null
  /** Called with Steam's achievement count after an import. */
  onTotalChange?: (total: number) => void
  /** The player's Steam / RetroAchievements accounts, for their unlocks. */
  accounts?: AchievementAccounts
  storeLinks?: StoreLink[]
  /** The game's title, to put the matching console game first. */
  gameTitle?: string
}

export default function AchievementListEditor({ entries, onChange, steamAppId, onTotalChange, accounts, storeLinks, gameTitle }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [manualAppId, setManualAppId] = useState('')
  const [importing, setImporting] = useState(false)
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null)
  // Bulk editing: pick achievements, then move them to the base game or a
  // named section (a DLC), or mark them all unlocked / locked at once.
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkSection, setBulkSection] = useState('')
  const toggleSelected = (id: string) => setSelected((prev) => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })
  const applyToSelected = (patch: (a: Achievement) => Achievement) => {
    onChange(entries.map((e) => (selected.has(e.id) ? patch(e) : e)))
    setSelected(new Set())
  }
  const today = () => new Date().toISOString().slice(0, 10)

  const add = () => {
    if (!name.trim()) return
    onChange([...entries, { id: crypto.randomUUID(), name: name.trim(), description: description.trim() || undefined }])
    setName(''); setDescription('')
  }
  const remove = (id: string) => onChange(entries.filter((e) => e.id !== id))
  const toggleUnlocked = (id: string) => {
    onChange(entries.map((e) => {
      if (e.id !== id) return e
      return e.unlockedAt ? { ...e, unlockedAt: undefined } : { ...e, unlockedAt: new Date().toISOString().slice(0, 10) }
    }))
  }
  const updateField = <K extends keyof Achievement>(id: string, key: K, value: Achievement[K]) => {
    onChange(entries.map((e) => (e.id === id ? { ...e, [key]: value } : e)))
  }

  const importFromSteam = async () => {
    const appId = steamAppId ?? parseSteamAppId(manualAppId)
    if (!appId) {
      setStatus({ error: true, text: t('Add the game\'s Steam store link, or paste its Steam app ID or URL here.') })
      return
    }
    setImporting(true)
    setStatus(null)
    try {
      const list = await fetchSteamAchievements(appId, getLanguage())
      onChange(mergeSteamAchievements(entries, list, () => crypto.randomUUID()))
      onTotalChange?.(list.length)
      setStatus({ error: false, text: plural(list.length, 'Imported {n} achievement from Steam.', 'Imported {n} achievements from Steam.') })
    } catch (e) {
      setStatus({ error: true, text: t('Steam import failed: {error}', { error: e instanceof Error ? e.message : String(e) }) })
    } finally {
      setImporting(false)
    }
  }

  // The player's own unlocks, with exact times, from Steam or RetroAchievements.
  const raGame = raGameIdFrom(entries)
  const [raInput, setRaInput] = useState('')
  const syncUnlocks = async () => {
    setImporting(true)
    setStatus(null)
    try {
      const links = storeLinks?.length || !manualAppId ? storeLinks : [{ id: 'manual', store: 'steam', url: manualAppId } as StoreLink]
      const next = await syncAchievementUnlocks(entries, links, accounts ?? {}, getLanguage())
      onChange(next)
      onTotalChange?.(next.length)
      setStatus({ error: false, text: plural(next.filter((a) => a.unlockedAt).length, '{n} achievement unlocked.', '{n} achievements unlocked.') })
    } catch (e) {
      setStatus({ error: true, text: syncErrorText(e, t) })
    } finally {
      setImporting(false)
    }
  }
  const importRa = async () => {
    const game = raGame ?? parseRaGameId(raInput)
    if (!game) { setStatus({ error: true, text: t('Paste the game\'s RetroAchievements ID or URL.') }); return }
    setImporting(true)
    setStatus(null)
    try {
      const next = await importFromRetroAchievements(entries, game, accounts ?? {})
      onChange(next)
      onTotalChange?.(next.length)
      setStatus({ error: false, text: plural(next.length, 'Imported {n} achievement from RetroAchievements.', 'Imported {n} achievements from RetroAchievements.') })
    } catch (e) {
      setStatus({ error: true, text: syncErrorText(e, t) })
    } finally {
      setImporting(false)
    }
  }

  // Trophies / achievements from the player's PlayStation or Xbox account.
  const psnGame = psnGameFrom(entries)
  const xboxGame = xboxGameFrom(entries)
  const [pick, setPick] = useState<{ kind: ConsoleKind; games: ConsoleGame[]; chosen: string } | null>(null)
  const consoleName = (kind: ConsoleKind) => (kind === 'psn' ? 'PlayStation' : 'Xbox')
  const importConsole = async (kind: ConsoleKind, game: { id: string; service?: string }) => {
    setImporting(true)
    setStatus(null)
    try {
      const next = await importFromConsole(entries, kind, game, accounts ?? {}, getLanguage())
      onChange(next)
      onTotalChange?.(next.length)
      setPick(null)
      setStatus({ error: false, text: plural(next.length, 'Imported {n} achievement from {source}.', 'Imported {n} achievements from {source}.', { source: consoleName(kind) }) })
    } catch (e) {
      setStatus({ error: true, text: syncErrorText(e, t) })
    } finally {
      setImporting(false)
    }
  }
  const startConsole = async (kind: ConsoleKind) => {
    const linked = kind === 'psn' ? psnGame : xboxGame ? { id: xboxGame } : null
    if (linked) { await importConsole(kind, linked); return }
    setImporting(true)
    setStatus(null)
    try {
      const games = rankConsoleGames(await consoleGames(kind, accounts ?? {}), gameTitle ?? '')
      if (games.length === 0) setStatus({ error: true, text: t('No games with achievements on this account.') })
      else setPick({ kind, games, chosen: games[0].id })
    } catch (e) {
      setStatus({ error: true, text: syncErrorText(e, t) })
    } finally {
      setImporting(false)
    }
  }
  const showConsoles = hasPsnAccount(accounts) || hasXboxAccount(accounts)

  const unlockedCount = entries.filter((e) => e.unlockedAt).length
  const sections = groupAchievements(entries)
  const sectionNames = sections.map((sec) => sec.group).filter((g): g is string => !!g)

  return (
    <div className="field-group">
      <label>{t('Achievement list')}{' '}<span style={{ fontSize: 11, color: 'var(--text-dim)', marginLeft: 6 }}>{t('{unlockedCount} / {entries} unlocked', { unlockedCount: unlockedCount, entries: entries.length })}</span></label>
      <div className="achievement-steam-row">
        {!steamAppId && (
          <input placeholder={t('Steam app ID or store URL')} value={manualAppId} onChange={(e) => setManualAppId(e.target.value)} />
        )}
        <button type="button" className="secondary-btn" onClick={importFromSteam} disabled={importing}>
          {importing ? t('Importing…') : entries.some((e) => e.apiName && !/^(ra|psn|xbox):/.test(e.apiName)) ? t('Update from Steam') : t('Import from Steam')}
        </button>
        {hasSteamAccount(accounts) && !raGame && !psnGame && !xboxGame && (
          <button type="button" className="secondary-btn" onClick={syncUnlocks} disabled={importing}>{t('Sync my unlocks')}</button>
        )}
      </div>
      <div className="achievement-steam-row">
        {!raGame && (
          <input placeholder={t('RetroAchievements game ID or URL')} value={raInput} onChange={(e) => setRaInput(e.target.value)} />
        )}
        <button type="button" className="secondary-btn" onClick={importRa} disabled={importing || !hasRaAccount(accounts)} title={hasRaAccount(accounts) ? undefined : t('Add your RetroAchievements account in Settings → Integrations first.')}>
          {raGame ? t('Update from RetroAchievements') : t('Import from RetroAchievements')}
        </button>
      </div>
      {showConsoles && (
        <div className="achievement-steam-row">
          {hasPsnAccount(accounts) && !xboxGame && (
            <button type="button" className="secondary-btn" onClick={() => startConsole('psn')} disabled={importing}>
              {psnGame ? t('Update from PlayStation') : t('Import from PlayStation')}
            </button>
          )}
          {hasXboxAccount(accounts) && !psnGame && (
            <button type="button" className="secondary-btn" onClick={() => startConsole('xbox')} disabled={importing}>
              {xboxGame ? t('Update from Xbox') : t('Import from Xbox')}
            </button>
          )}
        </div>
      )}
      {pick && (
        <div className="achievement-steam-row">
          <select value={pick.chosen} onChange={(e) => setPick({ ...pick, chosen: e.target.value })} aria-label={t('Game on your {source} account', { source: consoleName(pick.kind) })}>
            {pick.games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}{g.platform ? ` (${g.platform})` : ''}{g.total ? ` · ${g.earned ?? 0}/${g.total}` : ''}
              </option>
            ))}
          </select>
          <button type="button" className="secondary-btn" disabled={importing} onClick={() => {
            const game = pick.games.find((g) => g.id === pick.chosen)
            if (game) void importConsole(pick.kind, game)
          }}>{importing ? t('Importing…') : t('Import')}</button>
          <button type="button" className="secondary-btn" onClick={() => setPick(null)}>{t('Cancel')}</button>
        </div>
      )}
      {status && <p className={status.error ? 'hint sync-error' : 'hint'}>{status.text}</p>}
      <div className="achievement-add-row">
        <input placeholder={t('Achievement name')} value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder={t('Description (optional)')} value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="button" onClick={add} disabled={!name.trim()}>{t('+ Add')}</button>
      </div>
      {entries.length > 0 && (
        <div className="achievement-bulk">
          {!selecting ? (
            <button type="button" className="secondary-btn compact" onClick={() => setSelecting(true)}>{t('Select…')}</button>
          ) : (
            <>
              <div className="achievement-bulk-row">
                <span className="achievement-bulk-count">{plural(selected.size, '{n} achievement selected', '{n} achievements selected')}</span>
                <button type="button" className="secondary-btn compact" onClick={() => setSelected(new Set(entries.map((e) => e.id)))}>{t('Select all')}</button>
                <button type="button" className="secondary-btn compact" onClick={() => setSelected(new Set())}>{t('Select none')}</button>
                <button type="button" className="secondary-btn compact" onClick={() => { setSelecting(false); setSelected(new Set()) }}>{t('Done')}</button>
              </div>
              <div className="achievement-bulk-row">
                <button type="button" className="secondary-btn compact" disabled={selected.size === 0} onClick={() => applyToSelected((a) => ({ ...a, group: undefined }))}>{t('Base game')}</button>
                <input list="achievement-sections" placeholder={t('DLC name')} value={bulkSection} onChange={(e) => setBulkSection(e.target.value)} />
                <button type="button" className="secondary-btn compact" disabled={selected.size === 0 || !bulkSection.trim()} onClick={() => applyToSelected((a) => ({ ...a, group: bulkSection.trim() }))}>{t('Move to DLC')}</button>
              </div>
              <div className="achievement-bulk-row">
                <button type="button" className="secondary-btn compact" disabled={selected.size === 0} onClick={() => applyToSelected((a) => (a.unlockedAt ? a : { ...a, unlockedAt: today() }))}>{t('Mark unlocked')}</button>
                <button type="button" className="secondary-btn compact" disabled={selected.size === 0} onClick={() => applyToSelected((a) => ({ ...a, unlockedAt: undefined }))}>{t('Mark locked')}</button>
              </div>
            </>
          )}
        </div>
      )}
      {sections.length > 0 && (
        <datalist id="achievement-sections">
          {sectionNames.map((g) => <option key={g} value={g} />)}
        </datalist>
      )}
      {sections.map((sec) => (
        <div key={sec.group ?? ''} className="achievement-section">
          {(sections.length > 1 || sec.group) && (
            <div className="achievement-section-head">
              <span>{sec.group ?? t('Base game')}</span>
              <span className="achievement-section-count">{t('{unlocked} / {total}', { unlocked: sec.unlocked, total: sec.items.length })}</span>
            </div>
          )}
          <ul className="achievement-list">
            {sec.items.map((a) => (
              <li
                key={a.id}
                className={[ 'achievement-row', a.unlockedAt ? 'unlocked' : '', selecting && selected.has(a.id) ? 'selected' : '' ].filter(Boolean).join(' ')}
                onClick={selecting ? (e) => { if (!(e.target as HTMLElement).closest('input, button')) toggleSelected(a.id) } : undefined}
              >
                {selecting && <input type="checkbox" className="achievement-select" checked={selected.has(a.id)} onChange={() => toggleSelected(a.id)} aria-label={t('Select {name}', { name: a.name })} />}
                <AchievementIcon achievement={a} />
                <div className="achievement-body">
                  <input className="achievement-name" value={a.name} onChange={(e) => updateField(a.id, 'name', e.target.value)} />
                  {a.description !== undefined && (
                    // Hidden, still-locked achievements stay blurred until the field is focused.
                    <input className={isSpoiler(a) ? 'achievement-desc spoiler' : 'achievement-desc'} placeholder={t('Description')} value={a.description ?? ''} onChange={(e) => updateField(a.id, 'description', e.target.value || undefined)} />
                  )}
                  <div className="achievement-meta">
                    <input
                      className="achievement-group"
                      list="achievement-sections"
                      placeholder={t('Base game')}
                      title={t('Section — e.g. the DLC this achievement comes from')}
                      value={a.group ?? ''}
                      onChange={(e) => updateField(a.id, 'group', e.target.value || undefined)}
                    />
                    {a.unlockedAt && (
                      <input className="achievement-date" type="date" value={a.unlockedAt.slice(0, 10)} onChange={(e) => updateField(a.id, 'unlockedAt', e.target.value || undefined)} />
                    )}
                    <AchievementRarity achievement={a} />
                  </div>
                </div>
                <button
                  type="button"
                  className={a.unlockedAt ? 'achievement-unlock on' : 'achievement-unlock'}
                  onClick={() => toggleUnlocked(a.id)}
                  aria-pressed={!!a.unlockedAt}
                >
                  <CheckIcon size={14} />{a.unlockedAt ? t('Unlocked') : t('Mark unlocked')}
                </button>
                <button type="button" className="achievement-delete" onClick={() => remove(a.id)} title={t('Delete')} aria-label={t('Delete')}><TrashIcon size={14} /></button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
