// Detail view of the collection libraries (board games, figures, cards).

import { useCustomStatusName } from '../app/customStatuses'
import RatingText from '../components/RatingText'
import type { AnyItem, Collection, Item } from '../types'
import { OWN_STATUS_OPTIONS } from '../types'
import type { CollectibleItem } from '../types/items'
import type { BoardGamePlay } from '../types/collectibles'
import DetailShell, { DetailChips, DetailFacts, DetailSection } from '../components/detail/DetailShell'
import DetailCoverStrip from '../components/detail/DetailCoverStrip'
import DetailNotes from '../components/detail/DetailNotes'
import CustomFieldsView from '../components/CustomFieldsView'
import { BasedOnDisplay } from '../components/BasedOn'
import { formatDay } from '../utils/format'
import { formatMinutes } from '../utils/ereader'
import { exportItemAsJson } from '../utils/files'
import { t } from '../i18n'
import BoardGamePlaysEditor from './BoardGamePlaysEditor'
import { playStats } from './plays'
import { formatPrice } from './money'
import { cardValue, currentPrice } from './cards'
import { useState } from 'react'
import { CARD_CONDITION_OPTIONS, CARD_GAME_OPTIONS } from '../types'

interface Props {
  item: CollectibleItem
  groups: Collection[]
  allItems: AnyItem[]
  onEdit: () => void
  onDuplicate: () => void
  onNavigate: (id: string) => void
  /** Saves a change made here (plays logged from the detail view). */
  onPatch?: (patch: Partial<AnyItem>) => void
}

const range = (lo?: string, hi?: string) => lo && hi && lo !== hi ? `${lo}–${hi}` : lo || hi || null

