import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { CATEGORIES } from '../categories'
import { compareText, t } from '../i18n'
import { ArcadeIcon, CategoryIcon, GachaIcon } from '../icons'
import { SettingsGroup } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

function Toggle({ checked, onChange, icon, label, hint }: { checked: boolean; onChange: () => void; icon: ReactNode; label: string; hint?: string }) {
  return (
    <label className="library-toggle-row" title={hint}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="library-toggle-icon">{icon}</span>
      <span className="library-toggle-text">{label}{hint && <small>{hint}</small>}</span>
    </label>
  )
}

export default function LibrariesSettings({ settings, setSettings }: Props) {
  return (
    <SettingsGroup title={t('Enabled libraries')} description={t('Uncheck a library to hide it from Home and insights. Your data is preserved even if you disable one.')}>
      <div className="library-toggle-list settings-group-body">
        {[
          ...CATEGORIES.map((cat) => {
            const enabled = !settings.enabledCategories || settings.enabledCategories.includes(cat.id)
            return {
              key: cat.id, label: cat.label, hint: cat.id === 'light_novels' ? t('Web novels too') : undefined, checked: enabled, icon: <CategoryIcon id={cat.id} />,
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
          <Toggle key={row.key} checked={row.checked} icon={row.icon} label={row.label} hint={'hint' in row ? row.hint : undefined} onChange={row.onChange} />
        ))}
      </div>
    </SettingsGroup>
  )
}
