// Fetch metadata → VGMdb. vgmdb.net only lets real browsers in and has
// no working API, so the desktop app opens it in a window of its own,
// already searching for this album. On an album page the window shows a
// "Use this album in Omnio" button; the album it sends comes back here
// to check before Done fills the item.

import { useEffect, useState } from 'react'
import type { Item } from '../../types'
import { plural, t } from '../../i18n'
import { isTauriHost } from '../../utils/ipc-shim'
import { assetBasename, downloadImageAsset } from '../../utils/files'
import { asVgmdbAlbum, vgmdbToPatch, type VgmdbAlbum } from '../../utils/vgmdbAlbum'
import FetchWindow from './FetchWindow'
import FetchErrorNote from '../../components/FetchErrorNote'

interface Props {
  initialQuery: string
  onApply: (patch: Partial<Item>, coverPath?: string) => void
  onClose: () => void
}

export default function VgmdbFetcher({ initialQuery, onApply, onClose }: Props) {
  const desktop = isTauriHost()
  const [query, setQuery] = useState(initialQuery)
  const [opened, setOpened] = useState(false)
  const [error, setError] = useState('')
  const [album, setAlbum] = useState<VgmdbAlbum | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const onPicked = (_event: unknown, payload: unknown) => {
      const picked = asVgmdbAlbum(payload)
      if (picked) { setAlbum(picked); setError('') }
    }
    window.ipcRenderer.on('vgmdb:picked', onPicked)
    return () => window.ipcRenderer.off('vgmdb:picked', onPicked)
  }, [])

  const open = async () => {
    setError('')
    try {
      const res = await window.ipcRenderer.invoke('vgmdb:open', query.trim(), t('Use this album in Omnio'))
      if (res?.ok) setOpened(true)
      else setError(String(res?.error ?? 'VGMdb window failed to open'))
    } catch (e) {
      setError(String(e))
    }
  }

  const done = async () => {
    if (!album) { onClose(); return }
    setSaving(true)
    const { patch, coverUrl } = vgmdbToPatch(album)
    // Without the cover the rest still applies.
    const cover = coverUrl
      ? await (downloadImageAsset(coverUrl, 'musica', 'cover', assetBasename(patch.title ?? query, 'cover')) as Promise<string | null>).catch(() => null)
      : null
    setSaving(false)
    onApply(patch, cover || undefined)
    onClose()
  }

  const preview = album ? vgmdbToPatch(album, () => '') : null
  // "N/A" is how VGMdb marks releases without one.
  const catalog = album?.info['Catalog Number']?.replace(/\s*\(.*\)$/, '')
  const showCatalog = catalog && !/^n\/a$/i.test(catalog)

  return (
    <FetchWindow title={t('VGMdb')} onClose={onClose} onDone={() => void done()} saving={saving}>
      {!desktop ? (
        <FetchErrorNote error="desktop app" source="VGMdb" />
      ) : (
        <>
          <p className="hint">{t('VGMdb opens in a window of its own, already searching for this album. Open the album you want and press "Use this album in Omnio".')}</p>
          <div className="fetch-search-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void open() }}
              placeholder={t('Album or game title')}
            />
            <button type="button" className="secondary-btn" onClick={() => void open()}>
              {opened ? t('Search again') : t('Open VGMdb')}
            </button>
          </div>
          {opened && !album && <p className="hint">{t('Waiting for you to choose an album in the VGMdb window…')}</p>}
          {error && <FetchErrorNote error={error} source="VGMdb" />}
        </>
      )}

      {album && preview && (
        <div className="fetch-vgmdb-album">
          {preview.coverUrl && <img src={preview.coverUrl} alt="" referrerPolicy="no-referrer" />}
          <div>
            <strong>{preview.patch.title}</strong>
            {preview.patch.alternativeTitles?.map((alt) => <span key={alt} className="hint">{alt}</span>)}
            <dl>
              {preview.patch.artist && <><dt>{t('Composer')}</dt><dd>{preview.patch.artist}</dd></>}
              {showCatalog && <><dt>{t('Catalog number')}</dt><dd>{catalog}</dd></>}
              {(preview.patch.releaseDate || preview.patch.releaseYear) && <><dt>{t('Released')}</dt><dd>{preview.patch.releaseDate ?? preview.patch.releaseYear}</dd></>}
              {preview.patch.label && <><dt>{t('Label')}</dt><dd>{preview.patch.label}</dd></>}
              <dt>{t('Tracklist')}</dt>
              <dd>{plural(preview.patch.tracks?.length ?? 0, '{n} track', '{n} tracks')}{preview.patch.discCount ? ` · ${plural(Number(preview.patch.discCount), '{n} disc', '{n} discs')}` : ''}</dd>
            </dl>
            <p className="hint">{t('Done fills the album with this. You can pick another one in the VGMdb window.')}</p>
          </div>
        </div>
      )}
    </FetchWindow>
  )
}
