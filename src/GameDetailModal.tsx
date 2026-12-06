import { priceLine } from './utils/priceWatch'
import { formatRunTime } from './utils/speedruns'
import { copySummary } from './utils/physicalCopies'
import { useCustomStatusName } from './app/customStatuses'
import { useState } from 'react'
import RatingText from './components/RatingText'
import { getOwnershipLabel, getGameStatus, getGameSourceLabel, getAgeRatingLabel, assetSrc } from './types'
import AchievementsBoard from './components/AchievementsBoard'
import SubItemsView from './components/detail/SubItemsView'
import type { Item, AnyItem, GameItem, Collection, FranchiseSection, FranchiseGraph } from './types'
import DetailShell, { DetailChips, DetailFacts, DetailSection } from './components/detail/DetailShell'
import ImageLightbox from './components/ImageLightbox'
import { exportItemAsJson } from './utils/files'
import { formatBytes, formatDate, formatDay } from './utils/format'
import DetailCoverStrip from './components/detail/DetailCoverStrip'
import CustomFieldsView from './components/CustomFieldsView'
import DetailFranchiseTimeline from './components/detail/DetailFranchiseTimeline'
import DetailHistoryTable from './components/detail/DetailHistoryTable'
import DetailReview from './components/detail/DetailReview'
import { BasedOnDisplay } from './components/BasedOn'
import DetailNotes from './components/detail/DetailNotes'
import ServiceLogo, { type ServiceName } from './components/ServiceLogo'
import { plural, t } from './i18n'

// Store slug (as saved on the Item) → ServiceLogo service key. Both
// enums overlap almost 1:1; only `official` and `other` map to null
// so the link renders with a neutral chevron icon instead of a badge.
const STORE_SLUG_TO_LOGO: Record<string, ServiceName | null> = {
  steam: 'steam', gog: 'gog', epic: 'epic', itch: 'itch',
  humble: 'humble', ubi: 'ubi', ea: 'ea', battlenet: 'battlenet',
  rockstar: 'rockstar', nintendo: 'nintendo', playstation: 'playstation',
  xbox: 'xbox', official: null, other: null,
}

interface Props {
  item: GameItem
  groups: Collection[]
  allGames: AnyItem[]
  onClose: () => void
  onEdit: () => void
  onDuplicate: () => void
  onNavigate: (id: string) => void
  allItems?: AnyItem[]
  onOpenCrossLibraryFranchise?: (franchise: string) => void
  franchiseSections?: FranchiseSection[]
  franchiseViewMode?: 'year' | 'sections' | 'graph'
  franchiseGraph?: FranchiseGraph
  onSyncAchievements?: () => Promise<void>
}

const timelineSortKey = (i: Item) => i.releaseDate || i.releaseYear || ''
const yearOf = (i: Item) => timelineSortKey(i).slice(0, 4)

