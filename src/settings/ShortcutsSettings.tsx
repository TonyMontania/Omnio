import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import ShortcutsEditor from '../components/ShortcutsEditor'
import { t } from '../i18n'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

export default function ShortcutsSettings({ settings, setSettings }: Props) {
  return (
    <>
      <div className="settings-section-title">{t('Keyboard shortcuts')}</div>
      <ShortcutsEditor
        overrides={settings.shortcutOverrides ?? {}}
        onChange={(next) => setSettings((s) => ({ ...s, shortcutOverrides: next }))}
      />
    </>
  )
}
