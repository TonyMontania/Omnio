import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { t } from '../i18n'
import { type PluginDef } from '../plugins/registry'
import { ANIME_FIELD_OPTIONS, BOOK_FIELD_OPTIONS, GAME_FIELD_OPTIONS, MANGA_FIELD_OPTIONS, MOVIE_FIELD_OPTIONS, MUSIC_FIELD_OPTIONS, SERIES_FIELD_OPTIONS, VN_FIELD_OPTIONS } from '../types'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  visiblePlugins: PluginDef[]
}

export default function CardFieldsSettings({ settings, setSettings, visiblePlugins }: Props) {
  return (
    <div className="settings-grid-card">
      <div className="settings-grid-2">
        <div className="settings-grid-item">
          <div className="settings-grid-item-title">{t('Games')}</div>
          <div className="pills">
            {GAME_FIELD_OPTIONS.map((f) => (
              <button key={f.value} type="button" className={settings.gameFields[f.value] ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, gameFields: { ...s.gameFields, [f.value]: !s.gameFields[f.value] } }))}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="settings-grid-item">
          <div className="settings-grid-item-title">{t('Music')}</div>
          <div className="pills">
            {MUSIC_FIELD_OPTIONS.map((f) => (
              <button key={f.value} type="button" className={settings.musicFields[f.value] ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, musicFields: { ...s.musicFields, [f.value]: !s.musicFields[f.value] } }))}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="settings-grid-item">
          <div className="settings-grid-item-title">{t('Manga, Manhwa, Manhua & Western Comics')}</div>
          <div className="pills">
            {MANGA_FIELD_OPTIONS.map((f) => (
              <button key={f.value} type="button" className={settings.mangaFields[f.value] ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, mangaFields: { ...s.mangaFields, [f.value]: !s.mangaFields[f.value] } }))}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="settings-grid-item">
          <div className="settings-grid-item-title">{t('Movies')}</div>
          <div className="pills">
            {MOVIE_FIELD_OPTIONS.map((f) => (
              <button key={f.value} type="button" className={settings.movieFields[f.value] ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, movieFields: { ...s.movieFields, [f.value]: !s.movieFields[f.value] } }))}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="settings-grid-item">
          <div className="settings-grid-item-title">{t('Anime')}</div>
          <div className="pills">
            {ANIME_FIELD_OPTIONS.map((f) => (
              <button key={f.value} type="button" className={settings.animeFields[f.value] ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, animeFields: { ...s.animeFields, [f.value]: !s.animeFields[f.value] } }))}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="settings-grid-item">
          <div className="settings-grid-item-title">{t('Series')}</div>
          <div className="pills">
            {SERIES_FIELD_OPTIONS.map((f) => (
              <button key={f.value} type="button" className={settings.seriesFields[f.value] ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, seriesFields: { ...s.seriesFields, [f.value]: !s.seriesFields[f.value] } }))}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="settings-grid-item">
          <div className="settings-grid-item-title">{t('Books')}</div>
          <div className="pills">
            {BOOK_FIELD_OPTIONS.map((f) => (
              <button key={f.value} type="button" className={settings.bookFields[f.value] ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, bookFields: { ...s.bookFields, [f.value]: !s.bookFields[f.value] } }))}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="settings-grid-item">
          <div className="settings-grid-item-title">{t('Visual Novels')}</div>
          <div className="pills">
            {VN_FIELD_OPTIONS.map((f) => (
              <button key={f.value} type="button" className={settings.vnFields[f.value] ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, vnFields: { ...s.vnFields, [f.value]: !s.vnFields[f.value] } }))}>{f.label}</button>
            ))}
          </div>
        </div>
        {visiblePlugins.filter((p) => p.cardFields && p.cardFields.length > 0).map((plug) => {
          const overrides = settings.pluginCardFields?.[plug.slug] ?? {}
          return (
            <div key={plug.slug} className="settings-grid-item">
              <div className="settings-grid-item-title">{plug.label}</div>
              <div className="pills">
                {plug.cardFields!.map((f) => {
                  const on = overrides[f.value] ?? f.default ?? true
                  return (
                    <button
                      key={f.value}
                      type="button"
                      className={on ? 'pill active' : 'pill'}
                      onClick={() => setSettings((s) => ({
                        ...s,
                        pluginCardFields: {
                          ...(s.pluginCardFields ?? {}),
                          [plug.slug]: { ...(s.pluginCardFields?.[plug.slug] ?? {}), [f.value]: !on },
                        },
                      }))}
                    >{f.label}</button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