export default function GameDetailModal({ item, groups, allGames, onEdit, onDuplicate, onNavigate, allItems, onOpenCrossLibraryFranchise, franchiseSections, franchiseViewMode, franchiseGraph, onSyncAchievements }: Props) {
  const [screenshotLightbox, setScreenshotLightbox] = useState<number | null>(null)
  const gs = getGameStatus(item.gameStatus)
  const customStatusName = useCustomStatusName()(item)
  const year = item.releaseDate ? new Date(item.releaseDate).getFullYear() : null
  const franchiseItems = item.franchise
    ? allGames.filter((a) => a.franchise === item.franchise).sort((a, b) => timelineSortKey(a).localeCompare(timelineSortKey(b)))
    : []
  const relatedEntries = (item.relatedItems ?? [])
    .map((r) => ({ ref: allGames.find((a) => a.id === r.itemId), rel: r }))
    .filter((x) => x.ref)
    .map(({ ref, rel }) => ({ item: ref!, badge: rel.relation }))
  const recommendedEntries = (item.recommendedItems ?? [])
    .map((id) => allGames.find((a) => a.id === id))
    .filter((x): x is Item => !!x)
    .map((it) => ({ item: it }))
  const originalWork = item.originalWorkId ? allGames.find((a) => a.id === item.originalWorkId) : null
  const derivedWorks = allGames.filter((a) => a.originalWorkId === item.id)

  const facts: [string, React.ReactNode][] = [
    [t('Developers'), item.devs?.join(', ')],
    [t('Publishers'), item.publishers?.join(', ')],
    [t('Released'), item.releaseDate ? formatDay(item.releaseDate) : item.releaseYear],
    [t('Platforms'), item.platforms?.join(', ')],
    [t('Genres'), item.genres?.join(', ')],
    [t('Franchise'), item.franchise],
    [t('Source'), item.gameSource ? getGameSourceLabel(item.gameSource) : null],
    [t('Ownership'), item.ownership ? getOwnershipLabel(item.ownership) : null],
    [t('Physical copies'), item.physicalCopies?.length ? item.physicalCopies.map((c) => copySummary(c, t) || t('Physical copy')).join(' / ') : null],
    [t('On my wishlist'), item.wishlist ? (item.priceWatch ? priceLine(item.priceWatch) : t('Yes')) : null],
    [t('Age rating'), item.ageRating ? getAgeRatingLabel(item.ageRating) : null],
    [t('Steam Deck'), item.deckCompat && item.deckCompat !== 'unknown' ? <span className={`deck-chip deck-${item.deckCompat}`} style={{ textTransform: 'capitalize' }}>◆ {item.deckCompat}</span> : null],
    ['ProtonDB', item.protonRating ? <span style={{ textTransform: 'capitalize' }}>{item.protonRating}</span> : null],
    [t('Groups'), groups.length > 0 ? groups.map((g) => g.name).join(', ') : null],
  ]
  const playLogCount = (item.speedruns?.length ?? 0) + (item.playthroughs?.length ?? 0) + (item.saveFiles?.length ?? 0) + (item.rewatches?.length ?? 0) + (item.purchases?.length ?? 0)
  const relatedCount = relatedEntries.length + recommendedEntries.length + derivedWorks.length + (originalWork ? 1 : 0) + Math.max(0, franchiseItems.length - 1)

  return (
    <DetailShell
      item={item}
      altCovers={item.altCovers?.map((c) => c.path)}
      chips={[(customStatusName ?? gs.label), year ? String(year) : null, item.platforms?.[0]]}
      subtitle={item.alternativeTitles && item.alternativeTitles.length > 0 ? item.alternativeTitles.join(' · ') : undefined}
      meta={[item.devs?.join(', '), item.publishers?.join(', ')].filter(Boolean).join(' · ') || undefined}
      stats={[
        [t('Rating'), item.rating ? <RatingText value={item.rating} categoryId={item.categoryId} /> : null],
        [t('Time played'), item.playTime ? t('{playTime}h', { playTime: item.playTime }) : null],
        [t('Achievements'), item.achievementsUnlocked || item.achievementsTotal || item.achievements?.length ? t('{achievementsUnlocked} / {achievementsTotal}', {
          // With a list, count from it; the typed counter is the fallback.
          achievementsUnlocked: item.achievements?.length ? String(item.achievements.filter((a) => a.unlockedAt).length) : item.achievementsUnlocked || '0',
          achievementsTotal: item.achievementsTotal || (item.achievements?.length ? String(item.achievements.length) : '?'),
        }) : null],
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
              <DetailFacts facts={facts} />
              {item.tags && item.tags.length > 0 && <DetailSection title={t('Tags')}><DetailChips values={item.tags} /></DetailSection>}
          {item.storeLinks && item.storeLinks.length > 0 && (
            <div className="field-group">
              <label>{t('Store links')}</label>
              <div className="detail-store-links">
                {item.storeLinks.map((s) => {
                  const logoService = STORE_SLUG_TO_LOGO[s.store] ?? null
                  return (
                    <a
                      key={s.id}
                      className="pill static detail-store-link"
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={s.note || undefined}
                    >
                      {logoService ? <ServiceLogo service={logoService} size={16} /> : <span aria-hidden>↗</span>}
                      <span>{s.store}</span>
                    </a>
                  )
                })}
              </div>
            </div>
          )}

          {item.editions && item.editions.length > 0 && (
            <SubItemsView title={t('Editions')} entries={item.editions} zoomGroup={`game-editions-${item.id}`} />
          )}

          {item.bundleContents && item.bundleContents.length > 0 && (
            <SubItemsView title={t('Bundle contents')} entries={item.bundleContents} zoomGroup={`game-bundle-${item.id}`} />
          )}

          {item.dlcList && item.dlcList.length > 0 && (
            <SubItemsView title={t('DLC & expansions')} entries={item.dlcList} zoomGroup={`game-dlc-${item.id}`} />
          )}
          {item.addonsList && item.addonsList.length > 0 && (
            <SubItemsView title={t('Addons')} entries={item.addonsList.map(({ id, name, cover }) => ({ id, name, cover }))} zoomGroup={`game-addons-${item.id}`} />
          )}

          <DetailReview review={item.gameReview} hasSpoilers={item.hasSpoilers} />
          <DetailNotes notes={item.notes} />
              <CustomFieldsView fields={item.customFields} />
            </>
          ),
        },
        {
          id: 'achievements',
          label: t('Achievements'),
          count: item.achievements?.length,
          hidden: !item.achievements || item.achievements.length === 0,
          content: <>
          {item.achievements && item.achievements.length > 0 && <AchievementsBoard achievements={item.achievements} onSync={onSyncAchievements} />}

        </>,
        },
        {
          id: 'media',
          label: t('Screenshots'),
          count: item.screenshots?.length,
          hidden: !item.screenshots || item.screenshots.length === 0,
          content: <>
          {item.screenshots && item.screenshots.length > 0 && (
            <div className="field-group">
              <label>{t('Screenshots ({screenshots})', { screenshots: item.screenshots.length })}</label>
              <div className="screenshots-grid detail">
                {item.screenshots.map((s, i) => (
                  <figure key={s.id} className="screenshot-tile">
                    <img
                      src={assetSrc(s.path)}
                      alt={s.caption || s.filename}
                      loading="lazy"
                      onClick={() => setScreenshotLightbox(i)}
                      title={t('Click to view full size')}
                      style={{ cursor: 'zoom-in' }}
                    />
                    {s.caption && <figcaption className="screenshot-caption-static">{s.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </div>
          )}

          {screenshotLightbox !== null && item.screenshots && (
            <ImageLightbox
              images={item.screenshots.map((s) => ({ src: s.path, caption: s.caption, label: s.filename }))}
              index={screenshotLightbox}
              onIndex={setScreenshotLightbox}
              onClose={() => setScreenshotLightbox(null)}
            />
          )}

        </>,
        },
        {
          id: 'log',
          label: t('Play log'),
          count: playLogCount,
          hidden: playLogCount === 0,
          content: <>
          {item.playthroughs && item.playthroughs.length > 0 && (() => {
            const totalSeconds = item.playthroughs!.reduce((sum, p) => {
              const raw = p.hours ?? ''
              const m = raw.match(/^(\d+(?:\.\d+)?)\s*h/i) || raw.match(/^(\d+(?:\.\d+)?)$/) || raw.match(/^(\d+):(\d+)$/)
              if (!m) return sum
              if (m.length === 3 && m[2] !== undefined) return sum + (parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60)
              return sum + Math.round(parseFloat(m[1]) * 3600)
            }, 0)
            const totalHours = totalSeconds > 0 ? (totalSeconds / 3600).toFixed(1) : null
            return (
              <div className="field-group">
                <label>{plural(item.playthroughs!.length, 'Playthroughs · {n} run{value}', 'Playthroughs · {n} runs{value}', { value: totalHours ? ` ${t('· {totalHours}h', { totalHours: totalHours })}` : '' })}</label>
                <ul className="detail-playthroughs">
                  {item.playthroughs!.map((p, i) => {
                    const summary = [p.character, p.difficulty, p.platform].filter(Boolean).join(' · ')
                    return (
                      <li key={p.id} className="detail-playthrough">
                        <div className="detail-playthrough-head">
                          <span className="detail-playthrough-num">#{i + 1}</span>
                          <span className="detail-playthrough-summary">{summary || t('Run')}</span>
                          {p.hours && <span className="detail-playthrough-hours">{p.hours}</span>}
                          {p.finishedAt && <span className="detail-playthrough-date">{t('Finished {finishedAt}', { finishedAt: p.finishedAt })}</span>}
                          {!p.finishedAt && p.startedAt && <span className="detail-playthrough-date">{t('Started {startedAt}', { startedAt: p.startedAt })}</span>}
                        </div>
                        {p.coop && <div className="detail-playthrough-meta">{t('Co-op / solo: {coop}', { coop: p.coop })}</div>}
                        {p.achievementsHit && p.achievementsHit.length > 0 && (
                          <div className="detail-playthrough-meta">{t('Milestones: {achievementsHit}', { achievementsHit: p.achievementsHit.join(', ') })}</div>
                        )}
                        {p.note && <p className="detail-playthrough-note">{p.note}</p>}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })()}

          {item.speedruns && item.speedruns.length > 0 && (
            <DetailSection title={t('Speedruns')}>
              <ul className="speedrun-list">
                {item.speedruns.map((r) => (
                  <li key={r.id} className="speedrun-row">
                    <span className="speedrun-category">{r.category}</span>
                    <span className="speedrun-time">
                      {r.url
                        ? <a href={r.url} onClick={(e) => { e.preventDefault(); void window.ipcRenderer.invoke('updates:open-url', r.url) }}>{formatRunTime(r.seconds)}</a>
                        : formatRunTime(r.seconds)}
                    </span>
                    {r.place != null && <span className="hint">{t('Place {n}', { n: r.place })}</span>}
                    {r.date && <span className="hint">{formatDay(r.date)}</span>}
                  </li>
                ))}
              </ul>
            </DetailSection>
          )}

          {item.saveFiles && item.saveFiles.length > 0 && (
            <div className="field-group">
              <label>{t('Save files')}</label>
              <ul className="save-files-list detail">
                {item.saveFiles.map((s) => {
                  const size = formatBytes(s.size)
                  const when = formatDate(s.addedAt)
                  return (
                    <li key={s.id} className="save-files-row">
                      <div className="save-files-meta">
                        <span className="save-files-name" title={s.filename}>{s.filename}</span>
                        <span className="save-files-sub">
                          {size} · {when}
                          {s.note && <> · <em>{s.note}</em></>}
                        </span>
                      </div>
                      <div className="save-files-actions">
                        <button
                          type="button"
                          onClick={() => window.ipcRenderer.invoke('asset-blob:reveal', s.path)}
                          title={t('Open folder in file manager')}
                        >{t('Open folder')}</button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <DetailHistoryTable label={t('Replay history')} entries={item.rewatches ?? []} />
          {item.purchases && item.purchases.length > 0 && (
            <div className="field-group">
              <label>{plural(item.purchases.length, 'Purchase log · {n} entry', 'Purchase log · {n} entries')}</label>
              <table className="track-table detail-purchase-table">
                <thead>
                  <tr>
                    <th className="col-num">{t('Date')}</th>
                    <th className="col-title">{t('Store')}</th>
                    <th className="col-length">{t('Price')}</th>
                    <th className="col-length">{t('Discount')}</th>
                    <th>{t('Note')}</th>
                    <th className="col-spacer"></th>
                  </tr>
                </thead>
                <tbody>
                  {item.purchases.map((p) => (
                    <tr key={p.id}>
                      <td className="col-num">{p.date ?? '—'}</td>
                      <td className="col-title">{p.storeLabel ?? '—'}</td>
                      <td className="col-length">{p.price ? t('{price}{value}', { price: p.price, value: p.currency ? ` ${t('{currency}', { currency: p.currency })}` : '' }) : '—'}</td>
                      <td className="col-length">{p.discount ?? ''}</td>
                      <td>{p.note ?? ''}</td>
                      <td className="col-spacer"></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </>,
        },
        {
          id: 'related',
          label: t('Related'),
          count: relatedCount,
          hidden: relatedCount === 0,
          content: <>
          <DetailCoverStrip label={t('Related')} entries={relatedEntries} onNavigate={onNavigate} />
          {originalWork && (
            <DetailCoverStrip label={t('Original work')} entries={[{ item: originalWork }]} onNavigate={onNavigate} />
          )}
          <DetailCoverStrip
            label={t('Derived works')}
            entries={derivedWorks.map((d) => ({ item: d, badge: d.gameSource ? getGameSourceLabel(d.gameSource) : undefined }))}
            onNavigate={onNavigate}
          />
          <DetailFranchiseTimeline items={franchiseItems} currentId={item.id} franchise={item.franchise} yearOf={yearOf} onNavigate={onNavigate} onOpenCrossLibrary={onOpenCrossLibraryFranchise} sections={franchiseSections} viewMode={franchiseViewMode} graph={franchiseGraph} />
          <DetailCoverStrip label={t('Recommendations')} entries={recommendedEntries} onNavigate={onNavigate} />
        </>,
        },
      ]}
    />
  )
}
