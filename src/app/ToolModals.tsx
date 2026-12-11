// Library tools that open in their own window: duplicates, data health,
// tag and genre clean-up, catalog and cover wall exports, scanners and the
// yearly recap. One at a time; App keeps which one is open.

import { lazy, Suspense, type Dispatch, type SetStateAction } from 'react'
import type { Settings } from './settings'
import { plural, t } from '../i18n'
import type { AnyItem, Collection, MusicArtist } from '../types'
import type { TierList } from '../types/tierLists'

const DuplicatesModal = lazy(() => import('../DuplicatesModal'))
const GenreNormalizerModal = lazy(() => import('../GenreNormalizerModal'))
const RoleNormalizerModal = lazy(() => import('../RoleNormalizerModal'))
const TagHierarchyModal = lazy(() => import('../TagHierarchyModal'))
const ImageUploadGuide = lazy(() => import('../ImageUploadGuide'))
const DataHealthAuditModal = lazy(() => import('../DataHealthAuditModal'))
const YearlyWrapped = lazy(() => import('../YearlyWrapped'))
const CoverWallExporter = lazy(() => import('../CoverWallExporter'))
const CatalogPdfModal = lazy(() => import('../components/CatalogPdfModal'))
const DiscographyChecker = lazy(() => import('../DiscographyChecker'))
const LocalInstallScanner = lazy(() => import('../LocalInstallScanner'))
const TierListsModal = lazy(() => import('../TierListsModal'))
const PhysicalCollectionModal = lazy(() => import('../PhysicalCollectionModal'))
const VolumeShelfModal = lazy(() => import('../VolumeShelfModal'))
const PullListModal = lazy(() => import('../PullListModal'))
const ReadingOrdersModal = lazy(() => import('../ReadingOrdersModal'))
const UpcomingConcertsModal = lazy(() => import('../UpcomingConcertsModal'))
const RecordValueModal = lazy(() => import('../RecordValueModal'))
const ReadingLogModal = lazy(() => import('../ReadingLogModal'))

export type ToolModalId =
  | 'dup'
  | 'audit'
  | 'imageGuide'
  | 'roleNormalizer'
  | 'tagHierarchy'
  | 'genreNormalizer'
  | 'catalogPdf'
  | 'coverWall'
  | 'installScan'
  | 'discographyChecker'
  | 'wrapped'
  | 'tierLists'
  | 'physicalCollection'
  | 'volumeShelf'
  | 'pullList'
  | 'readingOrders'
  | 'upcomingConcerts'
  | 'recordValue'
  | 'readingLog'

type Props = {
  open: ToolModalId | null
  onClose: () => void
  items: AnyItem[]
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  collections: Collection[]
  musicArtists: MusicArtist[]
  setMusicArtists: Dispatch<SetStateAction<MusicArtist[]>>
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  setToast: (message: string) => void
  onOpenItem: (item: AnyItem) => void
  tierLists: TierList[]
  setTierLists: Dispatch<SetStateAction<TierList[]>>
}

