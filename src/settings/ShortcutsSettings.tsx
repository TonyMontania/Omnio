import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import ShortcutsEditor from '../components/ShortcutsEditor'
import { t } from '../i18n'
import { SettingsGroup } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

export default function ShortcutsSettings({ settings, setSettings }: Props) {
  return (
    <SettingsGroup title={t('Keyboard shortcuts')}>
      <div className="settings-group-body">
        <ShortcutsEditor
          overrides={settings.shortcutOverrides ?? {}}
          onChange={(next) => setSettings((s) => ({ ...s, shortcutOverrides: next }))}
        />
      </div>
    </SettingsGroup>
  )
}
