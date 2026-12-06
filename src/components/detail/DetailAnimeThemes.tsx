// The "Openings & endings" tab of an anime's page: its themes from
// AnimeThemes, each one watchable in place. Looked up only when the tab
// is opened; the videos stream and nothing is saved.

import { useEffect, useState } from 'react'
import type { AnyItem } from '../../types'
import { isTauriHost } from '../../utils/ipc-shim'
import { invoke } from '../../utils/ipc'
import { cachedThemes, parseAnimeThemes, storeThemes, type AnimeTheme, type AnimeThemesResult } from '../../utils/animeThemes'
import { MusicNoteIcon, XIcon } from '../../icons'
import { t } from '../../i18n'

const openUrl = (url: string) => { void invoke('updates:open-url', url) }

function themeLabel(th: AnimeTheme): string {
  const kind = th.kind === 'OP' ? t('Opening') : t('Ending')
  return th.sequence ? `${kind} ${th.sequence}` : kind
}

export default function DetailAnimeThemes({ item }: { item: AnyItem }) {
  const key = item.anilistId ? `al:${item.anilistId}` : `t:${item.title.toLowerCase()}`
  const [state, setState] = useState<{ key: string; result?: AnimeThemesResult | null; failed?: boolean }>(() => ({ key, result: cachedThemes(key)?.result }))
  const [playing, setPlaying] = useState<string | null>(null)
  const desktop = isTauriHost()
  const current = state.key === key ? state : { key }

  useEffect(() => {
    const hit = cachedThemes(key)
    if (hit) { setState({ key, result: hit.result }); return }
    if (!desktop) return
    let live = true
    setState({ key })
    window.ipcRenderer.invoke('animethemes:lookup', item.anilistId || null, item.title)
      .then((data) => {
        const result = parseAnimeThemes(data)
        storeThemes(key, result)
        if (live) setState({ key, result })
      })
      .catch(() => { if (live) setState({ key, failed: true }) })
    return () => { live = false }
  }, [key, desktop, item.anilistId, item.title])

  const { result, failed } = current
  const pageUrl = result?.slug ? `https://animethemes.moe/anime/${result.slug}` : 'https://animethemes.moe'
  let body
  if (result === undefined && !failed && !desktop) body = <p className="hint">{t('Openings and endings can be looked up from the desktop app.')}</p>
  else if (failed) body = <p className="hint">{t('AnimeThemes couldn\'t be reached. Try again later.')}</p>
  else if (result === undefined) body = <p className="hint">{t('Looking up openings and endings…')}</p>
  else if (!result || result.themes.length === 0) body = <p className="hint">{t('AnimeThemes has no openings or endings for this title.')}</p>
  else {
    body = (
      <ul className="anime-themes">
        {result.themes.map((th) => {
          const entry = th.entries.find((e) => e.video) ?? th.entries[0]
          const open = playing === th.id
          return (
            <li key={th.id} className={open ? 'anime-theme open' : 'anime-theme'}>
              <div className="anime-theme-row">
                <span className="anime-theme-kind">{th.slug}</span>
                <span className="anime-theme-body">
                  <span className="anime-theme-song">{th.song ?? themeLabel(th)}</span>
                  <span className="anime-theme-meta">
                    {[th.artists.join(', '), entry?.episodes ? t('Episodes {list}', { list: entry.episodes }) : null].filter(Boolean).join(' · ')}
                    {entry?.spoiler && <span className="anime-theme-flag">{t('Spoiler')}</span>}
                    {entry?.nsfw && <span className="anime-theme-flag">{t('NSFW')}</span>}
                  </span>
                </span>
                {entry?.video && (
                  <button type="button" className="ghost-btn" onClick={() => setPlaying(open ? null : th.id)} aria-expanded={open} aria-label={open ? t('Close {name}', { name: themeLabel(th) }) : t('Watch {name}', { name: themeLabel(th) })}>
                    {open ? <XIcon size={14} /> : <MusicNoteIcon size={14} />}
                    <span>{open ? t('Close') : t('Watch')}</span>
                  </button>
                )}
              </div>
              {open && entry?.video && (
                <video className="anime-theme-video" src={entry.video.url} controls autoPlay preload="metadata" />
              )}
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="field-group">
      <label>{t('Openings & endings')}</label>
      {body}
      <p className="hint anime-themes-credit">
        <a href={pageUrl} onClick={(e) => { e.preventDefault(); openUrl(pageUrl) }}>{t('From AnimeThemes')}</a>
        {' · '}{t('Videos play from their site and aren\'t saved.')}
      </p>
    </div>
  )
}
