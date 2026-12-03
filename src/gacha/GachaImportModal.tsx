// Imports a game's pull history. The link comes from the game's own
// files (open the history in the game first) or is pasted; it's used for
// this import only and never saved. Wuthering Waves keeps its link in the
// game folder, so that folder is remembered once found or picked.
// The HoYoverse games can also bring a UIGF / SRGF file from another
// tracker, and save their log as one.

import { useRef, useState } from 'react'
import type { GachaGame } from '../types/gacha'
import { locale, plural, t } from '../i18n'
import { useFolderPicker } from '../components/FolderPickerHost'
import { applyHistory, HISTORY_SOURCES, importedSince, manualOnFirstImport, sourceTypes, type HistoryRecord } from './historyImport'
import { hasUigf, readUigf, writeUigf } from './uigf'
import { presetOf } from './presets'
import { APP_VERSION } from '../app/updates'

interface Props {
  game: GachaGame
  onApply: (fn: (game: GachaGame) => Partial<GachaGame>) => void
  onClose: () => void
}

type FindRes = { ok: true; url: string; found: string; dir: string } | { ok: false; error: string }
type FetchRes = { ok: true; records: HistoryRecord[]; uid: string } | { ok: false; error: string }

const MENU: Record<string, string> = {
  genshin: 'Wish → History',
  hsr: 'Warp → View Details → Records',
  zzz: 'Signal Search → Records',
  wuwa: 'Convene → Convene History',
}

/** Games whose record API keeps only about six months. */
const SIX_MONTHS = new Set(['genshin', 'hsr', 'zzz'])

