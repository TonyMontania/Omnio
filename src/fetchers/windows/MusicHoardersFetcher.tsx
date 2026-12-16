// Fetch metadata → Music Hoarders (covers.musichoarders.xyz): a cover
// search across Apple Music, Deezer, Bandcamp, Spotify and many more
// stores. The site has no API for apps, so it opens in the browser with
// the artist and album filled in; the chosen cover comes back by pasting
// its image link here (or dragging it onto the Cover field).

import { useState } from 'react'
import { t } from '../../i18n'
import { assetBasename, downloadImageAsset } from '../../utils/files'
import FetchWindow from './FetchWindow'

// Countries the site's store searches cover (its own country menu).
const COUNTRIES = ['au', 'br', 'ca', 'cn', 'fr', 'de', 'in', 'it', 'jp', 'kr', 'es', 'tw', 'gb', 'us']

interface Props {
  artist: string
  album: string
  country?: string
  onCover: (relativePath: string) => void
  onClose: () => void
}

function musicHoardersUrl(artist: string, album: string, country?: string): string {
  const params = new URLSearchParams()
  if (artist.trim()) params.set('artist', artist.trim())
  if (album.trim()) params.set('album', album.trim())
  const c = country?.trim().toLowerCase()
  if (c && COUNTRIES.includes(c)) params.set('country', c)
  const q = params.toString()
  return `https://covers.musichoarders.xyz/${q ? `?${q}` : ''}`
}

export default function MusicHoardersFetcher({ artist, album, country, onCover, onClose }: Props) {
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const applyLink = async () => {
    const url = link.trim()
    if (!/^https?:\/\//i.test(url)) { setError(t('Paste the link of the image itself (it starts with https://).')); return }
    setBusy(true); setError('')
    const rel = await downloadImageAsset(url, 'musica', 'cover', assetBasename(album || artist, 'cover'))
    setBusy(false)
    if (rel) { onCover(rel); onClose() }
    else setError(t('Download failed. Try another asset or check your connection.'))
  }

  return (
    <FetchWindow title={t('Music Hoarders covers')} onClose={onClose}>
      <p className="hint">{t('Searches covers on Apple Music, Deezer, Bandcamp, Spotify and many more stores at once. It opens in your browser with this album already filled in.')}</p>
      <a className="secondary-btn fetch-external-btn" href={musicHoardersUrl(artist, album, country)} target="_blank" rel="noopener noreferrer">
        {t('Open in the browser ↗')}
      </a>
      <div className="field-group">
        <label>{t('Then paste the link of the cover you chose')}</label>
        <div className="fetch-search-row">
          <input
            value={link}
            onChange={(e) => { setLink(e.target.value); setError('') }}
            onKeyDown={(e) => { if (e.key === 'Enter') void applyLink() }}
            placeholder={t('https://… image link')}
          />
          <button type="button" className="secondary-btn" disabled={busy || !link.trim()} onClick={() => void applyLink()}>
            {busy ? t('Downloading…') : t('Use as cover')}
          </button>
        </div>
        <p className="hint">{t('Right-click the cover on the site and copy the image link. You can also drag the image onto the Cover field.')}</p>
      </div>
      {error && <p className="hint" style={{ color: 'var(--danger)' }}>{error}</p>}
    </FetchWindow>
  )
}
