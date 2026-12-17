// OpenLibrary metadata fetcher for Books. Free, no API key.
// Search hits carry enough to render a picker; picking an item optionally
// resolves the /works/ endpoint to grab description + subjects. Covers are
// keyed by the numeric cover_i field on the hit.

import { COVER_URL, hitToPatch, type OlHit } from './utils/openLibrary'
import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { t } from './i18n'

interface Props {
  initialQuery: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}
export default function OpenLibraryFetcher({ initialQuery, onApply, onClose }: Props) {
  const search = async (q: string): Promise<FetcherResult<OlHit>> => {
    const r = await window.ipcRenderer.invoke('openlibrary:search', q)
    return r?.ok ? { ok: true, data: r.data as OlHit[] } : { ok: false, error: r?.error ?? t('Search failed') }
  }

  const apply = async (h: OlHit) => {
    const coverUrl = COVER_URL(h.cover_i)
    const patch = await hitToPatch(h)
    const coverPath = coverUrl
      ? await downloadImageAsset(coverUrl, 'libros', 'cover', assetBasename(h.title, 'cover'))
      : null
    onApply(patch, coverPath || undefined, undefined)
    onClose()
  }

  return (
    <FetcherModal<OlHit>
      title={t('OpenLibrary')}
      hint={<>{t('Free, no API key. Search across every book in OpenLibrary and apply title, authors, publisher, page count, ISBN and first-publish year. Reading status, rating and notes are left alone.')}</>}
      placeholder={t('Search a book…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(h) => {
        const authors = h.author_name?.slice(0, 2).join(', ')
        const sub = [authors, h.first_publish_year ? String(h.first_publish_year) : null, h.number_of_pages_median ? `${h.number_of_pages_median} p` : null].filter(Boolean).join(' · ')
        return {
          key: h.key,
          title: h.title,
          sub,
          thumbUrl: COVER_URL(h.cover_i) ?? undefined,
          year: h.first_publish_year,
        }
      }}
    />
  )
}
