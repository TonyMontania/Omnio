import { useCustomStatusName } from './app/customStatuses'
import { getBookStatus, getBookFormatLabel, getBookSourceLabel, getPublicationStatusLabel, getAgeRatingLabel, assetSrc } from './types'
import RatingText from './components/RatingText'
import type { Item, AnyItem, Collection, BookItem, FranchiseSection, FranchiseGraph } from './types'
import DetailShell, { DetailChips, DetailFacts, DetailSection } from './components/detail/DetailShell'
import { formatDay } from './utils/format'
import { exportItemAsJson } from './utils/files'
import DetailCoverStrip from './components/detail/DetailCoverStrip'
import CustomFieldsView from './components/CustomFieldsView'
import DetailFranchiseTimeline from './components/detail/DetailFranchiseTimeline'
import DetailHistoryTable from './components/detail/DetailHistoryTable'
import DetailReview from './components/detail/DetailReview'
import { BasedOnDisplay } from './components/BasedOn'
import DetailNotes from './components/detail/DetailNotes'
import { t } from './i18n'
import { formatMinutes, sessionStats } from './utils/ereader'
import { missingVolumes, sagaBooks } from './utils/saga'

const timelineSortKey = (i: Item) => i.releaseDate || i.releaseYear || ''
const yearOf = (i: Item) => timelineSortKey(i).slice(0, 4)

interface Props {
  item: BookItem
  groups: Collection[]
  allBooks: AnyItem[]     // sibling lookup still uses the bag — franchise / related pull from every category
  onClose: () => void
  onEdit: () => void
  onDuplicate: () => void
  onNavigate: (id: string) => void
  allItems?: AnyItem[]
  onOpenCrossLibraryFranchise?: (franchise: string) => void
  franchiseSections?: FranchiseSection[]
  franchiseViewMode?: 'year' | 'sections' | 'graph'
  franchiseGraph?: FranchiseGraph
}

