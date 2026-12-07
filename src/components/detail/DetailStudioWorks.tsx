// The other library entries by each of an anime's studios, with the
// studio's average rating across everything of theirs you've rated.

import type { Item } from '../../types'
import { useRatingText } from '../../app/ratingScale'
import type { StudioWorks } from '../../utils/studioWorks'
import DetailCoverStrip from './DetailCoverStrip'
import { t } from '../../i18n'

export default function DetailStudioWorks({ item, works, onNavigate }: {
  item: Item
  works: StudioWorks[]
  onNavigate: (id: string) => void
}) {
  const rt = useRatingText()
  return (
    <>
      {works.map((w) => {
        const parts = [w.studio, t('{count} in your library', { count: w.others.length + 1 })]
        if (w.average !== null) parts.push(t('{rating} average', { rating: rt(Math.round(w.average * 10) / 10, item.categoryId) }))
        return (
          <DetailCoverStrip
            key={w.studio}
            label={parts.join(' · ')}
            entries={w.others.map((o) => ({ item: o }))}
            onNavigate={onNavigate}
          />
        )
      })}
    </>
  )
}
