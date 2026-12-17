// Card search for the Trading Cards library: Scryfall for Magic, the
// Pokémon TCG API and YGOPRODeck for Yu-Gi-Oh!. Each result is one
// printing, so picking it brings that set, number, rarity and price.

import type { Item } from '../types'
import { FetcherModal, type FetcherResult } from '../components/FetcherModal'
import { assetBasename, downloadImageAsset } from '../utils/files'
import { cardPatch, searchCards, type CardHit, type DbCardGame } from './cards'
import { formatPrice } from './money'
import { t } from '../i18n'

interface Props {
  game: DbCardGame
  initialQuery: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}

const TITLES: Record<DbCardGame, string> = {
  magic: 'Scryfall · Magic: The Gathering',
  pokemon: 'Pokémon TCG',
  yugioh: 'YGOPRODeck · Yu-Gi-Oh!',
}

const message = (e: unknown) => String(e instanceof Error ? e.message : e)

export default function CardFetcher({ game, initialQuery, onApply, onClose }: Props) {
  const search = async (query: string): Promise<FetcherResult<CardHit>> => {
    try {
      return { ok: true, data: await searchCards(game, query) }
    } catch (e) {
      return { ok: false, error: message(e) }
    }
  }

  const apply = async (hit: CardHit) => {
    const coverPath = hit.image
      ? await downloadImageAsset(hit.image, 'tcg_cards', 'cover', assetBasename(`${hit.name} ${hit.setCode ?? ''} ${hit.number ?? ''}`, 'cover')) as string | null
      : null
    onApply(cardPatch(hit) as Partial<Item>, coverPath || undefined, undefined)
    onClose()
  }

  return (
    <FetcherModal<CardHit>
      title={TITLES[game]}
      hint={<>{t('Each result is one printing. Applying fills name, set, number, rarity, type, illustrator, card text, image and market price. Your copies, condition and notes are left alone.')}</>}
      placeholder={t('Search a card…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(hit) => ({
        key: hit.key,
        title: hit.name,
        sub: [hit.set, hit.number ? `#${hit.number}` : null, hit.rarity, hit.released?.slice(0, 4), formatPrice(hit.price, hit.currency)].filter(Boolean).join(' · '),
        thumbUrl: hit.image,
        year: hit.released,
      })}
    />
  )
}
