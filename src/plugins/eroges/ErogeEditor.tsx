import { useState } from 'react'
import type { ErogeItem, BacklogStatus, F95Status } from './types'
import { ENGINES, STATUSES, BACKLOG_STATUSES, BACKLOG_LABELS } from './constants'
import { f95Fetch, f95DownloadCover, f95PageUrl, looksLikeF95Thread, parseF95Page } from './f95Api'
import { ryuuFetch, ryuuDownloadCover } from './ryuuApi'
import { assetSaveDataUrl, assetDelete, assetUrl } from './ipc'
import { fileToDataUrl } from '../../utils/files'
import EditorShell, { type EditorTab, type EditorTabId } from '../../components/editor-shell/EditorShell'
import { Check, DetailPreview, EditorDialog, Field, Group, ImageSlot, ImportBox, ImportReview, TogglePill, Toggles } from '../../components/editor-shell/parts'
import ErogeCard from './ErogeCard'
import { locale, t } from '../../i18n'

interface Props {
  initial?: ErogeItem | null
  allGames: ErogeItem[]
  f95Cookie?: string
  onSave: (game: ErogeItem) => void
  onCancel: () => void
}

// Duplicate lookup: does another game already carry the same F95 /
// Ryuugames URL, or the same DLsite RJ id? Used by the importers so
// the user doesn't blindly re-add a game they already have.
function findDuplicate(
  games: ErogeItem[],
  ownId: string,
  match: { link?: string; ryuugamesUrl?: string; dlsiteId?: string; dlsiteUrl?: string; steamUrl?: string; itchUrl?: string },
): ErogeItem | null {
  const norm = (v: string): string => v.trim().replace(/\/+$/, '').toLowerCase()
  const link = match.link ? norm(match.link) : ''
  const ryuu = match.ryuugamesUrl ? norm(match.ryuugamesUrl) : ''
  const dlUrl = match.dlsiteUrl ? norm(match.dlsiteUrl) : ''
  const steam = match.steamUrl ? norm(match.steamUrl) : ''
  const itch = match.itchUrl ? norm(match.itchUrl) : ''
  const rj = (match.dlsiteId || '').toUpperCase()
  for (const g of games) {
    if (g.id === ownId) continue
    if (link && g.link && norm(g.link) === link) return g
    if (ryuu && g.ryuugamesUrl && norm(g.ryuugamesUrl) === ryuu) return g
    if (dlUrl && g.dlsiteUrl && norm(g.dlsiteUrl) === dlUrl) return g
    if (steam && g.steamUrl && norm(g.steamUrl) === steam) return g
    if (itch && g.itchUrl && norm(g.itchUrl) === itch) return g
    if (rj && g.dlsiteId && g.dlsiteId.toUpperCase() === rj) return g
  }
  return null
}

const empty = (): ErogeItem => ({
  id: crypto.randomUUID(),
  name: '', originalTitle: '', version: '', creator: '', engine: '', vn: false,
  status: '', backlogStatus: '', releaseDate: '', language: '',
  dlsiteId: '', dlsiteUrl: '', steamUrl: '', itchUrl: '', ryuugamesUrl: '',
  link: '', description: '', coverFile: '', favorite: false,
})

type Stage = 'import' | 'review' | 'form'

