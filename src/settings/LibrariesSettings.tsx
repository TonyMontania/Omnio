import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { CATEGORIES } from '../categories'
import { t } from '../i18n'
import { CategoryIcon, GachaIcon } from '../icons'
import { type PluginDef } from '../plugins/registry'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  unlockedPluginDefs: PluginDef[]
}

export default function LibrariesSettings({ settings, setSettings, unlockedPluginDefs }: Props) {
  return (
    <>
      <div className="field-group">
        <label>{t('Enabled libraries')}</label>
        <p className="hint">{t('Uncheck a library to hide it from Home and insights. Your data is preserved even if you disable one.')}</p>
        <div className="library-toggle-list">
          {CATEGORIES.map((cat) => {
            const enabled = !settings.enabledCategories || settings.enabledCategories.includes(cat.id)
            return (
              <label key={cat.id} className="library-toggle-row">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => setSettings((s) => {
                    const current = s.enabledCategories ?? CATEGORIES.map((c) => c.id)
                    const next = enabled ? current.filter((id) => id !== cat.id) : [...current, cat.id]
                    return { ...s, enabledCategories: next }
                  })}
                />
                <span className="library-toggle-icon"><CategoryIcon id={cat.id} /></span>
                <span>{cat.label}</span>
              </label>
            )
          })}
        </div>
      </div>
      <div className="field-group">
        <label>{t('Extras')}</label>
        <p className="hint">{t('Optional sections that live outside the standard libraries. Disabling one only hides its sidebar entry — the data stays intact.')}</p>
        <div className="library-toggle-list">
          <label className="library-toggle-row">
            <input
              type="checkbox"
              checked={settings.arcadeEnabled !== false}
              onChange={() => setSettings((s) => ({ ...s, arcadeEnabled: s.arcadeEnabled === false ? true : false }))}
            />
            <span className="library-toggle-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="6" width="18" height="12" rx="2" />
                <path d="M8 10v4M6 12h4" />
                <circle cx="15" cy="11" r="1" fill="currentColor" />
                <circle cx="17.5" cy="13.5" r="1" fill="currentColor" />
              </svg>
            </span>
            <span>{t('Arcade')}</span>
          </label>
          <label className="library-toggle-row">
            <input
              type="checkbox"
              checked={settings.gachaEnabled !== false}
              onChange={() => setSettings((s) => ({ ...s, gachaEnabled: s.gachaEnabled === false ? true : false }))}
            />
            <span className="library-toggle-icon"><GachaIcon /></span>
            <span>{t('Gacha')}</span>
          </label>
        </div>
      </div>
      {unlockedPluginDefs.length > 0 && (
        <div className="field-group">
          <label>{t('Plugins')}</label>
          <p className="hint">{t('Optional libraries you\'ve unlocked. Uncheck to hide from the sidebar — your data stays intact and the toggle stays here so you can bring it back anytime.')}</p>
          <div className="library-toggle-list">
            {unlockedPluginDefs.map((plug) => {
              const Icon = plug.icon
              const hidden = settings.hiddenPlugins?.includes(plug.slug) ?? false
              return (
                <label key={plug.slug} className="library-toggle-row">
                  <input
                    type="checkbox"
                    checked={!hidden}
                    onChange={() => setSettings((s) => {
                      const set = new Set(s.hiddenPlugins ?? [])
                      if (hidden) set.delete(plug.slug)
                      else set.add(plug.slug)
                      return { ...s, hiddenPlugins: Array.from(set) }
                    })}
                    title={hidden ? t('Show {label} in the sidebar again', { label: plug.label }) : t('Hide {label} from the sidebar', { label: plug.label })}
                  />
                  <span className="library-toggle-icon"><Icon /></span>
                  <span>{plug.label}</span>
                </label>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}