export default function GachaImportModal({ game, onApply, onClose }: Props) {
  const preset = game.preset ?? ''
  const source = HISTORY_SOURCES[preset]
  const { pickFolder } = useFolderPicker()
  const [url, setUrl] = useState('')
  const [foundAt, setFoundAt] = useState<string | null>(null)
  const [pasting, setPasting] = useState(false)
  const [busy, setBusy] = useState<'' | 'finding' | 'importing'>('')
  const [error, setError] = useState('')
  const [canPick, setCanPick] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const find = async (dir?: string) => {
    setBusy('finding'); setError(''); setCanPick(false)
    const r = await window.ipcRenderer.invoke('gacha:find-history-url', preset, dir ?? game.installDir ?? null) as FindRes
    setBusy('')
    if (r.ok) {
      setUrl(r.url)
      setFoundAt(r.found ? new Date(Number(r.found)).toLocaleString(locale()) : '')
      if (r.dir && r.dir !== game.installDir) onApply(() => ({ installDir: r.dir }))
    } else {
      setError(t(r.error))
      setCanPick(preset === 'wuwa')
    }
  }

  const pickGameFolder = async () => {
    const dir = await pickFolder(t('Choose the {game} folder', { game: game.title }), game.installDir)
    if (dir) await find(dir)
  }

  const apply = (records: HistoryRecord[], uid?: string) => {
    if (!source) return
    // Each account keeps its own log: a history from another UID asks first.
    const theirs = uid && uid !== '0' ? uid : undefined
    if (theirs && game.uid && theirs !== game.uid
      && !window.confirm(t('This history is from UID {theirs}, and this account is UID {mine}. Import it into this account anyway?', { theirs, mine: game.uid }))) return
    const manual = manualOnFirstImport(game, source, records)
    const replace = manual > 0 && window.confirm(plural(manual,
      'The game\'s history covers what you logged by hand on these banners. Replace the {n} entry you logged with the history?',
      'The game\'s history covers what you logged by hand on these banners. Replace the {n} entries you logged with the history?'))
    const { summary } = applyHistory(game, records, replace)
    const server = !game.server && theirs ? presetOf(game)?.uid.serverOf?.(theirs) : undefined
    onApply((g) => ({ ...applyHistory(g, records, replace).patch, ...(theirs && !g.uid ? { uid: theirs } : {}), ...(server ? { server } : {}) }))
    setDone(summary.pulls === 0
      ? t('Nothing new since the last import.')
      : t('Imported {pulls}: {tops} top and {minors} second-tier pulls.', {
        pulls: plural(summary.pulls, '{n} pull', '{n} pulls'), tops: summary.tops, minors: summary.minors,
      }))
  }

  const run = async () => {
    const link = url.trim()
    if (!link || !source) return
    setBusy('importing'); setError('')
    const r = await window.ipcRenderer.invoke('gacha:fetch-history', preset, link, sourceTypes(source), importedSince(game, source)) as FetchRes
    setBusy('')
    if (!r.ok) { setError(r.error); return }
    setUrl('')
    apply(r.records, r.uid)
  }

  // UIGF / SRGF files.
  const fileInput = useRef<HTMLInputElement>(null)
  const readFile = async (file: File | undefined) => {
    if (!file) return
    setError('')
    let data: unknown
    try { data = JSON.parse(await file.text()) } catch { setError(t('That file isn\'t a UIGF or SRGF file.')); return }
    const r = readUigf(preset, data)
    if ('error' in r) { setError(t(r.error)); return }
    apply(r.records, r.uid)
  }
  const exportFile = () => {
    const blob = new Blob([JSON.stringify(writeUigf(game, APP_VERSION), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${game.title.replace(/[\\/:*?"<>|]/g, '')} UIGF ${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <div className="modal-overlay" onClick={busy ? undefined : onClose}>
      <div className="modal-panel gacha-import-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Import pull history')}</h2>
          <button type="button" className="panel-close" onClick={onClose} disabled={!!busy} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body arcade-new-form">
          {done ? (
            <p className="gacha-import-done">{done}</p>
          ) : (
            <>
              <ol className="gacha-import-steps">
                <li>
                  {t('Open {game} on this PC and go to {menu}.', { game: game.title, menu: MENU[preset] ?? t('the pull history') })}
                  {SIX_MONTHS.has(preset) && <> {t('The game keeps about the last six months.')}</>}
                </li>
                <li>{t('Come back here and look for the link.')}</li>
              </ol>
              <div className="gacha-import-find">
                <button type="button" className="secondary-btn" disabled={!!busy} onClick={() => void find()}>
                  {busy === 'finding' ? t('Looking…') : t('Find the link')}
                </button>
                {canPick && (
                  <button type="button" className="ghost-btn" disabled={!!busy} onClick={() => void pickGameFolder()}>{t('Choose the game folder')}</button>
                )}
                {url && !pasting && <span className="gacha-import-ok">{foundAt ? t('Link found (history opened {date}).', { date: foundAt }) : t('Link found.')}</span>}
              </div>
              <button type="button" className="gacha-link" onClick={() => setPasting((v) => !v)}>{t('Or paste the link yourself')}</button>
              {pasting && (
                <textarea rows={3} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" spellCheck={false} />
              )}
              {error && <p className="gacha-import-error">{error}</p>}
              <p className="hint">{t('The link only works for about a day and gives access to your pull history, so it is used for this import and not saved.')}</p>
              {hasUigf(preset) && (
                <div className="gacha-import-file">
                  <strong>{t('From another tracker')}</strong>
                  <p className="hint">{t('A UIGF or SRGF file, the format most pull trackers export.')}</p>
                  <div className="gacha-import-find">
                    <button type="button" className="secondary-btn" disabled={!!busy} onClick={() => fileInput.current?.click()}>{t('Choose a file')}</button>
                    <button type="button" className="ghost-btn" disabled={!!busy || game.pulls.length === 0} onClick={exportFile}>{t('Save as UIGF')}</button>
                  </div>
                  <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = '' }} />
                  <p className="hint">{t('Pulls logged only as a count go out unnamed.')}</p>
                </div>
              )}
            </>
          )}
        </div>
        <div className="modal-footer">
          {done ? (
            <button type="button" className="primary-btn" onClick={onClose}>{t('Done')}</button>
          ) : (
            <>
              <button type="button" className="ghost-btn" onClick={onClose} disabled={!!busy}>{t('Cancel')}</button>
              <button type="button" className="primary-btn" disabled={!url.trim() || !!busy} onClick={() => void run()}>
                {busy === 'importing' ? t('Importing… this can take a minute') : t('Import')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
