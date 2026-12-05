import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import LibraryCustomFieldsEditor from '../components/LibraryCustomFieldsEditor'
import { t } from '../i18n'
import { SettingsGroup } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

export default function CustomFieldsSettings({ settings, setSettings }: Props) {
  return (
    <SettingsGroup
      title={t('Custom fields per library')}
      description={t('Add fields Omnio doesn\'t ship with — every item in the picked library grows the same extra inputs at the bottom of its editor. Renaming a field keeps existing values; removing a field just hides them (values reappear if you add the field back).')}
    >
      <div className="settings-group-body">
        <LibraryCustomFieldsEditor
          fields={settings.libraryCustomFields ?? {}}
          onChange={(next) => setSettings((s) => ({ ...s, libraryCustomFields: next }))}
        />
      </div>
    </SettingsGroup>
  )
}
