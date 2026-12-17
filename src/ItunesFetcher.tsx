// Album covers from iTunes at up to 3000 px, with no key. Applying also
// fills title, artist, year, label and genre.

import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { albumPatch, artworkAt, HIGH_RES, type ItunesAlbum } from './utils/itunes'
import { regionOfLocale } from './utils/priceWatch'
import { t } from './i18n'

interface Props {
  initialQuery: string
  country?: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}

export default function ItunesFetcher({ initialQuery, country, onApply, onClose }: Props) {
  const search = async (query: string): Promise<FetcherResult<ItunesAlbum>> => {
    try {
      const data = await window.ipcRenderer.invoke('itunes:albums', query, country || regionOfLocale()) as ItunesAlbum[]
      return { ok: true, data: data.filter((a) => a.collectionId) }
    } catch (e) {
      return { ok: false, error: String(e instanceof Error ? e.message : e) }
    }
  }

  const apply = async (album: ItunesAlbum) => {
    const coverPath = album.artworkUrl100
      ? await downloadImageAsset(artworkAt(album.artworkUrl100, HIGH_RES), 'musica', 'cover', assetBasename(album.collectionName, 'cover')) as string | null
      : null
    onApply(albumPatch(album) as Partial<Item>, coverPath || undefined, undefined)
    onClose()
  }

  return (
    <FetcherModal<ItunesAlbum>
      title={t('iTunes · High-resolution covers')}
      hint={<>{t('Applying brings the cover at up to 3000 px and fills title, artist, year, label and genre.')}</>}
      placeholder={t('Search albums, e.g. \'radiohead ok computer\'…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(a) => ({
        key: a.collectionId,
        title: a.collectionName || t('(untitled)'),
        sub: [a.artistName, a.releaseDate?.slice(0, 4), a.trackCount ? t('{n} tracks', { n: a.trackCount }) : null].filter(Boolean).join(' · '),
        thumbUrl: a.artworkUrl100 ? artworkAt(a.artworkUrl100, 300) : undefined,
        // Searches often name the artist too: "radiohead in rainbows".
        alt: [`${a.artistName ?? ''} ${a.collectionName ?? ''}`, `${a.collectionName ?? ''} ${a.artistName ?? ''}`],
        year: a.releaseDate,
      })}
      thumbShape="square"
    />
  )
}
