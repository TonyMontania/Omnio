// The import and sync tools, one at a time. App keeps which one is open
// (Settings → Backup, import & export and the tool tiles open them).

import { lazy, Suspense, type Dispatch, type SetStateAction } from 'react'
import type { Settings } from './settings'
import { plural, t } from '../i18n'
import type { AnyItem, Item } from '../types'
import { assetBasename, downloadImageAsset } from '../utils/files'

const MalImporter       = lazy(() => import('../MalImporter'))
const AppsImporter      = lazy(() => import('../AppsImporter'))
const GenericImporter   = lazy(() => import('../GenericImporter'))
const SteamImporter     = lazy(() => import('../SteamImporter'))
const LetterboxdImporter = lazy(() => import('../LetterboxdImporter'))
const BackloggdImporter  = lazy(() => import('../BackloggdImporter'))
const GogGalaxyImporter  = lazy(() => import('../GogGalaxyImporter'))
const PlayniteImporter   = lazy(() => import('../PlayniteImporter'))
const StoryGraphImporter = lazy(() => import('../StoryGraphImporter'))
const ImdbImporter       = lazy(() => import('../ImdbImporter'))
const RymImporter        = lazy(() => import('../RymImporter'))
const LastfmApiSync      = lazy(() => import('../LastfmApiSync'))
const MusicFolderScanner = lazy(() => import('../MusicFolderScanner'))
const SerializdImporter  = lazy(() => import('../SerializdImporter'))
const SpotifyImporter    = lazy(() => import('../SpotifyImporter'))
const HighlightsImporter = lazy(() => import('../HighlightsImporter'))
const LastfmImporter    = lazy(() => import('../LastfmImporter'))
const TraktImporter     = lazy(() => import('../TraktImporter'))
const MediaServerSync   = lazy(() => import('../MediaServerSync'))
const ReadingServerImporter = lazy(() => import('../ReadingServerImporter'))
const VndbListImporter = lazy(() => import('../VndbListImporter'))
const DiscogsImporter   = lazy(() => import('../DiscogsImporter'))
const AppleMusicImporter = lazy(() => import('../AppleMusicImporter'))
const HardcoverImporter = lazy(() => import('../HardcoverImporter'))
const CalibreImporter = lazy(() => import('../CalibreImporter'))
const EreaderSyncModal = lazy(() => import('../EreaderSyncModal'))
const BoardGameImportModal = lazy(() => import('../collectibles/BoardGameImportModal'))

export type ImporterId =
  | 'mal'
  | 'appsImport'
  | 'genericImport'
  | 'steam'
  | 'letterboxd'
  | 'highlightsImport'
  | 'lastfmImport'
  | 'traktImport'
  | 'mediaServer'
  | 'readingServer'
  | 'vndbImport'
  | 'discogsImport'
  | 'backloggd'
  | 'gogGalaxy'
  | 'playnite'
  | 'storyGraph'
  | 'hardcoverImport'
  | 'calibre'
  | 'kobo'
  | 'koreader'
  | 'bggImport'
  | 'bgStatsImport'
  | 'imdb'
  | 'rym'
  | 'lastFm'
  | 'listenBrainz'
  | 'appleMusic'
  | 'musicScan'
  | 'serializd'
  | 'spotify'

