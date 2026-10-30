import type { Dispatch, SetStateAction } from 'react'
import { type Layout } from '../app/library'
import { ACCENT_OPTIONS, type Settings, THEME_OPTIONS } from '../app/settings'
import { LANGUAGES, type Language, t } from '../i18n'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  setLayout: Dispatch<SetStateAction<Layout>>
  switchLanguage: (language: Language) => void
}

export default function AppearanceSettings({ settings, setSettings, setLayout, switchLanguage }: Props) {
  return (
    <>
      <div className="field-group">
        <label>{t('Language')}</label>
        <div className="yesno">
          {LANGUAGES.map((l) => (
            <button key={l.value} type="button" className={(settings.language ?? 'en') === l.value ? 'pill active' : 'pill'} onClick={() => switchLanguage(l.value)}>{l.label}</button>
          ))}
        </div>
      </div>
      <div className="field-group">
        <label>{t('Theme')}</label>
        {[t('Original'), t('Cool'), t('Vibrant'), t('Warm')].map((family) => {
          const themes = THEME_OPTIONS.filter((th) => th.family === family)
          if (themes.length === 0) return null
          return (
            <div key={family} className="theme-family">
              <span className="theme-family-label">{family}</span>
              <div className="theme-grid">
                {themes.map((th) => (
                  <button key={th.value} type="button" className={settings.theme === th.value ? 'theme-swatch active' : 'theme-swatch'} onClick={() => setSettings((s) => ({ ...s, theme: th.value }))}>
                    <div className="theme-swatch-preview">
                      {th.swatch.map((c, idx) => <span key={idx} style={{ background: c }} />)}
                    </div>
                    <span className="theme-swatch-label">{th.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <div className="field-group">
        <label>{t('Accent color')}</label>
        <div className="accent-grid">
          {ACCENT_OPTIONS.map((a) => (
            <button key={a.value} type="button" title={a.label} className={settings.accent === a.value ? 'accent-swatch active' : 'accent-swatch'} onClick={() => setSettings((s) => ({ ...s, accent: a.value }))}>
              {a.value === 'default'
                ? <span className="accent-dot default-accent">{t('A')}</span>
                : <span className="accent-dot" style={{ background: a.swatch }} />}
              <span className="accent-label">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="field-group">
        <label>{t('Density')}</label>
        <div className="yesno">
          <button type="button" className={settings.density === 'comfortable' ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, density: 'comfortable' }))}>{t('Comfortable')}</button>
          <button type="button" className={settings.density === 'compact' ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, density: 'compact' }))}>{t('Compact')}</button>
        </div>
      </div>
      <div className="field-group">
        <label>{t('Card zoom')}</label>
        <div className="yesno">
          {(['sm','md','lg','xl'] as const).map((z) => (
            <button key={z} type="button" className={(settings.cardZoom ?? 'md') === z ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, cardZoom: z }))}>{z === 'sm' ? t('Small') : z === 'md' ? t('Medium') : z === 'lg' ? t('Large') : t('Extra large')}</button>
          ))}
        </div>
        <p className="hint">{t('Controls how big the covers show in Grid layout. Smaller fits more per row; larger makes each cover more prominent.')}</p>
      </div>
      <div className="field-group">
        <label>{t('Default view')}</label>
        <select
          value={settings.defaultLayout}
          onChange={(e) => { const v = e.target.value as Layout; setSettings((s) => ({ ...s, defaultLayout: v })); setLayout(v) }}
        >
          <option value="grid">{t('Grid')}</option>
          <option value="list">{t('List')}</option>
          <option value="compact">{t('Compact')}</option>
        </select>
      </div>
      <div className="field-group">
        <label>{t('Animations')}</label>
        <div className="yesno">
          <button type="button" className={settings.motion === 'auto' ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, motion: 'auto' }))}>{t('On')}</button>
          <button type="button" className={settings.motion === 'reduced' ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, motion: 'reduced' }))}>{t('Reduced')}</button>
        </div>
      </div>
    </>
  )
}
