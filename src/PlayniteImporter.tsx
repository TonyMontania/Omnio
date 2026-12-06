// Playnite importer: takes the CSV its "Library Exporter Advanced"
// add-on writes. Playnite's own database isn't meant to be read by
// other apps, so the export is the supported way out.

import type { AnyItem, Item } from './types'
import { t } from './i18n'
import LauncherImporter from './LauncherImporter'
import { parsePlayniteCsv } from './utils/playniteImport'

interface Props {
  existingItems: AnyItem[]
  onImport: (items: Item[]) => void
  onClose: () => void
}

export default function PlayniteImporter(props: Props) {
  return (
    <LauncherImporter
      {...props}
      title={t('Import from Playnite')}
      intro={<>
        {t('In Playnite, install the')}{' '}<strong>Library Exporter Advanced</strong>{' '}
        {t('add-on (Add-ons → Browse), export your library to CSV and pick the file here. Play time, completion status, your score, sources, platforms, genres and tags come along.')}
      </>}
      file={{ accept: '.csv', parse: parsePlayniteCsv }}
    />
  )
}
