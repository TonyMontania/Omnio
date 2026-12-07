import { type Settings } from '../app/settings'
import RatingText from '../components/RatingText'
import { CATEGORIES, isAnimeLikeCategory } from '../categories'
import { locale, t } from '../i18n'
import { CategoryIcon } from '../icons'
import BacklogChart from '../insights/BacklogChart'
import DistChart from '../insights/DistChart'
import GenreHeatmap from '../insights/GenreHeatmap'
import Heatmap from '../insights/Heatmap'
import { formatHours, getAnimeEpisodesPerMonth, getCategoryStats, getDistribution, getMangaChaptersPerMonth, getMonthlyActivity, getMoviesWatchedPerMonth, getMusicListensPerMonth, getSeriesEpisodesPerMonth, getTimeInvested, getTopActors, getTopArtists, getTopDevs, getTopDirectors, getTopGenres, getTopMagazines, getTopMangaArtists, getTopMangaAuthors, getTopMusicLabels, getTopNetworks, getTopPlatforms, getTopPublishers, getTopRated } from '../insights/stats'
import { studioStats, bestRatedStudios } from '../utils/studioWorks'
import { useRatingText } from '../app/ratingScale'
import { isMangaLike, type AnyItem, type MusicArtist } from '../types'
import { type CategoryId } from '../types/items'

interface Props {
  items: AnyItem[]
  musicArtists: MusicArtist[]
  musicList: AnyItem[]
  settings: Settings
  statsCategory: CategoryId
  setStatsCategory: (id: CategoryId) => void
  chartMode: 'pie' | 'bar'
}

