// Ratings at a glance: a bar per season (its own rating, or the average
// of its rated episodes) and a grid of episode ratings, one row per
// season. Shared by series (seasons) and anime (a single episode row).

import type { SeasonBar, RatingRow } from '../../utils/seasonRatings'
import { ratingBand } from '../../utils/seasonRatings'
import { t } from '../../i18n'

export default function DetailRatingChart({ bars, rows }: { bars: SeasonBar[]; rows: RatingRow[] }) {
  return (
    <div className="rating-chart">
      {bars.length >= 2 && (
        <div className="rating-bars" role="list">
          {bars.map((b) => (
            <div
              key={b.id}
              className="rating-bar"
              role="listitem"
              title={b.averaged ? t('Season {number}: {rating} (episode average)', { number: b.number, rating: b.value }) : t('Season {number}: {rating}', { number: b.number, rating: b.value })}
            >
              <span className="rating-bar-value">{b.value}</span>
              <span className="rating-bar-track">
                <span className={b.averaged ? 'rating-bar-fill averaged' : 'rating-bar-fill'} style={{ height: `${(b.value / 5) * 100}%` }} />
              </span>
              <span className="rating-bar-label">{t('S{number}', { number: b.number })}</span>
            </div>
          ))}
        </div>
      )}
      {rows.length > 0 && (
        <div className="rating-grid">
          {rows.map((r) => (
            <div key={r.id} className="rating-grid-row">
              <span className="rating-grid-label">{r.label}</span>
              <div className="rating-grid-cells">
                {r.cells.map((c) => (
                  <span
                    key={c.id}
                    className={`rating-cell band-${ratingBand(c.rating)}`}
                    title={c.rating ? t('Ep. {number}: {rating}', { number: c.number, rating: c.rating }) : t('Ep. {number}: not rated', { number: c.number })}
                  >
                    {c.rating ?? ''}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {bars.some((b) => b.averaged) && bars.length >= 2 && (
        <p className="rating-chart-note">{t('Lighter bars are the average of the rated episodes.')}</p>
      )}
    </div>
  )
}
