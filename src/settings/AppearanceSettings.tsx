import type { Dispatch, SetStateAction } from 'react'
import CardSizeSlider, { type CardSizeControl } from '../components/CardSizeSlider'
import { type Layout } from '../app/library'
import { ACCENT_OPTIONS, type Settings, THEME_OPTIONS } from '../app/settings'
import { LANGUAGES, type Language, locale, t } from '../i18n'
import type { DateOrder, WeekStart } from '../utils/datePrefs'
import { hasDesktopShell } from '../app/desktop'
import { accentTooDark, DEFAULT_CUSTOM_ACCENT } from '../app/accent'
import CustomCssSettings from './CustomCssSettings'
import { SettingsGroup, SettingsRow, YesNo } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  setLayout: Dispatch<SetStateAction<Layout>>
  cardSize: CardSizeControl
  switchLanguage: (language: Language) => void
}

const SAMPLE = new Date(2026, 0, 31)
const UI_SCALES = [0.9, 1, 1.1, 1.25, 1.4]

/** A row of pills where exactly one is on. */
function Choice<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="yesno" role="group">
      {options.map((o) => (
        <button key={o.value} type="button" className={value === o.value ? 'pill active' : 'pill'} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

export default function AppearanceSettings({ settings, setSettings, setLayout, switchLanguage, cardSize }: Props) {
  return (
    <>
      <SettingsGroup title={t('Language')}>
        <SettingsRow
          label={t('Interface language')}
          hint={t('Menus, buttons and messages. Your titles and notes stay as you wrote them.')}
          control={<Choice value={settings.language ?? 'en'} options={LANGUAGES} onChange={switchLanguage} />}
        />
      </SettingsGroup>

      <SettingsGroup title={t('Colors')}>
        <SettingsRow label={t('Theme')}>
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
        </SettingsRow>
        <SettingsRow label={t('Accent color')} hint={t('Buttons, links and highlights. The theme\'s own accent is the first one.')}>
          <div className="accent-grid">
            {ACCENT_OPTIONS.map((a) => (
              <button key={a.value} type="button" title={a.label} className={settings.accent === a.value ? 'accent-swatch active' : 'accent-swatch'} onClick={() => setSettings((s) => ({ ...s, accent: a.value }))}>
                {a.value === 'default'
                  ? <span className="accent-dot default-accent">{t('A')}</span>
                  : <span className="accent-dot" style={{ background: a.swatch }} />}
                <span className="accent-label">{a.label}</span>
              </button>
            ))}
            <label className={settings.accent === 'custom' ? 'accent-swatch accent-custom active' : 'accent-swatch accent-custom'}>
              <input
                type="color"
                aria-label={t('Pick any color')}
                value={settings.accentColor ?? DEFAULT_CUSTOM_ACCENT}
                onChange={(e) => { const accentColor = e.target.value; setSettings((s) => ({ ...s, accent: 'custom', accentColor })) }}
                onClick={() => { if (settings.accent !== 'custom') setSettings((s) => ({ ...s, accent: 'custom', accentColor: s.accentColor ?? DEFAULT_CUSTOM_ACCENT })) }}
              />
              <span className="accent-label">{t('Your own')}</span>
            </label>
          </div>
          {settings.accent === 'custom' && accentTooDark(settings.accentColor) && (
            <p className="settings-row-note">{t('That color is quite dark: text on buttons may be hard to read. A lighter shade works better.')}</p>
          )}
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t('Dates')}>
        <SettingsRow
          label={t('Week starts on')}
          hint={t('The first column of the release calendar and of the weekly airing grids.')}
          control={
            <select aria-label={t('Week starts on')} value={settings.weekStart ?? 'auto'} onChange={(e) => setSettings((s) => ({ ...s, weekStart: e.target.value as WeekStart }))}>
              <option value="auto">{t('Language default')}</option>
              <option value="monday">{t('Monday')}</option>
              <option value="sunday">{t('Sunday')}</option>
              <option value="saturday">{t('Saturday')}</option>
            </select>
          }
        />
        <SettingsRow
          label={t('Date format')}
          hint={t('How short dates are written, such as when a title was added or a pull happened. Dates with the month spelled out stay in your language.')}
          control={
            <select aria-label={t('Date format')} value={settings.dateFormat ?? 'auto'} onChange={(e) => setSettings((s) => ({ ...s, dateFormat: e.target.value as DateOrder }))}>
              <option value="auto">{t('Language default ({example})', { example: SAMPLE.toLocaleDateString(locale()) })}</option>
              <option value="dmy">31/01/2026</option>
              <option value="mdy">01/31/2026</option>
              <option value="ymd">2026-01-31</option>
            </select>
          }
        />
      </SettingsGroup>

      <SettingsGroup title={t('Layout')}>
        {hasDesktopShell() && (
          <SettingsRow
            label={t('Text and interface size')}
            hint={t('Makes text, icons and spacing bigger or smaller together, so everything keeps its proportions.')}
            control={<Choice value={String(settings.uiScale ?? 1)} options={UI_SCALES.map((v) => ({ value: String(v), label: `${Math.round(v * 100)}%` }))} onChange={(v) => setSettings((s) => ({ ...s, uiScale: Number(v) }))} />}
          />
        )}
        <SettingsRow
          label={t('Default view')}
          hint={t('How a library opens. You can still switch it from the toolbar.')}
          control={
            <select
              aria-label={t('Default view')}
              value={settings.defaultLayout}
              onChange={(e) => { const v = e.target.value as Layout; setSettings((s) => ({ ...s, defaultLayout: v })); setLayout(v) }}
            >
              <option value="grid">{t('Grid')}</option>
              <option value="list">{t('List')}</option>
              <option value="compact">{t('Compact')}</option>
            </select>
          }
        />
        <SettingsRow
          label={t('Open titles beside the list')}
          hint={t('Clicking a title shows it in a pane on the right while the library stays on the left, so you can go through several in a row.')}
          control={<YesNo value={!!settings.splitView} onChange={(v) => setSettings((s) => ({ ...s, splitView: v }))} />}
        />
        <SettingsRow
          label={t('Card size')}
          hint={t('Controls how big the covers show in Grid layout. Smaller fits more per row; larger makes each cover more prominent.')}
          control={<CardSizeSlider {...cardSize} />}
        />
        <SettingsRow
          label={t('Density')}
          hint={t('Compact tightens the spacing so more fits on screen.')}
          control={<Choice value={settings.density} options={[{ value: 'comfortable', label: t('Comfortable') }, { value: 'compact', label: t('Compact') }]} onChange={(v) => setSettings((s) => ({ ...s, density: v }))} />}
        />
        <SettingsRow
          label={t('Animations')}
          hint={t('Reduced turns off transitions and moving effects. If your system is set to reduce motion, Omnio already does.')}
          control={<Choice value={settings.motion} options={[{ value: 'auto', label: t('Normal') }, { value: 'reduced', label: t('Reduced') }]} onChange={(v) => setSettings((s) => ({ ...s, motion: v }))} />}
        />
        <SettingsRow
          label={t('Contrast')}
          hint={t('More makes faint text, like hints and dates, and borders easier to see. If your system asks for more contrast, Omnio already does.')}
          control={<Choice value={settings.contrast ?? 'auto'} options={[{ value: 'auto', label: t('Normal') }, { value: 'more', label: t('More') }]} onChange={(v) => setSettings((s) => ({ ...s, contrast: v }))} />}
        />
      </SettingsGroup>

      <CustomCssSettings settings={settings} setSettings={setSettings} />
    </>
  )
}
