// GOG Galaxy 2 importer: reads the launcher's local database, which
// holds every store connected to it (GOG, Steam, Epic, Xbox…).

import type { AnyItem, Item } from './types'
import { t } from './i18n'
import LauncherImporter from './LauncherImporter'
import type { LauncherGame } from './utils/launcherImport'

interface Props {
  existingItems: AnyItem[]
  onImport: (items: Item[]) => void
  onClose: () => void
}

type Envelope = { ok: true; data: { games: LauncherGame[] } } | { ok: false; error: string; path?: string }

async function readGalaxy(path: string): Promise<LauncherGame[]> {
  const r = await window.ipcRenderer.invoke('gog-galaxy:library', path || null) as Envelope
  if (r?.ok) return r.data.games
  const error = r && 'error' in r ? r.error : 'not available'
  if (error === 'not-found') throw new Error(t("GOG Galaxy's library wasn't found. If it's installed somewhere else, paste the path to galaxy-2.0.db."))
  if (error === 'empty') throw new Error(t('That GOG Galaxy library has no games yet.'))
  throw new Error(t("Couldn't read GOG Galaxy's library: {error}", { error }))
}

export default function GogGalaxyImporter(props: Props) {
  return (
    <LauncherImporter
      {...props}
      title={t('Import from GOG Galaxy')}
      intro={t('Reads the library GOG Galaxy 2 keeps on this computer, with every store you connected to it: play time, tags, your rating and Steam store links come along. Close GOG Galaxy first if it can\'t be read.')}
      pathPlaceholder={t('Default location, or the path to galaxy-2.0.db')}
      load={readGalaxy}
    />
  )
}