export default function ToolModals({ open, onClose, items, setItems, collections, musicArtists, setMusicArtists, settings, setSettings, setToast, onOpenItem, tierLists, setTierLists }: Props) {
  if (!open) return null
  return (
    <Suspense fallback={null}>
      {open === 'dup' && (
        <DuplicatesModal
          items={items}
          onOpenItem={onOpenItem}
          onClose={onClose}
        />
      )}

      {open === 'physicalCollection' && (
        <PhysicalCollectionModal items={items} onOpenItem={onOpenItem} onClose={onClose} />
      )}

      {open === 'readingLog' && (
        <ReadingLogModal items={items} onOpenItem={onOpenItem} onClose={onClose} />
      )}

      {open === 'recordValue' && (
        <RecordValueModal
          items={items}
          user={settings.discogsUser}
          token={settings.discogsToken}
          onPatch={(patches) => setItems((all) => all.map((it) => (patches.has(it.id) ? { ...it, ...patches.get(it.id)! } : it)))}
          onOpenItem={onOpenItem}
          onClose={onClose}
        />
      )}

      {open === 'volumeShelf' && (
        <VolumeShelfModal items={items} onOpenItem={onOpenItem} onClose={onClose} />
      )}

      {open === 'pullList' && (
        <PullListModal items={items} auth={{ metronUser: settings.metronUser, metronPassword: settings.metronPassword }} onOpenItem={onOpenItem} onClose={onClose} />
      )}

      {open === 'readingOrders' && (
        <ReadingOrdersModal
          items={items}
          auth={{ metronUser: settings.metronUser, metronPassword: settings.metronPassword }}
          orders={settings.readingOrders ?? []}
          onChange={(readingOrders) => setSettings((s) => ({ ...s, readingOrders }))}
          onOpenItem={onOpenItem}
          onClose={onClose}
        />
      )}

      {open === 'upcomingConcerts' && (
        <UpcomingConcertsModal
          items={items}
          artists={musicArtists}
          apiKey={settings.ticketmasterApiKey}
          country={settings.concertCountry}
          onCountry={(concertCountry) => setSettings((s) => ({ ...s, concertCountry }))}
          onClose={onClose}
        />
      )}

      {open === 'audit' && (
        <DataHealthAuditModal
          items={items}
          hiddenFields={settings.hiddenFields}
          onOpenItem={onOpenItem}
          onClose={onClose}
        />
      )}

      {open === 'imageGuide' && (
        <Suspense fallback={null}>
          <ImageUploadGuide onClose={onClose} />
        </Suspense>
      )}

      {open === 'roleNormalizer' && (
        <Suspense fallback={null}>
          <RoleNormalizerModal
            artists={musicArtists}
            onClose={onClose}
            onApply={(mapping) => {
              // Dedupe: two variants may collapse into a canonical the member already had.
              let touchedArtists = 0
              setMusicArtists((prev) => prev.map((a) => {
                if (!a.members || a.members.length === 0) return a
                let artistTouched = false
                const nextMembers = a.members.map((m) => {
                  let memberTouched = false
                  const rewriteRoles = (roles?: string[]) => {
                    if (!roles || roles.length === 0) return roles
                    const seen = new Set<string>()
                    const next: string[] = []
                    for (const r of roles) {
                      const canon = mapping[r] ?? r
                      if (canon !== r) memberTouched = true
                      if (!seen.has(canon)) { seen.add(canon); next.push(canon) }
                    }
                    return next
                  }
                  const newRoles = rewriteRoles(m.roles) ?? m.roles
                  const newStints = m.stints?.map((s) => {
                    const nr = rewriteRoles(s.roles)
                    return nr === s.roles ? s : { ...s, roles: nr ?? [] }
                  })
                  if (!memberTouched) return m
                  artistTouched = true
                  return { ...m, roles: newRoles, stints: newStints }
                })
                if (!artistTouched) return a
                touchedArtists++
                return { ...a, members: nextMembers }
              }))
              const merged = Object.keys(mapping).length
              setToast(plural(merged, 'Merged {n} role variant across {artists}', 'Merged {n} role variants across {artists}', { artists: plural(touchedArtists, '{n} artist', '{n} artists') }))
            }}
          />
        </Suspense>
      )}

      {open === 'tagHierarchy' && (
        <Suspense fallback={null}>
          <TagHierarchyModal
            items={items}
            tagTree={settings.tagTree}
            onClose={onClose}
            onSave={(next) => {
              setSettings((s) => ({ ...s, tagTree: next }))
              const count = Object.keys(next).length
              setToast(count === 0 ? t('Tag hierarchy cleared') : plural(count, 'Tag hierarchy saved ({n} nested tag)', 'Tag hierarchy saved ({n} nested tags)'))
            }}
          />
        </Suspense>
      )}

      {open === 'genreNormalizer' && (
        <GenreNormalizerModal
          items={items}
          onClose={onClose}
          onApply={(mapping) => {
            // Dedupe: two variants may collapse into a canonical the item already had.
            let changed = 0
            setItems((prev) => prev.map((it) => {
              const g = it.genres
              if (!g || g.length === 0) return it
              let touched = false
              const next: string[] = []
              const seen = new Set<string>()
              for (const label of g) {
                const canon = mapping[label] ?? label
                if (canon !== label) touched = true
                if (!seen.has(canon)) { seen.add(canon); next.push(canon) }
              }
              if (!touched && next.length === g.length) return it
              changed++
              return { ...it, genres: next }
            }))
            const merged = Object.keys(mapping).length
            setToast(plural(merged, 'Merged {n} variant across {items}', 'Merged {n} variants across {items}', { items: plural(changed, '{n} item', '{n} items') }))
          }}
        />
      )}

      {open === 'catalogPdf' && (
        <Suspense fallback={null}>
          <CatalogPdfModal items={items} collections={collections} onClose={onClose} />
        </Suspense>
      )}

      {open === 'coverWall' && (
        <Suspense fallback={null}>
          <CoverWallExporter
            open
            items={items}
            enabledCategories={settings.enabledCategories}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'installScan' && (
        <Suspense fallback={null}>
          <LocalInstallScanner
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Added {n} game from install scan · open each to fetch cover/metadata', 'Added {n} games from install scan · open each to fetch cover/metadata'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'discographyChecker' && (
        <Suspense fallback={null}>
          <DiscographyChecker
            items={items}
            onAddMissing={(rows) => {
              const now = Date.now()
              const newItems: AnyItem[] = rows.map((r) => ({
                id: crypto.randomUUID(),
                categoryId: 'musica',
                title: r.title,
                artist: r.artist,
                releaseYear: r.year,
                musicType: 'album',
                createdAt: now,
              } as AnyItem))
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Added {n} placeholder album — open each to fetch cover/metadata', 'Added {n} placeholder albums — open each to fetch cover/metadata'))
            }}
            onClose={onClose}
          />
        </Suspense>
      )}

      {open === 'wrapped' && (
        <YearlyWrapped items={items} onClose={onClose} />
      )}

      {open === 'tierLists' && (
        <TierListsModal items={items} tierLists={tierLists} setTierLists={setTierLists} blurAdult={!!settings.blurAdultCovers} onClose={onClose} />
      )}
    </Suspense>
  )
}