type Props = {
  open: ImporterId | null
  onClose: () => void
  items: AnyItem[]
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  setToast: (message: string) => void
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

export default function ImporterModals({ open, onClose, items, setItems, setToast, settings, setSettings }: Props) {
  if (!open) return null
  return (
    <Suspense fallback={null}>
      {open === 'mal' && (
        <MalImporter
          existingItems={items}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(t('Imported {newItems} items', { newItems: newItems.length }))
          }}
          onClose={onClose}
        />
      )}

      {open === 'appsImport' && (
        <AppsImporter
          existingItems={items}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(t('Imported {newItems} items', { newItems: newItems.length }))
          }}
          onClose={onClose}
        />
      )}

      {open === 'genericImport' && (
        <GenericImporter
          existingItems={items}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(t('Imported {newItems} items', { newItems: newItems.length }))
          }}
          onClose={onClose}
        />
      )}

      {open === 'steam' && (
        <Suspense fallback={null}>
          <SteamImporter
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(t('Imported {newItems} games from Steam', { newItems: newItems.length }))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'letterboxd' && (
        <LetterboxdImporter
          existingItems={items}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(plural(newItems.length, 'Imported {n} movie from Letterboxd', 'Imported {n} movies from Letterboxd'))
          }}
          onClose={onClose}
        />
      )}

      {open === 'backloggd' && (
        <Suspense fallback={null}>
          <BackloggdImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} game from Backloggd', 'Imported {n} games from Backloggd'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'gogGalaxy' && (
        <Suspense fallback={null}>
          <GogGalaxyImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} game from GOG Galaxy', 'Imported {n} games from GOG Galaxy'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'playnite' && (
        <Suspense fallback={null}>
          <PlayniteImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} game from Playnite', 'Imported {n} games from Playnite'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {(open === 'bggImport' || open === 'bgStatsImport') && (
        <Suspense fallback={null}>
          <BoardGameImportModal
            existingItems={items}
            initial={open === 'bggImport' ? 'bgg' : 'bgstats'}
            bggToken={settings.bggToken}
            onApply={(updates, creates) => {
              setItems((all) => [...all.map((it) => (updates.has(it.id) ? { ...it, ...updates.get(it.id)! } as Item : it)), ...creates])
              setToast(plural(updates.size + creates.length, 'Imported {n} board game', 'Imported {n} board games'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {(open === 'kobo' || open === 'koreader') && (
        <Suspense fallback={null}>
          <EreaderSyncModal
            existingItems={items}
            initial={open}
            onApply={(updates, creates) => {
              setItems((all) => [...all.map((it) => (updates.has(it.id) ? { ...it, ...updates.get(it.id)! } as Item : it)), ...creates])
              setToast(plural(updates.size + creates.length, 'Synced {n} book', 'Synced {n} books'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'calibre' && (
        <Suspense fallback={null}>
          <CalibreImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} book from Calibre', 'Imported {n} books from Calibre'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'hardcoverImport' && (
        <Suspense fallback={null}>
          <HardcoverImporter
            existingItems={items}
            token={settings.hardcoverToken}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} book from Hardcover', 'Imported {n} books from Hardcover'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'storyGraph' && (
        <Suspense fallback={null}>
          <StoryGraphImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} book from StoryGraph', 'Imported {n} books from StoryGraph'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'imdb' && (
        <Suspense fallback={null}>
          <ImdbImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} entry from IMDb', 'Imported {n} entries from IMDb'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'rym' && (
        <Suspense fallback={null}>
          <RymImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} album from RateYourMusic', 'Imported {n} albums from RateYourMusic'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}


      {open === 'musicScan' && (
        <Suspense fallback={null}>
          <MusicFolderScanner
            existingItems={items}
            acoustidKey={settings.acoustidKey}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} album from folder', 'Imported {n} albums from folder'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {(open === 'lastFm' || open === 'listenBrainz') && (
        <Suspense fallback={null}>
          <LastfmApiSync
            existingItems={items}
            apiKey={settings.lastFmApiKey ?? ''}
            username={settings.lastFmUsername ?? ''}
            source={open === 'listenBrainz' ? 'listenbrainz' : 'lastfm'}
            listenBrainzUser={settings.listenBrainzUser}
            onListenBrainzUser={(listenBrainzUser) => setSettings((s) => ({ ...s, listenBrainzUser }))}
            onPatch={(patches) => {
              const byId = new Map(patches.map((p) => [p.id, p]))
              setItems((all) => all.map((it) => {
                const patch = byId.get(it.id)
                if (!patch) return it
                return { ...it, consumed: patch.consumed, rewatches: patch.rewatches } as Item
              }))
              setToast(plural(patches.length, 'Synced plays for {n} album', 'Synced plays for {n} albums'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'serializd' && (
        <Suspense fallback={null}>
          <SerializdImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} show from Serializd', 'Imported {n} shows from Serializd'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'spotify' && (
        <Suspense fallback={null}>
          <SpotifyImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} album from Spotify', 'Imported {n} albums from Spotify'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'appleMusic' && (
        <Suspense fallback={null}>
          <AppleMusicImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} album from Apple Music', 'Imported {n} albums from Apple Music'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'discogsImport' && (
        <DiscogsImporter
          existingItems={items}
          onImport={({ updates, creates }) => {
            setItems((all) => {
              const next = all.map((it) => updates.has(it.id) ? { ...it, ...updates.get(it.id)! } : it)
              return [...next, ...creates]
            })
            const total = updates.size + creates.length
            setToast(plural(total, 'Applied Discogs data to {n} release', 'Applied Discogs data to {n} releases'))
          }}
          onClose={onClose}
        />
      )}

      {open === 'traktImport' && (
        <TraktImporter
          existingItems={items}
          onImport={({ movieUpdates, movieCreates, seriesUpdates, seriesCreates }) => {
            setItems((all) => {
              const next = all.map((it) => {
                const mUp = movieUpdates.get(it.id)
                if (mUp) return { ...it, ...mUp }
                const sUp = seriesUpdates.get(it.id)
                if (sUp) return { ...it, ...sUp }
                return it
              })
              return [...next, ...movieCreates, ...seriesCreates]
            })
            const total = movieUpdates.size + movieCreates.length + seriesUpdates.size + seriesCreates.length
            setToast(plural(total, 'Applied Trakt data to {n} item', 'Applied Trakt data to {n} items'))
          }}
          onClose={onClose}
        />
      )}

      {open === 'mediaServer' && (
        <MediaServerSync
          existingItems={items}
          connection={settings.mediaServer}
          onSaveConnection={(mediaServer) => setSettings((s) => ({ ...s, mediaServer }))}
          onImport={({ updates, creates }) => {
            setItems((all) => [...all.map((it) => (updates.has(it.id) ? { ...it, ...updates.get(it.id) } as AnyItem : it)), ...creates])
            setToast(plural(updates.size + creates.length, 'Synced {n} title from your media server', 'Synced {n} titles from your media server'))
          }}
          onClose={onClose}
        />
      )}

      {open === 'readingServer' && (
        <ReadingServerImporter
          existingItems={items}
          connection={settings.readingServer}
          onSaveConnection={(readingServer) => setSettings((s) => ({ ...s, readingServer }))}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(t('Imported {newItems} items', { newItems: newItems.length }))
          }}
          onClose={onClose}
        />
      )}

      {open === 'vndbImport' && (
        <Suspense fallback={null}>
          <VndbListImporter
            existingItems={items}
            onImport={({ updates, creates }) => {
              setItems((all) => [...all.map((it) => (updates.has(it.id) ? { ...it, ...updates.get(it.id) } as AnyItem : it)), ...creates])
              const total = updates.size + creates.length
              setToast(plural(total, 'Imported {n} visual novel from VNDB', 'Imported {n} visual novels from VNDB'))
              void (async () => {
                for (const it of creates) {
                  if (!it.cover?.startsWith('http')) continue
                  const path = await downloadImageAsset(it.cover, 'visual_novels', 'cover', assetBasename(it.title, 'cover'))
                  if (path) setItems((all) => all.map((x) => (x.id === it.id ? { ...x, cover: path } as AnyItem : x)))
                }
              })()
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'lastfmImport' && (
        <LastfmImporter
          existingItems={items}
          onImport={({ updates, creates }) => {
            setItems((all) => {
              const next = all.map((it) => updates.has(it.id) ? { ...it, ...updates.get(it.id)!, finishedAt: it.finishedAt || updates.get(it.id)!.finishedAt } : it)
              return [...next, ...creates]
            })
            const total = updates.size + creates.length
            setToast(plural(total, 'Applied Last.fm data to {n} album', 'Applied Last.fm data to {n} albums'))
          }}
          onClose={onClose}
        />
      )}

      {open === 'highlightsImport' && (
        <HighlightsImporter
          existingItems={items}
          onImport={({ updates, creates }) => {
            setItems((all) => {
              const next = all.map((it) => updates.has(it.id) ? { ...it, highlights: updates.get(it.id) } : it)
              return [...next, ...creates]
            })
            const totalEntries = [...updates.values()].reduce((s, arr) => s + arr.length, 0)
              + creates.reduce((s, it) => s + (it.highlights?.length ?? 0), 0)
            const bookCount = updates.size + creates.length
            setToast(plural(totalEntries, 'Imported {n} highlight across {books}', 'Imported {n} highlights across {books}', { books: plural(bookCount, '{n} book', '{n} books') }))
          }}
          onClose={onClose}
        />
      )}
    </Suspense>
  )
}
