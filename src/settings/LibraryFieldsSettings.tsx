import { useState, type Dispatch, type SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { LIBRARY_FIELDS } from '../app/libraryFields'
import { CATEGORIES } from '../categories'
import { GACHA_FIELDS, loadHidden, saveHidden, type GachaField } from '../gacha/fields'
import { editorTabLabel, type EditorTab } from '../editor/tabLabels'
import { t } from '../i18n'
import type { CategoryId } from '../types/items'
import { SettingsGroup, SettingsRow } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

const TAB_ORDER: EditorTab[] = ['overview', 'identity', 'progress', 'media', 'history', 'related', 'notes']

export default function LibraryFieldsSettings({ settings, setSettings }: Props) {
  const libraries = CATEGORIES.filter((c) => !settings.enabledCategories || settings.enabledCategories.includes(c.id))
  const gachaOn = settings.gachaEnabled !== false
  const [lib, setLib] = useState<CategoryId | 'gacha'>((libraries[0]?.id ?? (gachaOn ? 'gacha' : 'videojuegos')) as CategoryId)
  const [gachaHidden, setGachaHidden] = useState<Set<GachaField>>(() => loadHidden())
  const fields = lib === 'gacha' ? [] : LIBRARY_FIELDS[lib] ?? []
  const hidden = new Set(lib === 'gacha' ? [] : settings.hiddenFields?.[lib] ?? [])
  const seen = new Set<string>()
  const unique = fields.filter((f) => (seen.has(f.label) ? false : (seen.add(f.label), true)))

  const setHidden = (next: Set<string>) =>
    setSettings((s) => ({ ...s, hiddenFields: { ...s.hiddenFields, [lib]: Array.from(next) } }))
  const setGacha = (next: Set<GachaField>) => { saveHidden(next); setGachaHidden(next) }
  const toggleGacha = (id: GachaField) => {
    const next = new Set(gachaHidden)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setGacha(next)
  }
  const toggle = (label: string) => {
    const next = new Set(hidden)
    if (next.has(label)) next.delete(label)
    else next.add(label)
    setHidden(next)
  }

  return (
    <SettingsGroup
      title={t('Library fields')}
      description={t('Turn off the fields you don\'t use. They disappear from the editor and the item page, and a tab whose fields are all off is removed. Your data stays saved.')}
    >
      <SettingsRow
        label={t('Library')}
        hint={t('Pick a library, then switch off what it doesn\'t need. Highlighted fields are shown.')}
        control={<>
          <select value={lib} onChange={(e) => setLib(e.target.value as CategoryId | 'gacha')} aria-label={t('Library')}>
            {libraries.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            {gachaOn && <option value="gacha">{t('Gacha')}</option>}
          </select>
          {lib !== 'gacha' && hidden.size > 0 && <button type="button" className="secondary-btn" onClick={() => setHidden(new Set())}>{t('Show all ({n} hidden)', { n: hidden.size })}</button>}
          {lib === 'gacha' && gachaHidden.size > 0 && <button type="button" className="secondary-btn" onClick={() => setGacha(new Set())}>{t('Show all ({n} hidden)', { n: gachaHidden.size })}</button>}
        </>}
      />
      {lib === 'gacha' && ([['card', t('Show on the cards')], ['hero', t('Show at the top')]] as const).map(([where, label]) => (
        <SettingsRow key={where} label={label}>
          <div className="pills">
            {GACHA_FIELDS.filter((f) => f[where]).map((f) => (
              <button key={f.id} type="button" className={gachaHidden.has(f.id) ? 'pill' : 'pill active'} aria-pressed={!gachaHidden.has(f.id)} onClick={() => toggleGacha(f.id)}>
                {t(f.label)}
              </button>
            ))}
          </div>
        </SettingsRow>
      ))}
      {lib !== 'gacha' && TAB_ORDER.map((tab) => {
        const inTab = unique.filter((f) => f.tab === tab)
        if (inTab.length === 0) return null
        const allOff = inTab.every((f) => hidden.has(f.label))
        return (
          <SettingsRow
            key={tab}
            label={<>{t(editorTabLabel(lib, tab))}{allOff && tab !== 'overview' && <span className="library-fields-gone">{t('Tab hidden')}</span>}</>}
          >
            <div className="pills">
              {inTab.map((f) => (
                <button key={f.label} type="button" className={hidden.has(f.label) ? 'pill' : 'pill active'} aria-pressed={!hidden.has(f.label)} onClick={() => toggle(f.label)}>
                  {t(f.label)}
                </button>
              ))}
            </div>
          </SettingsRow>
        )
      })}
    </SettingsGroup>
  )
}