export default function ErogeEditor({ initial, allGames, f95Cookie, onSave, onCancel }: Props) {
  const isEdit = !!initial
  const [game, setGame] = useState<ErogeItem>(initial ? { ...initial } : empty())
  const [stage, setStage] = useState<Stage>(isEdit ? 'form' : 'import')
  const [tab, setTab] = useState<EditorTabId>('overview')
  const [previewMode, setPreviewMode] = useState<'card' | 'detail'>('card')
  const [importText, setImportText] = useState(initial?.link || initial?.ryuugamesUrl || '')
  const [importStatus, setImportStatus] = useState('')
  const [importing, setImporting] = useState(false)
  const setF95Status = setImportStatus
  const setRyuuStatus = setImportStatus
  // When an import matches an existing library entry, we pause and
  // present the user with a choice: create a fresh duplicate, or
  // fold the new metadata into the existing game.
  const [dupPrompt, setDupPrompt] = useState<{
    source: 'f95' | 'ryuu'
    url: string
    html?: string
    duplicate: ErogeItem
  } | null>(null)

  const set = <K extends keyof ErogeItem>(k: K, v: ErogeItem[K]) => setGame((g) => ({ ...g, [k]: v }))

  // Merge fetched F95 data into a target game object, non-destructive
  // (existing non-empty fields win). Returns the patched game.
  function mergeF95(target: ErogeItem, res: Awaited<ReturnType<typeof f95Fetch>>, url: string): ErogeItem {
    return {
      ...target,
      name: target.name || res.name,
      originalTitle: target.originalTitle || res.originalTitle,
      version: res.version || target.version,
      creator: res.creator || target.creator,
      engine: res.engine || target.engine,
      vn: target.vn || res.vn,
      status: (res.status as F95Status) || target.status,
      releaseDate: res.releaseDate || target.releaseDate,
      language: target.language || res.language,
      description: res.description || target.description,
      dlsiteUrl: target.dlsiteUrl || res.dlsiteUrl,
      dlsiteId: target.dlsiteId || res.dlsiteId,
      steamUrl: target.steamUrl || res.steamUrl,
      itchUrl: target.itchUrl || res.itchUrl,
      link: url,
      latestVersion: res.version || target.latestVersion,
      otherGamesCreator: res.otherGamesCreator || target.otherGamesCreator,
      otherGamesFromPost: res.otherGamesFromPost.length ? res.otherGamesFromPost : target.otherGamesFromPost,
      otherGamesFetchedAt: undefined,
      tags: res.tags.length ? res.tags : target.tags,
    }
  }

  async function runF95Import(target: ErogeItem, url: string, html?: string): Promise<{ patched: ErogeItem; res: Awaited<ReturnType<typeof f95Fetch>>; coverDiag?: string } | null> {
    const res = html ? parseF95Page(html) : await f95Fetch(url, f95Cookie)
    let patched = mergeF95(target, res, url)
    let coverDiag: string | undefined
    if (!patched.coverFile) {
      const attempts = [res.coverUrl, ...(res.coverFallbacks ?? [])].filter(Boolean)
      if (attempts.length === 0) {
        coverDiag = t('no cover URL found in the post')
      } else {
        setF95Status(t('Downloading cover… (0/{attempts})', { attempts: attempts.length }))
        const gameName = res.name || patched.name || 'game'
        const errors: string[] = []
        for (let i = 0; i < attempts.length; i++) {
          setF95Status(t('Downloading cover… ({i}/{attempts})', { i: i + 1, attempts: attempts.length }))
          const dl = await f95DownloadCover(gameName, attempts[i], f95Cookie)
          if (dl.ok) { patched = { ...patched, coverFile: dl.filename }; break }
          errors.push(dl.error)
        }
        if (!patched.coverFile) {
          coverDiag = t('cover could not be downloaded ({attempts} attempts): {errors}', { attempts: attempts.length, errors: errors[0] })
        }
      }
    }
    return { patched, res, coverDiag }
  }

  // One box takes an F95 link, a Ryuugames link or a pasted F95 page.
  async function runImport() {
    const text = importText.trim()
    if (!text) return
    if (text.startsWith('<') || /<html|bbWrapper/i.test(text)) {
      if (!looksLikeF95Thread(text)) {
        setImportStatus(t('That doesn\'t look like an F95 thread page. Copy the whole page source with Ctrl+U, then Ctrl+A and Ctrl+C.'))
        return
      }
      const url = f95PageUrl(text) || game.link || ''
      const dup = url ? findDuplicate(allGames, game.id, { link: url }) : null
      if (dup) { setDupPrompt({ source: 'f95', url, html: text, duplicate: dup }); return }
      setImportText(url)
      await doF95Import('current', url, text)
      return
    }
    if (/ryuugames/i.test(text)) {
      const dup = findDuplicate(allGames, game.id, { ryuugamesUrl: text })
      if (dup) { setDupPrompt({ source: 'ryuu', url: text, duplicate: dup }); return }
      await doRyuuImport('current', text)
      return
    }
    if (/f95zone/i.test(text)) {
      const dup = findDuplicate(allGames, game.id, { link: text })
      if (dup) { setDupPrompt({ source: 'f95', url: text, duplicate: dup }); return }
      await doF95Import('current', text)
      return
    }
    setImportStatus(t('Paste an F95Zone or Ryuugames link, or an F95 thread page.'))
  }

  // Actually run the import and either update the current draft (mode
  // = 'current') or merge into an existing library entry and hand it
  // back to the parent via onSave (mode = 'merge:<id>').
  async function doF95Import(mode: 'current' | { mergeInto: ErogeItem }, url: string, html?: string) {
    setImporting(true); setF95Status('Importing…')
    try {
      const target = mode === 'current' ? game : mode.mergeInto
      const outcome = await runF95Import(target, url, html)
      if (!outcome) return
      if (mode === 'current') {
        setGame(outcome.patched)
        if (stage === 'import') setStage('review')
        const post = findDuplicate(allGames, game.id, { dlsiteId: outcome.res.dlsiteId, dlsiteUrl: outcome.res.dlsiteUrl })
        const dupWarn = post ? ` ${t('(⚠ already exists as "{name}")', { name: post.name })}` : ''
        const coverWarn = outcome.coverDiag ? ` — ${outcome.coverDiag}` : ''
        setF95Status((outcome.res.fromCache
          ? t('✓ Imported from F95Checker’s cache — F95Zone is blocking direct requests, so store links and the release date are missing. Use "Paste page" for everything.')
          : outcome.res.storeLinksHidden
            ? t('✓ Imported — F95 hides store links without login; use Ryuugames for dlsite/steam.')
            : t('✓ Imported')) + dupWarn + coverWarn)
      } else {
        // Save the merged metadata straight into the existing game
        // and close the editor — the parent already has that game
        // in its list.
        onSave({ ...outcome.patched, updatedAt: Date.now() })
      }
    } catch (err) {
      setF95Status(t('Error: {message}', { message: (err as Error).message }))
    }
    setImporting(false)
  }

  // An existing description that reads like a scraped SEO title
  // (e.g. "... (RJ01600055) Crack ... Direct Link Download") should
  // be replaced by a freshly-fetched one — the old value came from a
  // previous scraper pass that couldn't find the real DESCRIPTION
  // block and fell back to the OG meta. Legit user text stays intact
  // because it won't match the SEO-junk fingerprint.
  const looksLikeSeoJunk = (s: string | undefined): boolean =>
    !!s && /Direct\s*Link\s*Download|\bRJ\d{6,}\b\s*Crack/i.test(s)

  function mergeRyuu(target: ErogeItem, res: Awaited<ReturnType<typeof ryuuFetch>>, url: string): ErogeItem {
    const nextDescription = looksLikeSeoJunk(target.description)
      ? (res.description || target.description)
      : (target.description || res.description)
    return {
      ...target,
      name: target.name || res.title || target.name,
      originalTitle: target.originalTitle || res.originalTitle,
      language: target.language || res.language,
      creator: target.creator || res.developer,
      releaseDate: target.releaseDate || res.releaseDate,
      description: nextDescription,
      dlsiteUrl: target.dlsiteUrl || res.dlsiteUrl,
      dlsiteId: target.dlsiteId || res.dlsiteId,
      steamUrl: target.steamUrl || res.steamUrl,
      itchUrl: target.itchUrl || res.itchUrl,
      ryuugamesUrl: url,
    }
  }

  async function runRyuuImport(target: ErogeItem, url: string): Promise<{ patched: ErogeItem; res: Awaited<ReturnType<typeof ryuuFetch>> } | null> {
    const res = await ryuuFetch(url)
    let patched = mergeRyuu(target, res, url)
    if (res.coverUrl && !patched.coverFile) {
      setRyuuStatus(t('Downloading cover…'))
      const cover = await ryuuDownloadCover(patched.name || res.title || 'game', res.coverUrl)
      if (cover) patched = { ...patched, coverFile: cover }
    }
    return { patched, res }
  }

  async function doRyuuImport(mode: 'current' | { mergeInto: ErogeItem }, url: string) {
    setImporting(true); setRyuuStatus('Importing…')
    try {
      const target = mode === 'current' ? game : mode.mergeInto
      const outcome = await runRyuuImport(target, url)
      if (!outcome) return
      if (mode === 'current') {
        setGame(outcome.patched)
        if (stage === 'import') setStage('review')
        const post = findDuplicate(allGames, game.id, { dlsiteId: outcome.res.dlsiteId, dlsiteUrl: outcome.res.dlsiteUrl })
        setRyuuStatus(post ? t('✓ Imported (⚠ already exists as "{name}")', { name: post.name }) : t('✓ Imported'))
      } else {
        onSave({ ...outcome.patched, updatedAt: Date.now() })
      }
    } catch (err) {
      setRyuuStatus(t('Error: {message}', { message: (err as Error).message }))
    }
    setImporting(false)
  }

  async function setCoverFromFile(file: File) {
    const dataUrl = await fileToDataUrl(file)
    const res = await assetSaveDataUrl('cover', dataUrl, `${game.name || 'game'} cover`)
    if (res.ok) set('coverFile', res.filename)
    else alert(t('Error: {error}', { error: res.error }))
  }

  async function removeCover() {
    if (game.coverFile) await assetDelete('cover', `${game.name || 'game'} cover`)
    set('coverFile', '')
  }

  function save() {
    if (!game.name.trim()) { setStage('form'); setTab('overview'); return }
    const now = Date.now()
    onSave({
      ...game,
      name: game.name.trim(),
      updatedAt: now,
      createdAt: game.createdAt || now,
    })
  }

  const runDupChoice = async (choice: 'add' | 'merge') => {
    if (!dupPrompt) return
    const { source, url, html, duplicate } = dupPrompt
    setDupPrompt(null)
    if (source === 'f95') {
      await doF95Import(choice === 'add' ? 'current' : { mergeInto: duplicate }, url, html)
    } else {
      await doRyuuImport(choice === 'add' ? 'current' : { mergeInto: duplicate }, url)
    }
  }

  const cover = game.coverFile ? assetUrl('cover', game.coverFile) : undefined
  const progressLabel = game.backlogStatus ? BACKLOG_LABELS[game.backlogStatus] : ''
  const importPlaceholder = t('Paste an F95 or Ryuugames link — or the thread\'s page source (Ctrl+U, Ctrl+A, Ctrl+C) if F95 is blocking')
  const importBox = (large: boolean) => (
    <ImportBox
      value={importText}
      onChange={setImportText}
      onImport={runImport}
      busy={importing}
      status={importStatus}
      placeholder={importPlaceholder}
      large={large}
    />
  )

  const dupDialog = dupPrompt && (
    <EditorDialog
      title={t('Game already in library')}
      width={480}
      onClose={() => setDupPrompt(null)}
      actions={<>
        <button type="button" className="es-btn" onClick={() => setDupPrompt(null)}>{t('Cancel')}</button>
        <button type="button" className="es-btn" onClick={() => runDupChoice('add')}>{t('Add anyway')}</button>
        <button type="button" className="es-btn primary" onClick={() => runDupChoice('merge')}>{t('Only add metadata')}</button>
      </>}
    >
      <p>{t('The link you pasted is already associated with')}{' '}<b style={{ color: 'var(--text)' }}>«{dupPrompt.duplicate.name}»</b>.</p>
      <p><b>{t('Add anyway')}</b>{' '}{t('creates a separate entry and fills its empty fields with whatever the importer returns.')}</p>
      <p><b>{t('Only add metadata')}</b>{' '}{t('doesn\'t create anything: it fills the missing fields of the existing game and discards this one.')}</p>
    </EditorDialog>
  )

  if (stage === 'import') {
    return (
      <>
        <EditorDialog
          title={t('Add a game')}
          onClose={onCancel}
          actions={<>
            <button type="button" className="es-link" onClick={() => setStage('form')}>{t('Fill it in by hand')}</button>
            <button type="button" className="es-btn" onClick={onCancel}>{t('Cancel')}</button>
          </>}
        >
          {importBox(true)}
        </EditorDialog>
        {dupDialog}
      </>
    )
  }

  if (stage === 'review') {
    return (
      <EditorDialog
        title={t('Review')}
        onClose={onCancel}
        actions={<>
          <button type="button" className="es-btn" onClick={() => setStage('form')}>{t('Edit details')}</button>
          <button type="button" className="es-btn primary" onClick={save}>{t('Save')}</button>
        </>}
      >
        <ImportReview
          cover={cover}
          title={game.name}
          meta={[game.status, game.vn ? 'VN' : '', game.engine, game.version, game.creator].filter(Boolean).join(' · ')}
          status={importStatus}
          fields={[
            { label: t('Cover'), filled: !!game.coverFile },
            { label: t('Creator'), filled: !!game.creator },
            { label: t('Version'), filled: !!game.version },
            { label: t('Engine'), filled: !!game.engine },
            { label: t('Status'), filled: !!game.status },
            { label: t('Release date'), filled: !!game.releaseDate },
            { label: t('Description'), filled: !!game.description },
            { label: t('Tags'), filled: !!game.tags?.length },
            { label: t('Store links'), filled: !!(game.dlsiteUrl || game.steamUrl || game.itchUrl) },
          ]}
        />
      </EditorDialog>
    )
  }

  const linkCount = [game.dlsiteId, game.dlsiteUrl, game.steamUrl, game.itchUrl, game.ryuugamesUrl, game.link].filter((v) => !!v?.trim()).length

  const tabs: EditorTab[] = [
    {
      id: 'overview',
      content: <>
        <Group title={t('Fetch metadata')} hint={isEdit ? t('Refreshes empty fields') : t('Fills the form for you')}>
          {importBox(false)}
        </Group>
        <Field label={t('Name')} wide><input type="text" required value={game.name} onChange={(e) => set('name', e.target.value)} autoFocus={isEdit === false && !game.name} /></Field>
        <ImageSlot label={t('Cover')} src={cover} shape="wide" onFile={setCoverFromFile} onRemove={removeCover} />
        <div className="es-field">
          <span className="es-label">{t('Favorite')}</span>
          <Toggles>
            <TogglePill on={!!game.favorite} icon="★" label="Mark as favorite" onLabel={t('Favorite')} onChange={(v) => set('favorite', v)} />
          </Toggles>
        </div>
      </>,
    },
    {
      id: 'identity',
      label: t('Details'),
      content: <>
        <Field label={t('Original title')} wide><input type="text" value={game.originalTitle ?? ''} onChange={(e) => set('originalTitle', e.target.value)} placeholder="蒼海のレディ・スパイ" /></Field>
        <Field label={t('Creator')}><input type="text" value={game.creator ?? ''} onChange={(e) => set('creator', e.target.value)} /></Field>
        <Field label={t('Language')}><input type="text" value={game.language ?? ''} onChange={(e) => set('language', e.target.value)} placeholder={t('Japanese, English')} /></Field>
        <Field label={t('Engine')}>
          <select value={game.engine ?? ''} onChange={(e) => set('engine', e.target.value)}>
            <option value="">—</option>
            {ENGINES.map((en) => <option key={en.label} value={en.label}>{en.label}</option>)}
          </select>
        </Field>
        <Field label={t('Installed version')}><input type="text" value={game.version ?? ''} onChange={(e) => set('version', e.target.value)} placeholder="v0.7" /></Field>
        <Field label={t('Release date')} hint={t('YY/MM/DD')}><input type="text" value={game.releaseDate ?? ''} onChange={(e) => set('releaseDate', e.target.value)} placeholder="24/06/02" /></Field>
        <Check label={t('Visual novel')} checked={!!game.vn} onChange={(v) => set('vn', v)} />
        <Field label={t('Tags')} wide hint={t('comma separated')}>
          <input type="text" value={(game.tags ?? []).join(', ')} placeholder={t('Filled from F95')}
            onChange={(e) => set('tags', e.target.value.split(',').map((t) => t.trim()).filter(Boolean))} />
        </Field>
        <Field label={t('Description')} wide>
          <textarea rows={8} value={game.description ?? ''} onChange={(e) => set('description', e.target.value)} placeholder={t('Your notes or the fetched description')} />
        </Field>
      </>,
    },
    {
      id: 'progress',
      label: t('Status & versions'),
      content: <>
        <Field label={t('Development status')}>
          <select value={game.status ?? ''} onChange={(e) => set('status', e.target.value as F95Status)}>
            <option value="">—</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label={t('My progress')}>
          <select value={game.backlogStatus ?? ''} onChange={(e) => set('backlogStatus', e.target.value as BacklogStatus)}>
            <option value="">—</option>
            {BACKLOG_STATUSES.map((s) => <option key={s} value={s}>{BACKLOG_LABELS[s]}</option>)}
          </select>
        </Field>
        <Field label={t('Finished version')} wide>
          <div className="es-inline">
            <input type="text" value={game.finishedVersion ?? ''} onChange={(e) => set('finishedVersion', e.target.value)} placeholder={t('Last version you finished')} />
            {game.version && game.finishedVersion !== game.version && (
              <button type="button" className="es-btn small" onClick={() => set('finishedVersion', game.version)}>{t('Same as installed ({version})', { version: game.version })}</button>
            )}
          </div>
        </Field>
        <Group title={t('Archive')} hint={t('Archived games are skipped by update checks')}>
          <Toggles>
            <TogglePill on={!!game.archived} icon="⏸" label={t('Archive')} onLabel={t('Archived')} onChange={(v) => set('archived', v)} />
          </Toggles>
        </Group>
      </>,
    },
    {
      id: 'links',
      count: linkCount,
      content: <>
        <Field label={t('DLsite ID')}><input type="text" value={game.dlsiteId ?? ''} onChange={(e) => set('dlsiteId', e.target.value)} placeholder={t('RJ01234567')} /></Field>
        <Field label={t('DLsite URL')}><input type="text" value={game.dlsiteUrl ?? ''} onChange={(e) => set('dlsiteUrl', e.target.value)} placeholder="https://www.dlsite.com/…" /></Field>
        <Field label={t('Steam URL')}><input type="text" value={game.steamUrl ?? ''} onChange={(e) => set('steamUrl', e.target.value)} placeholder="https://store.steampowered.com/app/…" /></Field>
        <Field label={t('itch.io URL')}><input type="text" value={game.itchUrl ?? ''} onChange={(e) => set('itchUrl', e.target.value)} placeholder="https://creator.itch.io/game" /></Field>
        <Field label={t('Ryuugames URL')}><input type="text" value={game.ryuugamesUrl ?? ''} onChange={(e) => set('ryuugamesUrl', e.target.value)} placeholder="https://www.ryuugames.com/…" /></Field>
        <Field label={t('F95 link')}><input type="text" value={game.link ?? ''} onChange={(e) => set('link', e.target.value)} placeholder="https://f95zone.to/threads/…" /></Field>
      </>,
    },
  ]

  return (
    <>
      <EditorShell
        title={isEdit ? t('Edit game') : t('New game')}
        preview={{
          card: <ErogeCard game={game} onOpen={noop} onToggleFav={noop} />,
          detail: (
            <DetailPreview
              banner={cover}
              title={game.name}
              subtitle={game.originalTitle}
              chips={[game.status, progressLabel, game.vn ? 'VN' : ''].filter(Boolean) as string[]}
              facts={[
                [t('Creator'), game.creator],
                [t('Engine'), game.engine],
                [t('Version'), game.version],
                [t('Finished'), game.finishedVersion],
                [t('Released'), game.releaseDate],
                [t('Language'), game.language],
              ]}
              description={game.description}
            />
          ),
        }}
        previewMode={previewMode}
        onPreviewMode={setPreviewMode}
        previewNote={initial?.createdAt ? t('Added {date}', { date: new Date(initial.createdAt).toLocaleDateString(locale()) }) : undefined}
        tabs={tabs}
        activeTab={tab}
        onTab={setTab}
        onCancel={onCancel}
        onSubmit={save}
      />
      {dupDialog}
    </>
  )
}

const noop = () => { /* preview only */ }
