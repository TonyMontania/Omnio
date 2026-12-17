// Hardcover metadata for Books: search a book, then bring its details,
// cover, authors, translator, series and genres. Uses the user's
// personal read-only token from Settings → Integrations.

import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { bookPatch, coverOf, getBook, searchBooks, type HcHit } from './utils/hardcover'
import { t } from './i18n'

interface Props {
  token?: string
  initialQuery: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}

const message = (e: unknown) => String(e instanceof Error ? e.message : e)

export default function HardcoverFetcher({ token = '', initialQuery, onApply, onClose }: Props) {
  const search = async (query: string): Promise<FetcherResult<HcHit>> => {
    try {
      return { ok: true, data: await searchBooks(token, query) }
    } catch (e) {
      return { ok: false, error: message(e) }
    }
  }

  const apply = async (hit: HcHit) => {
    const book = await getBook(token, hit.id)
    if (!book) throw new Error(t('Hardcover did not return this book.'))
    const image = coverOf(book) ?? hit.cover
    const coverPath = image
      ? await downloadImageAsset(image, 'libros', 'cover', assetBasename(hit.title, 'cover')) as string | null
      : null
    onApply(bookPatch(book) as Partial<Item>, coverPath || undefined, undefined)
    onClose()
  }

  return (
    <FetcherModal<HcHit>
      title={t('Hardcover · Books')}
      disabled={!token.trim()}
      disabledMessage={<>{t('Add your Hardcover token in Settings → Integrations first.')}</>}
      hint={<>{t('Applying fills title, authors, translator, description, cover, year, pages, ISBN, publisher, series and genres. Reading status, rating and notes are left alone.')}</>}
      placeholder={t('Search a book…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(hit) => ({
        key: hit.id,
        title: hit.title,
        sub: [hit.authors.join(', '), hit.year ? String(hit.year) : null, hit.series, hit.pages ? `${hit.pages} p` : null].filter(Boolean).join(' · '),
        thumbUrl: hit.cover,
        year: hit.year,
      })}
    />
  )
}
