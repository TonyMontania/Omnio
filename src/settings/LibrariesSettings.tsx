import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { CATEGORIES } from '../categories'
import { compareText, t } from '../i18n'
import { ArcadeIcon, CategoryIcon, GachaIcon } from '../icons'
import { type PluginDef } from '../plugins/registry'
import { SettingsGroup } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  unlockedPluginDefs: PluginDef[]
}

function Toggle({ checked, onChange, icon, label, title }: { checked: boolean; onChange: () => void; icon: ReactNode; label: string; title?: string }) {
  return (
    <label className="library-toggle-row">
      <input type="checkbox" checked={checked} onChange={onChange} title={title} />
      <span className="library-toggle-icon">{icon}</span>
      <span>{label}</span>
    </label>
  )
}

export default function LibrariesSettings({ settings, setSettings, unlockedPluginDefs }: Props) {
  return (
    <>
      <SettingsGroup title={t('Enabled libraries')} description={t('Uncheck a library to hide it from Home and insights. Your data is preserved even if you disable one.')}>
        <div className="library-toggle-list settings-group-body">
          {[
            ...CATEGORIES.map((cat) => {
              const enabled = !settings.enabledCategories || settings.enabledCategories.includes(cat.id)
              return {
                key: cat.id, label: cat.label, checked: enabled, icon: <CategoryIcon id={cat.id} />,
                onChange: () => setSettings((s) => {
                  const current = s.enabledCategories ?? CATEGORIES.map((c) => c.id)
                  const next = enabled ? current.filter((id) => id !== cat.id) : [...current, cat.id]
                  return { ...s, enabledCategories: next }
                }),
              }
            }),
            { key: 'arcade', label: t('Arcade'), checked: settings.arcadeEnabled !== false, icon: <ArcadeIcon />, onChange: () => setSettings((s) => ({ ...s, arcadeEnabled: s.arcadeEnabled === false })) },
            { key: 'gacha', label: t('Gacha'), checked: settings.gachaEnabled !== false, icon: <GachaIcon />, onChange: () => setSettings((s) => ({ ...s, gachaEnabled: s.gachaEnabled === false })) },
          ].sort((x, y) => compareText(x.label, y.label)).map((row) => (
            <Toggle key={row.key} checked={row.checked} icon={row.icon} label={row.label} onChange={row.onChange} />
          ))}
        </div>
      </SettingsGroup>

      {unlockedPluginDefs.length > 0 && (
        <SettingsGroup title={t('Plugins')} description={t('Optional libraries you\'ve unlocked. Uncheck to hide from the sidebar — your data stays intact and the toggle stays here so you can bring it back anytime.')}>
          <div className="library-toggle-list settings-group-body">
            {unlockedPluginDefs.map((plug) => {
              const Icon = plug.icon
              const hidden = settings.hiddenPlugins?.includes(plug.slug) ?? false
              return (
                <Toggle
                  key={plug.slug}
                  checked={!hidden}
                  icon={<Icon />}
                  label={plug.label}
                  title={hidden ? t('Show {label} in the sidebar again', { label: plug.label }) : t('Hide {label} from the sidebar', { label: plug.label })}
                  onChange={() => setSettings((s) => {
                    const set = new Set(s.hiddenPlugins ?? [])
                    if (hidden) set.delete(plug.slug)
                    else set.add(plug.slug)
                    return { ...s, hiddenPlugins: Array.from(set) }
                  })}
                />
              )
            })}
          </div>
        </SettingsGroup>
      )}
    </>
  )
}
