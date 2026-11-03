// Detailed achievements editor for a Game. Coexists with the flat
// achievementsUnlocked / achievementsTotal string counters — those stay
// as the fast summary; this array is the deep list, typed in by hand or
// imported from Steam (names, descriptions and icons in the app's
// language, English where the game has no translation).
//
// Each row: icon (tap to mark unlocked), name, optional description,
// unlock date and Steam's unlock rate. Sorting: unlocked first (most
// recent), then locked alphabetized.

import { useState } from 'react'
import type { Achievement } from '../../types'
import { getLanguage, plural, t } from '../../i18n'
import { AchievementIcon, AchievementRarity, isSpoiler } from '../AchievementParts'
import { TrashIcon } from '../../icons'
import { fetchSteamAchievements, mergeSteamAchievements, parseSteamAppId } from '../../utils/steamAchievements'

type Props = {
  entries: Achievement[]
  onChange: (next: Achievement[]) => void
  /** App id from the game's Steam store link, when it has one. */
  steamAppId?: string | null
  /** Called with Steam's achievement count after an import. */
  onTotalChange?: (total: number) => void
}

export default function AchievementListEditor({ entries, onChange, steamAppId, onTotalChange }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [manualAppId, setManualAppId] = useState('')
  const [importing, setImporting] = useState(false)
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null)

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

  const unlockedCount = entries.filter((e) => e.unlockedAt).length
  const sorted = [...entries].sort((a, b) => {
    if (!!a.unlockedAt !== !!b.unlockedAt) return a.unlockedAt ? -1 : 1
    if (a.unlockedAt && b.unlockedAt) return b.unlockedAt.localeCompare(a.unlockedAt)
    return a.name.localeCompare(b.name)
  })

  return (
    <div className="field-group">
      <label>{t('Achievement list')}{' '}<span style={{ fontSize: 11, color: 'var(--text-dim)', marginLeft: 6 }}>{t('{unlockedCount} / {entries} unlocked', { unlockedCount: unlockedCount, entries: entries.length })}</span></label>
      <div className="achievement-steam-row">
        {!steamAppId && (
          <input placeholder={t('Steam app ID or store URL')} value={manualAppId} onChange={(e) => setManualAppId(e.target.value)} />
        )}
        <button type="button" className="secondary-btn" onClick={importFromSteam} disabled={importing}>
          {importing ? t('Importing…') : entries.some((e) => e.apiName) ? t('Update from Steam') : t('Import from Steam')}
        </button>
      </div>
      {status && <p className={status.error ? 'hint sync-error' : 'hint'}>{status.text}</p>}
      <div className="achievement-add-row">
        <input placeholder={t('Achievement name')} value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder={t('Description (optional)')} value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="button" onClick={add} disabled={!name.trim()}>{t('+ Add')}</button>
      </div>
      {sorted.length > 0 && (
        <ul className="achievement-list">
          {sorted.map((a) => (
            <li key={a.id} className={a.unlockedAt ? 'achievement-row unlocked' : 'achievement-row'}>
              <button
                type="button"
                className="achievement-toggle"
                onClick={() => toggleUnlocked(a.id)}
                title={a.unlockedAt ? t('Mark as locked') : t('Mark as unlocked')}
              ><AchievementIcon achievement={a} /></button>
              <div className="achievement-body">
                <input className="achievement-name" value={a.name} onChange={(e) => updateField(a.id, 'name', e.target.value)} />
                {a.description !== undefined && (
                  // Hidden, still-locked achievements stay blurred until the field is focused.
                  <input className={isSpoiler(a) ? 'achievement-desc spoiler' : 'achievement-desc'} placeholder={t('Description')} value={a.description ?? ''} onChange={(e) => updateField(a.id, 'description', e.target.value || undefined)} />
                )}
                <div className="achievement-meta">
                  {a.unlockedAt && (
                    <input className="achievement-date" type="date" value={a.unlockedAt.slice(0, 10)} onChange={(e) => updateField(a.id, 'unlockedAt', e.target.value || undefined)} />
                  )}
                  <AchievementRarity achievement={a} />
                </div>
              </div>
              <button type="button" className="achievement-delete" onClick={() => remove(a.id)} title={t('Delete')} aria-label={t('Delete')}><TrashIcon size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
