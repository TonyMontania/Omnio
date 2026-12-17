// BoardGameGeek metadata for Board Games: search a game, then bring its
// players, length, weight, designers, publishers, categories, mechanics
// and box art. Uses the user's own token from Settings → Integrations.

import type { Item } from '../types'
import { FetcherModal, type FetcherResult } from '../components/FetcherModal'
import { assetBasename, downloadImageAsset } from '../utils/files'
import { getGames, searchGames, thingPatch, type BggHit } from './bgg'
import { t } from '../i18n'

interface Props {
  token?: string
  initialQuery: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}

const message = (e: unknown) => String(e instanceof Error ? e.message : e)

export default function BggFetcher({ token = '', initialQuery, onApply, onClose }: Props) {
  const search = async (query: string): Promise<FetcherResult<BggHit>> => {
    try {
      return { ok: true, data: await searchGames(token, query) }
    } catch (e) {
      return { ok: false, error: message(e) }
    }
  }

  const apply = async (hit: BggHit) => {
    const [game] = await getGames(token, [hit.id])
    if (!game) throw new Error(t('BoardGameGeek did not return this game.'))
    const coverPath = game.image
      ? await downloadImageAsset(game.image, 'board_games', 'cover', assetBasename(game.name, 'cover')) as string | null
      : null
    onApply(thingPatch(game) as Partial<Item>, coverPath || undefined, undefined)
    onClose()
  }

  return (
    <FetcherModal<BggHit>
      title={t('BoardGameGeek · Board Games')}
      disabled={!token.trim()}
      disabledMessage={<>{t('Add your BoardGameGeek token in Settings → Integrations first.')}</>}
      hint={<>{t('Applying fills title, description, box art, year, players, play time, age, weight, designers, publishers, categories and mechanics. Your status, plays, rating and notes are left alone.')}</>}
      placeholder={t('Search a board game…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(hit) => ({
        key: hit.id,
        title: hit.name,
        sub: hit.year ?? '',
        year: hit.year,
      })}
    />
  )
}
