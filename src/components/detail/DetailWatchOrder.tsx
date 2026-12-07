// The franchise this anime belongs to, in release order, from AniList
// relations: seasons, movies, OVAs and specials. Entries you have open
// their page; the rest can be added in one click.

import { useEffect, useState } from 'react'
import type { AnyItem } from '../../types'
import { getAnimeFormatLabel, thumbSrc } from '../../types'
import { adultCover } from '../../utils/adultContent'
import { ANIME_FORMAT_MAP } from '../../utils/anilist'
import { mediaTitle, watchOrder, type FranchiseMedia } from '../../utils/watchOrder'
import { CheckIcon, PlusIcon } from '../../icons'
import { t } from '../../i18n'

export default function DetailWatchOrder({ item, items, onNavigate, onAdd }: {
  item: AnyItem
  items: AnyItem[]
  onNavigate: (id: string) => void
  onAdd?: (media: FranchiseMedia) => Promise<void>
}) {
  const [media, setMedia] = useState<FranchiseMedia[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [adding, setAdding] = useState<number | null>(null)
  const [extras, setExtras] = useState(true)

  useEffect(() => {
    let live = true
    setMedia(null)
    setFailed(false)
    void Promise.resolve(window.ipcRenderer.invoke('anilist:franchise', item.anilistId || null, item.title) as Promise<{ ok: boolean; data?: { media: FranchiseMedia[] } | null } | undefined>)
      .then((r) => {
        if (!live) return
        if (r?.ok) setMedia(r.data?.media ?? [])
        else setFailed(true)
      })
    return () => { live = false }
  }, [item.anilistId, item.title])

  if (failed) return <p className="hint">{t("Couldn't reach AniList. Try again later.")}</p>
  if (!media) return <p className="hint">{t('Loading…')}</p>
  if (media.length < 2) return <p className="hint">{t('AniList lists no other seasons, movies or OVAs for this one.')}</p>

  const all = watchOrder(media, items)
  const hasExtras = all.some((e) => e.extra)
  const shown = extras ? all : all.filter((e) => !e.extra)
  const watched = shown.filter((e) => e.watched).length

  return (
    <div className="watch-order">
      <div className="watch-order-head">
        <span className="hint">{t('{watched} of {total} watched', { watched, total: shown.length })}</span>
        {hasExtras && (
          <button type="button" className={extras ? 'pill active' : 'pill'} onClick={() => setExtras((v) => !v)}>
            {t('OVAs & specials')}
          </button>
        )}
      </div>
      <ol className="watch-order-list">
        {shown.map(({ media: m, mine, watched: seen, extra }) => {
          const title = mediaTitle(m)
          const format = m.format && ANIME_FORMAT_MAP[m.format] ? getAnimeFormatLabel(ANIME_FORMAT_MAP[m.format]) : m.format
          const meta = [format, m.startDate?.year, m.episodes ? t('{n} eps', { n: m.episodes }) : null].filter(Boolean).join(' · ')
          const current = mine?.id === item.id
          const cover = mine?.cover
            ? <img {...adultCover(mine)} src={thumbSrc(mine.cover, 120)} alt="" />
            : m.coverImage?.medium ? <img src={m.coverImage.medium} alt="" loading="lazy" /> : <span className="watch-order-cover-blank" />
          return (
            <li key={m.id} className={['watch-order-row', current ? 'current' : '', extra ? 'extra' : '', mine ? '' : 'missing'].filter(Boolean).join(' ')}>
              {mine && !current ? (
                <button type="button" className="watch-order-main" onClick={() => onNavigate(mine.id)}>
                  <span className="watch-order-cover">{cover}</span>
                  <span className="watch-order-text"><span className="watch-order-title">{mine.title}</span><span className="watch-order-meta">{meta}</span></span>
                </button>
              ) : (
                <div className="watch-order-main">
                  <span className="watch-order-cover">{cover}</span>
                  <span className="watch-order-text"><span className="watch-order-title">{mine?.title ?? title}</span><span className="watch-order-meta">{meta}</span></span>
                </div>
              )}
              {current ? (
                <span className="pill static">{t('This one')}</span>
              ) : seen ? (
                <span className="watch-order-seen" title={t('Watched')}><CheckIcon size={14} /></span>
              ) : mine ? (
                <span className="watch-order-state">{t('In your library')}</span>
              ) : onAdd ? (
                <button
                  type="button"
                  className="secondary-btn watch-order-add"
                  disabled={adding !== null}
                  onClick={async () => { setAdding(m.id); try { await onAdd(m) } finally { setAdding(null) } }}
                >
                  <PlusIcon size={14} /> {adding === m.id ? t('Adding…') : t('Add')}
                </button>
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