// Statistics page: time invested, the per-library charts and the top lists.
export default function StatsView({ items, musicArtists, musicList, settings, statsCategory, setStatsCategory, chartMode }: Props) {
  const rt = useRatingText()
  const animeLike = items.filter((i) => isAnimeLikeCategory(i.categoryId))
  return (
    <>
      <div className="content-scroll">
      {(() => {
        const enabledCats = CATEGORIES.filter((c) => !settings.enabledCategories || settings.enabledCategories.includes(c.id))
        const rows = enabledCats.map((c) => getTimeInvested(c.id, items.filter((i) => i.categoryId === c.id)))
        const totalMinutes = rows.reduce((acc, r) => acc + r.minutes, 0)
        return (
          <section className="time-invested">
            <header>
              <h3 className="insights-subheading">{t('Time invested')}</h3>
              <span className="time-invested-total">{t('{totalMinutes} across your libraries', { totalMinutes: formatHours(totalMinutes) })}</span>
            </header>
            <div className="time-invested-grid">
              {rows.filter((r) => r.minutes > 0 || (r.units && r.units.count > 0)).map((r) => {
                const cat = enabledCats.find((c) => c.id === r.categoryId)!
                return (
                  <button key={r.categoryId} type="button" className={statsCategory === r.categoryId ? 'time-invested-tile active' : 'time-invested-tile'} onClick={() => setStatsCategory(cat.id)}>
                    <span className="time-invested-icon"><CategoryIcon id={cat.id} /></span>
                    <span className="time-invested-label">{cat.label}</span>
                    <span className="time-invested-value">{r.minutes > 0 ? formatHours(r.minutes) : t('{count} {label}', { count: r.units!.count.toLocaleString(locale()), label: r.units!.label })}</span>
                    {r.minutes > 0 && r.units && r.units.count > 0 && <span className="time-invested-sub">{r.units.count.toLocaleString(locale())} {r.units.label}</span>}
                  </button>
                )
              })}
            </div>
          </section>
        )
      })()}
      <h2 className="page-section-title stats-library-title"><CategoryIcon id={statsCategory} /> {CATEGORIES.find((c) => c.id === statsCategory)?.label}</h2>
      <DistChart data={getDistribution(statsCategory, items.filter((i) => i.categoryId === statsCategory))} mode={chartMode} />

      <Heatmap items={items.filter((i) => i.categoryId === statsCategory)} />

      <div className="stats-bar">
        {getCategoryStats(statsCategory, items.filter((i) => i.categoryId === statsCategory)).map((s) => (
          <div key={s.label} className="stat-pill">
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="insights-row">
        <div className="insights-col">
          <h3 className="insights-subheading">{t('Completed per month')}</h3>
          <div className="bar-chart month-chart">
            {getMonthlyActivity(items.filter((i) => i.categoryId === statsCategory)).map((m) => (
              <div key={m.label} className="bar-row">
                <span className="bar-label">{m.label}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.min(100, m.value * 20)}%`, background: 'var(--accent)' }} />
                </div>
                <span className="bar-value">{m.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="insights-col">
          <h3 className="insights-subheading">{t('Top rated')}</h3>
          <div className="top-rated-list">
            {getTopRated(items.filter((i) => i.categoryId === statsCategory)).length === 0 && <p className="hint">{t('No ratings yet.')}</p>}
            {getTopRated(items.filter((i) => i.categoryId === statsCategory)).map((i, idx) => (
              <div key={i.id} className="top-rated-row">
                <span className="top-rated-rank">#{idx + 1}</span>
                <span className="top-rated-title">{i.title}</span>
                <span className="top-rated-score"><RatingText value={i.rating!} categoryId={i.categoryId} /></span>
              </div>
            ))}
          </div>
        </div>

        {statsCategory === 'musica' && (
          <>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top artists')}</h3>
              <div className="top-rated-list">
                {getTopArtists(musicArtists, musicList).length === 0 && <p className="hint">{t('No artists with items yet.')}</p>}
                {getTopArtists(musicArtists, musicList).map((a, idx) => (
                  <div key={a.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{a.name}</span>
                    <span className="top-rated-score">{a.count} {a.count === 1 ? 'item' : 'items'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top genres')}</h3>
              <div className="top-rated-list">
                {getTopGenres(items.filter((i) => i.categoryId === 'musica')).length === 0 && <p className="hint">{t('No genres yet.')}</p>}
                {getTopGenres(items.filter((i) => i.categoryId === 'musica')).map((g, idx) => (
                  <div key={g.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{g.name}</span>
                    <span className="top-rated-score">{g.count} {g.count === 1 ? 'item' : 'items'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top labels')}</h3>
              <div className="top-rated-list">
                {getTopMusicLabels(items.filter((i) => i.categoryId === 'musica')).length === 0 && <p className="hint">{t('No labels yet.')}</p>}
                {getTopMusicLabels(items.filter((i) => i.categoryId === 'musica')).map((l, idx) => (
                  <div key={l.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{l.name}</span>
                    <span className="top-rated-score">{l.count} {l.count === 1 ? 'item' : 'items'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Listens per month')}</h3>
              <div className="bar-chart month-chart">
                {getMusicListensPerMonth(items.filter((i) => i.categoryId === 'musica')).map((m) => (
                  <div key={m.label} className="bar-row">
                    <span className="bar-label">{m.label}</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.min(100, m.value * 12)}%`, background: 'var(--accent)' }} />
                    </div>
                    <span className="bar-value">{m.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {statsCategory === 'anime' && (
          <>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Episodes watched per month')}</h3>
              <div className="bar-chart month-chart">
                {getAnimeEpisodesPerMonth(items.filter((i) => isAnimeLikeCategory(i.categoryId))).map((m) => (
                  <div key={m.label} className="bar-row">
                    <span className="bar-label">{m.label}</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.min(100, m.value * 4)}%`, background: 'var(--accent)' }} />
                    </div>
                    <span className="bar-value">{m.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top studios')}</h3>
              <div className="top-rated-list">
                {studioStats(animeLike).length === 0 && <p className="hint">{t('No studios yet.')}</p>}
                {studioStats(animeLike).map((s, idx) => (
                  <div key={s.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{s.name}</span>
                    <span className="top-rated-score">{s.count} {s.count === 1 ? 'item' : 'items'}{s.average !== null ? ` · ${rt(Math.round(s.average * 10) / 10, statsCategory)}` : ''}</span>
                  </div>
                ))}
              </div>
              {bestRatedStudios(animeLike).length > 0 && (
                <>
                  <h3 className="insights-subheading">{t('Best-rated studios')}</h3>
                  <div className="top-rated-list">
                    {bestRatedStudios(animeLike).map((s, idx) => (
                      <div key={s.name} className="top-rated-row">
                        <span className="top-rated-rank">#{idx + 1}</span>
                        <span className="top-rated-title">{s.name}</span>
                        <span className="top-rated-score">{rt(Math.round((s.average ?? 0) * 10) / 10, statsCategory)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {statsCategory === 'series' && (
          <>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Episodes watched per month')}</h3>
              <div className="bar-chart month-chart">
                {getSeriesEpisodesPerMonth(items.filter((i) => i.categoryId === 'series')).map((m) => (
                  <div key={m.label} className="bar-row">
                    <span className="bar-label">{m.label}</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.min(100, m.value * 4)}%`, background: 'var(--accent)' }} />
                    </div>
                    <span className="bar-value">{m.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top networks')}</h3>
              <div className="top-rated-list">
                {getTopNetworks(items.filter((i) => i.categoryId === 'series')).length === 0 && <p className="hint">{t('No networks yet.')}</p>}
                {getTopNetworks(items.filter((i) => i.categoryId === 'series')).map((n, idx) => (
                  <div key={n.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{n.name}</span>
                    <span className="top-rated-score">{n.count} {n.count === 1 ? 'item' : 'items'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top actors')}</h3>
              <div className="top-rated-list">
                {getTopActors(items.filter((i) => i.categoryId === 'series')).length === 0 && <p className="hint">{t('No actors yet.')}</p>}
                {getTopActors(items.filter((i) => i.categoryId === 'series')).map((a, idx) => (
                  <div key={a.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{a.name}</span>
                    <span className="top-rated-score">{a.count} {a.count === 1 ? 'item' : 'items'}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {statsCategory === 'videojuegos' && (
          <>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top developers')}</h3>
              <div className="top-rated-list">
                {getTopDevs(items.filter((i) => i.categoryId === 'videojuegos')).length === 0 && <p className="hint">{t('No developers yet.')}</p>}
                {getTopDevs(items.filter((i) => i.categoryId === 'videojuegos')).map((d, idx) => (
                  <div key={d.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{d.name}</span>
                    <span className="top-rated-score">{d.count} {d.count === 1 ? 'game' : 'games'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top publishers')}</h3>
              <div className="top-rated-list">
                {getTopPublishers(items.filter((i) => i.categoryId === 'videojuegos')).length === 0 && <p className="hint">{t('No publishers yet.')}</p>}
                {getTopPublishers(items.filter((i) => i.categoryId === 'videojuegos')).map((p, idx) => (
                  <div key={p.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{p.name}</span>
                    <span className="top-rated-score">{p.count} {p.count === 1 ? 'game' : 'games'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top platforms')}</h3>
              <div className="top-rated-list">
                {getTopPlatforms(items.filter((i) => i.categoryId === 'videojuegos')).length === 0 && <p className="hint">{t('No platforms yet.')}</p>}
                {getTopPlatforms(items.filter((i) => i.categoryId === 'videojuegos')).map((p, idx) => (
                  <div key={p.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{p.name}</span>
                    <span className="top-rated-score">{p.count} {p.count === 1 ? 'game' : 'games'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top genres')}</h3>
              <div className="top-rated-list">
                {getTopGenres(items.filter((i) => i.categoryId === 'videojuegos')).length === 0 && <p className="hint">{t('No genres yet.')}</p>}
                {getTopGenres(items.filter((i) => i.categoryId === 'videojuegos')).map((g, idx) => (
                  <div key={g.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{g.name}</span>
                    <span className="top-rated-score">{g.count} {g.count === 1 ? 'game' : 'games'}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {statsCategory === 'peliculas' && (
          <>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Movies watched per month')}</h3>
              <div className="bar-chart month-chart">
                {getMoviesWatchedPerMonth(items.filter((i) => i.categoryId === 'peliculas')).map((m) => (
                  <div key={m.label} className="bar-row">
                    <span className="bar-label">{m.label}</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.min(100, m.value * 12)}%`, background: 'var(--accent)' }} />
                    </div>
                    <span className="bar-value">{m.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top directors')}</h3>
              <div className="top-rated-list">
                {getTopDirectors(items.filter((i) => i.categoryId === 'peliculas')).length === 0 && <p className="hint">{t('No directors yet.')}</p>}
                {getTopDirectors(items.filter((i) => i.categoryId === 'peliculas')).map((d, idx) => (
                  <div key={d.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{d.name}</span>
                    <span className="top-rated-score">{d.count} {d.count === 1 ? 'movie' : 'movies'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top actors')}</h3>
              <div className="top-rated-list">
                {getTopActors(items.filter((i) => i.categoryId === 'peliculas')).length === 0 && <p className="hint">{t('No actors yet.')}</p>}
                {getTopActors(items.filter((i) => i.categoryId === 'peliculas')).map((a, idx) => (
                  <div key={a.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{a.name}</span>
                    <span className="top-rated-score">{a.count} {a.count === 1 ? 'movie' : 'movies'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top genres')}</h3>
              <div className="top-rated-list">
                {getTopGenres(items.filter((i) => i.categoryId === 'peliculas')).length === 0 && <p className="hint">{t('No genres yet.')}</p>}
                {getTopGenres(items.filter((i) => i.categoryId === 'peliculas')).map((g, idx) => (
                  <div key={g.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{g.name}</span>
                    <span className="top-rated-score">{g.count} {g.count === 1 ? 'movie' : 'movies'}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {isMangaLike(statsCategory) && (
          <>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Chapters read per month')}</h3>
              <div className="bar-chart month-chart">
                {getMangaChaptersPerMonth(items.filter((i) => i.categoryId === statsCategory)).map((m) => (
                  <div key={m.label} className="bar-row">
                    <span className="bar-label">{m.label}</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.min(100, m.value * 4)}%`, background: 'var(--accent)' }} />
                    </div>
                    <span className="bar-value">{m.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top authors')}</h3>
              <div className="top-rated-list">
                {getTopMangaAuthors(items.filter((i) => i.categoryId === statsCategory)).length === 0 && <p className="hint">{t('No authors yet.')}</p>}
                {getTopMangaAuthors(items.filter((i) => i.categoryId === statsCategory)).map((a, idx) => (
                  <div key={a.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{a.name}</span>
                    <span className="top-rated-score">{a.count} {a.count === 1 ? 'item' : 'items'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top artists')}</h3>
              <div className="top-rated-list">
                {getTopMangaArtists(items.filter((i) => i.categoryId === statsCategory)).length === 0 && <p className="hint">{t('No artists yet.')}</p>}
                {getTopMangaArtists(items.filter((i) => i.categoryId === statsCategory)).map((a, idx) => (
                  <div key={a.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{a.name}</span>
                    <span className="top-rated-score">{a.count} {a.count === 1 ? 'item' : 'items'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="insights-col">
              <h3 className="insights-subheading">{t('Top magazines')}</h3>
              <div className="top-rated-list">
                {getTopMagazines(items.filter((i) => i.categoryId === statsCategory)).length === 0 && <p className="hint">{t('No magazines yet.')}</p>}
                {getTopMagazines(items.filter((i) => i.categoryId === statsCategory)).map((mg, idx) => (
                  <div key={mg.name} className="top-rated-row">
                    <span className="top-rated-rank">#{idx + 1}</span>
                    <span className="top-rated-title">{mg.name}</span>
                    <span className="top-rated-score">{mg.count} {mg.count === 1 ? 'item' : 'items'}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        {statsCategory === 'libros' && (() => {
          const books = items.filter((i) => i.categoryId === 'libros')
          const pagesPerMonth: { label: string; value: number }[] = (() => {
            const map: Record<string, number> = {}
            for (const b of books) {
              if (!b.finishedAt) continue
              const m = /^\d{4}-(\d{2})/.exec(b.finishedAt); if (!m) continue
              map[m[1]] = (map[m[1]] ?? 0) + parseInt(b.totalPages || '0', 10)
            }
            return Array.from({ length: 12 }, (_, i) => {
              const k = (i + 1).toString().padStart(2, '0')
              return { label: new Date(2000, i, 1).toLocaleString('en', { month: 'short' }), value: map[k] ?? 0 }
            })
          })()
          const tally = (getter: (b: typeof books[number]) => string[] | undefined) => {
            const m: Record<string, number> = {}
            for (const b of books) for (const v of getter(b) ?? []) m[v] = (m[v] ?? 0) + 1
            return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8)
          }
          const topAuthors = tally((b) => b.authors)
          const publishers: Record<string, number> = {}
          for (const b of books) if (b.publisher) publishers[b.publisher] = (publishers[b.publisher] ?? 0) + 1
          const topPublishers = Object.entries(publishers).sort((a, b) => b[1] - a[1]).slice(0, 8)
          const maxPages = Math.max(1, ...pagesPerMonth.map((m) => m.value))
          return (
            <>
              <div className="insights-col">
                <h3 className="insights-subheading">{t('Pages read per month')}</h3>
                <div className="bar-chart month-chart">
                  {pagesPerMonth.map((m) => (
                    <div key={m.label} className="bar-row">
                      <span className="bar-label">{m.label}</span>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${(m.value / maxPages) * 100}%`, background: 'var(--accent)' }} />
                      </div>
                      <span className="bar-value">{m.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="insights-col">
                <h3 className="insights-subheading">{t('Top authors')}</h3>
                <div className="top-rated-list">
                  {topAuthors.length === 0 && <p className="hint">{t('No authors yet.')}</p>}
                  {topAuthors.map(([name, count], idx) => (
                    <div key={name} className="top-rated-row">
                      <span className="top-rated-rank">#{idx + 1}</span>
                      <span className="top-rated-title">{name}</span>
                      <span className="top-rated-score">{count} {count === 1 ? 'book' : 'books'}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="insights-col">
                <h3 className="insights-subheading">{t('Top publishers')}</h3>
                <div className="top-rated-list">
                  {topPublishers.length === 0 && <p className="hint">{t('No publishers yet.')}</p>}
                  {topPublishers.map(([name, count], idx) => (
                    <div key={name} className="top-rated-row">
                      <span className="top-rated-rank">#{idx + 1}</span>
                      <span className="top-rated-title">{name}</span>
                      <span className="top-rated-score">{count} {count === 1 ? 'book' : 'books'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )
        })()}
      </div>

      <GenreHeatmap items={items} enabledCategories={settings.enabledCategories} />
      <BacklogChart items={items} enabledCategories={settings.enabledCategories} />
      </div>
    </>
  )
}