export default function BookDetailModal({ item, groups, allBooks, onEdit, onDuplicate, onNavigate, allItems, onOpenCrossLibraryFranchise, franchiseSections, franchiseViewMode, franchiseGraph }: Props) {
  const bs = getBookStatus(item.bookStatus)
  const customStatusName = useCustomStatusName()(item)
  // Same franchise/related/recommended shape as every other detail view —
  // Books share the code path so behaviour is identical.
  const franchiseItems = item.franchise
    ? allBooks.filter((a) => a.franchise === item.franchise).sort((a, b) => timelineSortKey(a).localeCompare(timelineSortKey(b)))
    : []
  const relatedEntries = (item.relatedItems ?? [])
    .map((r) => ({ ref: allBooks.find((a) => a.id === r.itemId), rel: r }))
    .filter((x) => x.ref)
    .map(({ ref, rel }) => ({ item: ref!, badge: rel.relation }))
  const recommendedEntries = (item.recommendedItems ?? [])
    .map((id) => allBooks.find((a) => a.id === id))
    .filter((x): x is Item => !!x)
    .map((it) => ({ item: it }))

  const relatedCount = relatedEntries.length + recommendedEntries.length + Math.max(0, franchiseItems.length - 1)
  const noteCount = (item.chapterNotes?.length ?? 0) + (item.highlights?.length ?? 0)
  const pace = sessionStats(item.readingSessions)
  const series = sagaBooks(allBooks, item.saga)
  const gaps = missingVolumes(series)

  return (
    <DetailShell
      item={item}
      chips={[(customStatusName ?? bs.label), item.bookFormat ? getBookFormatLabel(item.bookFormat) : null, item.pubStatus ? getPublicationStatusLabel(item.pubStatus) : null]}
      subtitle={item.alternativeTitles && item.alternativeTitles.length > 0 ? item.alternativeTitles.join(' · ') : undefined}
      meta={item.authors && item.authors.length > 0 ? item.authors.join(', ') : undefined}
      stats={[
        [t('Rating'), item.rating ? <RatingText value={item.rating} categoryId={item.categoryId} /> : null],
        [t('Pages'), item.pagesRead ? t('{pagesRead}{value}', { pagesRead: item.pagesRead, value: item.totalPages ? ` ${t('/ {totalPages}', { totalPages: item.totalPages })}` : '' }) : item.totalPages ? t('{totalPages} total', { totalPages: item.totalPages }) : null],
        [t('Series'), item.saga ? t('{saga}{value}', { saga: item.saga, value: item.sagaIndex ? ` ${t('#{sagaIndex}', { sagaIndex: item.sagaIndex })}` : '' }) : null],
        [t('Finished'), item.finishedAt ? formatDay(item.finishedAt) : null],
      ]}
      onEdit={onEdit}
      onDuplicate={onDuplicate}
      onExport={() => exportItemAsJson(item as unknown as Record<string, unknown>, item.title)}
      tabs={[
        {
          id: 'overview',
          label: t('Overview'),
          content: (
            <>
              {allItems && <BasedOnDisplay itemId={item.id} allItems={allItems} onNavigate={onNavigate} />}
              {item.description && <p className="detail-description">{item.description}</p>}
              <DetailFacts facts={[
                [t('Authors'), item.authors?.join(', ')],
                [t('Publisher'), item.publisher],
                [t('Published'), item.releaseDate ? formatDay(item.releaseDate) : item.releaseYear],
                [t('Series'), item.saga ? t('{saga}{value}', { saga: item.saga, value: item.sagaIndex ? ` ${t('· {sagaIndex}', { sagaIndex: item.sagaIndex })}` : '' }) : null],
                [t('Translator'), item.translator],
                ['ISBN', item.isbn],
                [t('Format'), item.bookFormat ? getBookFormatLabel(item.bookFormat) : null],
                [t('Genres'), item.genres?.join(', ')],
                [t('Source'), item.bookSource ? getBookSourceLabel(item.bookSource) : null],
                [t('Age rating'), item.ageRating ? getAgeRatingLabel(item.ageRating) : null],
                [t('Started'), item.startDate ? formatDay(item.startDate) : null],
                [t('Reading time'), pace.minutes ? [formatMinutes(pace.minutes), pace.pagesPerHour ? t('{n} pages an hour', { n: pace.pagesPerHour }) : null].filter(Boolean).join(' · ') : null],
                [t('Groups'), groups.length > 0 ? groups.map((g) => g.name).join(', ') : null],
              ]} />
              {item.tags && item.tags.length > 0 && <DetailSection title={t('Tags')}><DetailChips values={item.tags} /></DetailSection>}
              <DetailReview review={item.bookReview} hasSpoilers={item.hasSpoilers} />
              <DetailNotes notes={item.notes} />
              <CustomFieldsView fields={item.customFields} />
            </>
          ),
        },
        {
          id: 'highlights',
          label: t('Highlights'),
          count: noteCount,
          hidden: noteCount === 0,
          content: <>
          {item.chapterNotes && item.chapterNotes.length > 0 && (
            <div className="field-group">
              <label>{t('Notes per chapter ({chapterNotes})', { chapterNotes: item.chapterNotes.length })}</label>
              <ul className="chapter-notes-list detail">
                {item.chapterNotes.map((n) => (
                  <li key={n.id} className="chapter-notes-row">
                    <span className="chapter-notes-chapter-static">{n.chapter}</span>
                    <p className="chapter-notes-body-static">{n.note}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {item.highlights && item.highlights.length > 0 && (
            <div className="field-group">
              <label>{t('Highlights & notes ({highlights})', { highlights: item.highlights.length })}</label>
              <ul className="highlights-list">
                {item.highlights.map((h) => (
                  <li key={h.id} className="highlights-row">
                    {h.text && <blockquote className="highlights-text">{h.text}</blockquote>}
                    {h.note && <p className="highlights-note"><span className="highlights-note-label">{t('Note')}</span> {h.note}</p>}
                    <div className="highlights-meta">
                      {h.page && <span>{t('Page {page}', { page: h.page })}</span>}
                      {h.location && <span>{t('Loc {location}', { location: h.location })}</span>}
                      {h.addedAt && <span>{h.addedAt}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          </>,
        },
        {
          id: 'series',
          label: t('Series'),
          count: series.length,
          hidden: series.length < 2,
          content: (
            <div className="field-group">
              <label>{t('{saga} in order', { saga: item.saga ?? '' })}</label>
              <ol className="saga-list">
                {series.map((b) => (
                  <li key={b.id} className={b.id === item.id ? 'current' : ''}>
                    <span className="saga-index">{b.sagaIndex ? `#${b.sagaIndex}` : '—'}</span>
                    {b.cover ? <img src={assetSrc(b.cover)} alt="" /> : <span className="saga-cover" />}
                    <button type="button" className="link-btn" disabled={b.id === item.id} onClick={() => onNavigate(b.id)}>{b.title}</button>
                    <span className="hint">{getBookStatus(b.bookStatus).label}</span>
                  </li>
                ))}
              </ol>
              {gaps.length > 0 && <p className="hint">{t('Not in your library: {list}', { list: gaps.map((n) => `#${n}`).join(', ') })}</p>}
            </div>
          ),
        },
        {
          id: 'history',
          label: t('Rereads'),
          count: item.rewatches?.length,
          hidden: !item.rewatches || item.rewatches.length === 0,
          content: <DetailHistoryTable label={t('Reread history')} entries={item.rewatches ?? []} />,
        },
        {
          id: 'related',
          label: t('Related'),
          count: relatedCount,
          hidden: relatedCount === 0,
          content: (
            <>
              <DetailCoverStrip label={t('Related')} entries={relatedEntries} onNavigate={onNavigate} />
              <DetailFranchiseTimeline items={franchiseItems} currentId={item.id} franchise={item.franchise} yearOf={yearOf} onNavigate={onNavigate} onOpenCrossLibrary={onOpenCrossLibraryFranchise} sections={franchiseSections} viewMode={franchiseViewMode} graph={franchiseGraph} />
              <DetailCoverStrip label={t('Recommendations')} entries={recommendedEntries} onNavigate={onNavigate} />
            </>
          ),
        },
      ]}
    />
  )
}