export default function CollectibleDetailModal({ item, groups, allItems, onEdit, onDuplicate, onNavigate, onPatch }: Props) {
  const customStatusName = useCustomStatusName()(item)
  const status = OWN_STATUS_OPTIONS.find((o) => o.value === (item.ownStatus ?? 'owned'))
  const isBoardGame = item.categoryId === 'board_games'
  const isFigure = item.categoryId === 'figures'
  const isCard = item.categoryId === 'tcg_cards'
  const [priceState, setPriceState] = useState<'idle' | 'busy' | 'none' | 'error'>('idle')
  const copies = Math.max(1, Number(item.cardQuantity) || 1)
  const value = isCard ? cardValue(item) : 0
  const marketPrice = formatPrice(item.cardPrice, item.cardPriceCurrency)
  const refreshPrice = async () => {
    setPriceState('busy')
    try {
      const next = await currentPrice(item)
      if (next) { onPatch?.(next); setPriceState('idle') } else setPriceState('none')
    } catch {
      setPriceState('error')
    }
  }
  const plays = playStats(item.bgPlays)
  const price = formatPrice(item.pricePaid, item.priceCurrency)

  const relatedEntries = (item.relatedItems ?? [])
    .map((r) => ({ ref: allItems.find((a) => a.id === r.itemId), rel: r }))
    .filter((x) => x.ref)
    .map(({ ref, rel }) => ({ item: ref!, badge: rel.relation }))
  const recommendedEntries = (item.recommendedItems ?? [])
    .map((id) => allItems.find((a) => a.id === id))
    .filter((x): x is Item => !!x)
    .map((it) => ({ item: it }))
  const relatedCount = relatedEntries.length + recommendedEntries.length

  const savePlays = (next: BoardGamePlay[]) => onPatch?.({ bgPlays: next.length > 0 ? next : undefined })

  return (
    <DetailShell
      item={item}
      coverShape={isBoardGame ? 'square' : 'poster'}
      chips={[customStatusName ?? status?.label, item.releaseYear]}
      subtitle={item.alternativeTitles && item.alternativeTitles.length > 0 ? item.alternativeTitles.join(' · ') : undefined}
      meta={isBoardGame && item.bgDesigners && item.bgDesigners.length > 0 ? item.bgDesigners.join(', ') : isFigure ? [item.figCharacter, item.figSeries].filter(Boolean).join(' · ') || undefined : undefined}
      stats={isBoardGame ? [
        [t('Rating'), item.rating ? <RatingText value={item.rating} categoryId={item.categoryId} /> : null],
        [t('Players'), range(item.bgPlayersMin, item.bgPlayersMax)],
        [t('Play time'), item.bgPlayTime ? `${item.bgPlayTime} min` : null],
        [t('Logged plays'), plays.count > 0 ? String(plays.count) : null],
      ] : isCard ? [
        [t('Set'), [item.cardSetCode || item.cardSet, item.cardNumber ? `#${item.cardNumber}` : null].filter(Boolean).join(' · ') || null],
        [t('Rarity'), item.cardRarity],
        [t('Copies'), String(copies)],
        [t('Value'), value > 0 ? formatPrice(String(value), item.cardPriceCurrency) : null],
      ] : isFigure ? [
        [t('Rating'), item.rating ? <RatingText value={item.rating} categoryId={item.categoryId} /> : null],
        [t('Scale'), item.figScale],
        [t('Price paid'), price],
        [item.ownStatus === 'preordered' ? t('Due') : t('Release date'), item.releaseDate ? formatDay(item.releaseDate) : null],
      ] : [
        [t('Rating'), item.rating ? <RatingText value={item.rating} categoryId={item.categoryId} /> : null],
        [t('Price paid'), price],
      ]}
      actions={isCard && item.cardApiId && onPatch ? (
        <button type="button" className="secondary-btn" disabled={priceState === 'busy'} onClick={() => void refreshPrice()} title={priceState === 'none' ? t('No market price listed for this card.') : priceState === 'error' ? t('Could not reach the card database.') : undefined}>
          {priceState === 'busy' ? t('Checking…') : t('Update price')}
        </button>
      ) : undefined}
      onEdit={onEdit}
      onDuplicate={onDuplicate}
      onExport={() => exportItemAsJson(item as unknown as Record<string, unknown>, item.title)}
      tabs={[
        {
          id: 'overview',
          label: t('Overview'),
          content: (
            <>
              <BasedOnDisplay itemId={item.id} allItems={allItems} onNavigate={onNavigate} />
              {item.description && <p className="detail-description">{item.description}</p>}
              <DetailFacts facts={[
                ...(isBoardGame ? [
                  [t('Designers'), item.bgDesigners?.join(', ')],
                  [t('Publishers'), item.publishers?.join(', ')],
                  [t('Year published'), item.releaseYear],
                  [t('Players'), range(item.bgPlayersMin, item.bgPlayersMax)],
                  [t('Play time'), item.bgPlayTime ? `${item.bgPlayTime} min` : null],
                  [t('Minimum age'), item.bgMinAge ? `${item.bgMinAge}+` : null],
                  [t('Weight'), item.bgWeight ? `${item.bgWeight} / 5` : null],
                  [t('Categories'), item.genres?.join(', ')],
                  [t('Mechanics'), item.bgMechanics?.join(', ')],
                  ['BoardGameGeek', item.bggId ? <a href={`https://boardgamegeek.com/boardgame/${item.bggId}`} target="_blank" rel="noreferrer">#{item.bggId}</a> : null],
                ] as [string, React.ReactNode][] : []),
                ...(isCard ? [
                  [t('Card game'), CARD_GAME_OPTIONS.find((o) => o.value === item.cardGame)?.label],
                  [t('Set'), item.cardSet],
                  [t('Set code'), item.cardSetCode],
                  [t('Number'), item.cardNumber],
                  [t('Rarity'), item.cardRarity],
                  [t('Type'), item.cardType],
                  [t('Illustrator'), item.cardArtist],
                  [t('Copies'), String(copies)],
                  [t('Foil'), item.cardFoil ? t('Yes') : null],
                  [t('Condition'), CARD_CONDITION_OPTIONS.find((o) => o.value === item.cardCondition)?.label],
                  [t('Language'), item.cardLanguage],
                  [t('Market price'), marketPrice ? (item.cardPriceAt ? t('{price} (checked on {date})', { price: marketPrice, date: formatDay(item.cardPriceAt) }) : marketPrice) : null],
                ] as [string, React.ReactNode][] : []),
                ...(isFigure ? [
                  [t('Character'), item.figCharacter],
                  [t('Comes from'), item.figSeries],
                  [t('Maker'), item.figMaker],
                  [t('Line'), item.figLine],
                  [t('Scale'), item.figScale],
                  [t('Height'), item.figHeight ? `${item.figHeight} mm` : null],
                  [t('Sculptor'), item.figSculptor],
                  [t('Barcode'), item.figJan],
                  [t('Still in its box'), item.figBoxed ? t('Yes') : null],
                ] as [string, React.ReactNode][] : []),
                [t('Price paid'), price],
                [t('Shop'), item.shop],
                [t('Release date'), item.releaseDate ? formatDay(item.releaseDate) : null],
                [t('Arrived on'), item.acquiredAt ? formatDay(item.acquiredAt) : null],
                [t('Franchise'), item.franchise],
                [t('Groups'), groups.length > 0 ? groups.map((g) => g.name).join(', ') : null],
              ]} />
              {item.tags && item.tags.length > 0 && <DetailSection title={t('Tags')}><DetailChips values={item.tags} /></DetailSection>}
              <DetailNotes notes={item.notes} />
              <CustomFieldsView fields={item.customFields} />
            </>
          ),
        },
        {
          id: 'plays',
          label: t('Logged plays'),
          count: plays.count,
          hidden: !isBoardGame || (plays.count === 0 && !onPatch),
          content: (
            <>
              {onPatch
                ? <BoardGamePlaysEditor plays={item.bgPlays ?? []} onChange={savePlays} />
                : <p className="hint">{t('{n} plays', { n: plays.count })}{plays.minutes > 0 ? ` · ${formatMinutes(plays.minutes)}` : ''}</p>}
              {plays.players.length > 0 && (
                <DetailSection title={t('Who played')}>
                  <DetailChips values={plays.players.map((p) => {
                    const wins = plays.winners.find((w) => w.name.toLowerCase() === p.name.toLowerCase())?.wins ?? 0
                    return wins > 0 ? t('{name} · {plays} played, {wins} won', { name: p.name, plays: p.plays, wins }) : t('{name} · {plays} played', { name: p.name, plays: p.plays })
                  })} />
                </DetailSection>
              )}
            </>
          ),
        },
        {
          id: 'related',
          label: t('Related'),
          count: relatedCount,
          hidden: relatedCount === 0,
          content: (
            <>
              <DetailCoverStrip label={t('Related')} entries={relatedEntries} onNavigate={onNavigate} />
              <DetailCoverStrip label={t('Recommendations')} entries={recommendedEntries} onNavigate={onNavigate} />
            </>
          ),
        },
      ]}
    />
  )
}
