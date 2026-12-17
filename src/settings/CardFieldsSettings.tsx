import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { t } from '../i18n'
import { ANIME_FIELD_OPTIONS, BOOK_FIELD_OPTIONS, COLLECTION_FIELD_OPTIONS, GAME_FIELD_OPTIONS, MANGA_FIELD_OPTIONS, MOVIE_FIELD_OPTIONS, MUSIC_FIELD_OPTIONS, SERIES_FIELD_OPTIONS, VN_FIELD_OPTIONS } from '../types'
import { SettingsGroup, SettingsRow } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

type FieldKey = 'gameFields' | 'musicFields' | 'mangaFields' | 'movieFields' | 'animeFields' | 'seriesFields' | 'bookFields' | 'vnFields' | 'collectionFields'
interface Option { value: string; label: string }

const LIBRARIES: { title: string; key: FieldKey; options: readonly Option[] }[] = [
  { title: 'Games', key: 'gameFields', options: GAME_FIELD_OPTIONS },
  { title: 'Music', key: 'musicFields', options: MUSIC_FIELD_OPTIONS },
  { title: 'Manga, Manhwa, Manhua, Western Comics & Light Novels', key: 'mangaFields', options: MANGA_FIELD_OPTIONS },
  { title: 'Movies', key: 'movieFields', options: MOVIE_FIELD_OPTIONS },
  { title: 'Anime', key: 'animeFields', options: ANIME_FIELD_OPTIONS },
  { title: 'Series', key: 'seriesFields', options: SERIES_FIELD_OPTIONS },
  { title: 'Books', key: 'bookFields', options: BOOK_FIELD_OPTIONS },
  { title: 'Visual Novels', key: 'vnFields', options: VN_FIELD_OPTIONS },
  { title: 'Board Games, Figures & Trading Cards', key: 'collectionFields', options: COLLECTION_FIELD_OPTIONS },
]

function Pills({ options, isOn, toggle }: { options: readonly Option[]; isOn: (v: string) => boolean; toggle: (v: string) => void }) {
  return (
    <div className="pills">
      {options.map((f) => (
        <button key={f.value} type="button" className={isOn(f.value) ? 'pill active' : 'pill'} aria-pressed={isOn(f.value)} onClick={() => toggle(f.value)}>{f.label}</button>
      ))}
    </div>
  )
}

export default function CardFieldsSettings({ settings, setSettings }: Props) {
  return (
    <SettingsGroup
      title={t('Card fields')}
      description={t('The details each library card shows under its title. Highlighted fields are shown.')}
    >
      {LIBRARIES.map(({ title, key, options }) => {
        const current = settings[key] as unknown as Record<string, boolean>
        return (
          <SettingsRow key={key} label={t(title)}>
            <Pills
              options={options}
              isOn={(v) => !!current[v]}
              toggle={(v) => setSettings((s) => {
                const fields = s[key] as unknown as Record<string, boolean>
                return { ...s, [key]: { ...fields, [v]: !fields[v] } }
              })}
            />
          </SettingsRow>
        )
      })}
    </SettingsGroup>
  )
}
