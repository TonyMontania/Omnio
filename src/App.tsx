import { useState, useEffect, useMemo, useRef, ChangeEvent, Suspense, lazy, Fragment } from 'react'
import { cardSizeOf, cardSizeStyle, cardZoomStep } from './app/cardSize'
import LockScreen from './components/LockScreen'
import { usePinLock } from './hooks/usePinLock'
import type { CardSizeControl } from './components/CardSizeSlider'
import { layoutForLibrary, sortForLibrary } from './app/libraryDefaults'
import { SpoilerContext } from './app/spoilerContext'
import { posterUrl } from './utils/tmdbCollection'

import {
  CATEGORIES,
  isAnimeLikeCategory, isCategoryId,
} from './categories'
import type { CategoryId } from './types/items'

import type {
  Item, AnyItem, Collection, Unit, MusicArtist, Platform, GameStatus,
  ConcertEntry, RelatedItem, BandStatus, BandMember,
} from './types'

import {
  
  
  
  WEEKDAY_OPTIONS,
} from './types'

import {
  isMangaLike,
  assetSrc,
} from './types'

// Detail modals + heavy pages are lazy-loaded so the initial bundle
// stays lean; users only pay for a modal's JS on first open.
import ItemCard from './ItemCard'
import { getUniversalStatusOptions, getUniversalStatusValue } from './utils/statusUniversal'
import LibraryControls from './components/LibraryControls'
import PageControls from './components/PageControls'
import { airingWeekday, isCurrentlyAiring } from './utils/airing'
import { applyAutoStatus } from './utils/autoStatus'
import { useFolderPicker } from './components/FolderPickerHost'
import QuickAddPopover from './components/QuickAddPopover'
import ApiRegistrationGuide from './components/ApiRegistrationGuide'
import type { ApiGuideId } from './components/ApiRegistrationGuide'
import { parentOf } from './utils/paths'
import { matchesSmartList } from './types/smartLists'
import SmartListsModal from './components/SmartListsModal'
const PlaylistsView = lazy(() => import('./views/PlaylistsView'))
import WindowControls from './components/WindowControls'
import { usesCustomTitleBar } from './utils/titleBar'
import CardContextMenu, { type CardMenuAction } from './components/CardContextMenu'
import LibraryPickerModal from './components/LibraryPickerModal'
import PlaylistPickerModal from './components/PlaylistPickerModal'
import ImageLightbox from './components/ImageLightbox'
import FirstRunWizard from './FirstRunWizard'
import { guideSteps as getGuideSteps, showGuide } from './home/guideSteps'
import SyncSettings from './settings/SyncSettings'
import { useSyncServer } from './hooks/useSyncServer'
import { canSyncAchievements, useAchievementSync } from './hooks/useAchievementSync'
import { usePlaytimeWatcher } from './hooks/usePlaytimeWatcher'
import { isPhoneApp } from './sync/syncWithPc'
import Toast from './Toast'
import BulkActionBar from './BulkActionBar'
import Sidebar from './Sidebar'
const ReleaseCalendar    = lazy(() => import('./ReleaseCalendar'))
const Home              = lazy(() => import('./home/HomeBoard'))
const ArcadeView        = lazy(() => import('./arcade/ArcadeView'))
const GachaView         = lazy(() => import('./gacha/GachaView'))
import { PLUGINS } from './plugins/registry'
import type { PluginDef, PluginPageMeta } from './plugins/registry'
import { subscribePluginCounts } from './plugins/counts'
const ArtistDetailView  = lazy(() => import('./ArtistDetailView'))
import { useProgressiveList } from './utils/useProgressiveList'
const SeasonBrowser = lazy(() => import('./SeasonBrowser'))
const DetailModalRouter = lazy(() => import('./components/DetailModalRouter'))
const CompareModal = lazy(() => import('./components/CompareModal'))
const DuplicatesModal   = lazy(() => import('./DuplicatesModal'))
const GenreNormalizerModal = lazy(() => import('./GenreNormalizerModal'))
const RoleNormalizerModal  = lazy(() => import('./RoleNormalizerModal'))
const TagHierarchyModal    = lazy(() => import('./TagHierarchyModal'))
const ImageUploadGuide     = lazy(() => import('./ImageUploadGuide'))
const RandomizerModal      = lazy(() => import('./RandomizerModal'))
const DataHealthAuditModal = lazy(() => import('./DataHealthAuditModal'))
const GlobalSearch      = lazy(() => import('./GlobalSearch'))
const SteamGridDbPicker = lazy(() => import('./SteamGridDbPicker'))
// Metadata fetchers (AniList, TMDb, IGDB, …) are lazy-loaded from
// `fetchers/registrations.tsx`, not here — the registry owns them now.
const MalImporter       = lazy(() => import('./MalImporter'))
const AppsImporter      = lazy(() => import('./AppsImporter'))
const GenericImporter   = lazy(() => import('./GenericImporter'))
const SteamImporter     = lazy(() => import('./SteamImporter'))
const LetterboxdImporter = lazy(() => import('./LetterboxdImporter'))
const BackloggdImporter  = lazy(() => import('./BackloggdImporter'))
const StoryGraphImporter = lazy(() => import('./StoryGraphImporter'))
const ImdbImporter       = lazy(() => import('./ImdbImporter'))
const RymImporter        = lazy(() => import('./RymImporter'))
const LastfmApiSync      = lazy(() => import('./LastfmApiSync'))
const MusicFolderScanner = lazy(() => import('./MusicFolderScanner'))
const SerializdImporter  = lazy(() => import('./SerializdImporter'))
const SpotifyImporter    = lazy(() => import('./SpotifyImporter'))
const HighlightsImporter = lazy(() => import('./HighlightsImporter'))
const LastfmImporter    = lazy(() => import('./LastfmImporter'))
const TraktImporter     = lazy(() => import('./TraktImporter'))
const VndbListImporter = lazy(() => import('./VndbListImporter'))
const DiscogsImporter   = lazy(() => import('./DiscogsImporter'))
const YearlyWrapped     = lazy(() => import('./YearlyWrapped'))
const CoverWallExporter = lazy(() => import('./CoverWallExporter'))
const ShareImageModal = lazy(() => import('./components/ShareImageModal'))
const CatalogPdfModal = lazy(() => import('./components/CatalogPdfModal'))
const BackupPasswordModal = lazy(() => import('./components/BackupPasswordModal'))
const CrossLibraryFranchiseModal = lazy(() => import('./components/CrossLibraryFranchiseModal'))
const DiscographyChecker = lazy(() => import('./DiscographyChecker'))
const LocalInstallScanner = lazy(() => import('./LocalInstallScanner'))
import { buildStaticSiteHtml } from './exportSite'
import { buildRssFeed } from './utils/rssFeed'
import { RatingScaleContext } from './app/ratingScale'
import { activeCustomStatus, CustomStatusContext } from './app/customStatuses'
import { buildSingleCsv } from './CsvExporter'
import {
  CategoryIcon,
  InsightsIcon, SettingsIcon, FolderIcon,
  SyncIcon, ChevronIcon, ListIcon, GridIcon, CompactIcon, KanbanIcon, TimelineIcon, PencilIcon, MusicNoteIcon,
  PaletteIcon, GearIcon, StackIcon, KeyboardIcon, ArchiveIcon, LinkIcon, WrenchIcon, XIcon,
} from './icons'

import { pickImageToDataUrl, assetBasename, downloadImageAsset } from './utils/files'
// Side-effect import that seeds getFetchersFor() with every source.
import './fetchers'
import { getFetchersFor } from './fetchers/registry'
import FiltersDropdown from './components/editors/FiltersDropdown'
import { invoke } from './utils/ipc'
import { buildItemFromForm as buildItemFromFormImpl } from './editor/buildItemFromForm'
import { withSidecarFields } from './editor/sidecar'
import { aniListAnimePatch, aniListCover, aniListTitle, weekdayOfTimestamp, type AniListMedia } from './utils/anilist'
import { useItemFormState } from './editor/useItemFormState'
import { useUpdater } from './hooks/useUpdater'
import { useToast } from './hooks/useToast'
import { useHistory } from './hooks/useHistory'
import { useAiringSync } from './hooks/useAiringSync'
import { useAutoFill } from './hooks/useAutoFill'
import { useDesktopShell } from './hooks/useDesktopShell'
import { autoFillSource } from './utils/autoFill'
import { useAutoBackup } from './hooks/useAutoBackup'
import { useImageZoom } from './hooks/useImageZoom'
import { useLibraryData } from './hooks/useLibraryData'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useIsMobile } from './hooks/useIsMobile'
import MobileNav from './mobile/MobileNav'
import MobileLibrariesView from './mobile/MobileLibrariesView'
import { findOrphanedItemAssets, isLocalAssetPath, persistItemImages } from './data/itemAssets'
import { renameArtistAssets, renameItemAssets, type SaveImage } from './data/loadLibrary'
import ItemEditorPanel, { type EditorTab } from './editor/ItemEditorPanel'
import LibraryView from './views/LibraryView'
import ArtistEditorPanel, { type ArtistEditorTab } from './editor/ArtistEditorPanel'
import StatsView from './views/StatsView'
import UpdateModal from './components/UpdateModal'
import ShortcutsCheatsheet from './components/ShortcutsCheatsheet'
import BrokenAssetsModal from './components/BrokenAssetsModal'
import WelcomeModal from './components/WelcomeModal'
import { resetForm as resetFormImpl, loadItemIntoForm as loadItemIntoFormImpl, type FormSetters } from './editor/formActions'
import { applyPatchFieldsToForm } from './editor/applyPatch'
import { describePatch, fieldKind, withoutKept, type PatchConflict } from './editor/patchConflicts'
import MetadataMergeModal from './components/MetadataMergeModal'

import './App.css'
import { getLanguage, plural, setLanguage as applyUiLanguage, t, tk, type Language } from './i18n'
import {
  type Layout, type GroupBy, type SortBy, type FolderSort, type ArtistSort,
  getUniqueTags, filterAndSort, sortOptionsFor, 
  GROUP_OPTIONS, FOLDER_SORTS, ARTIST_SORTS, FOLDER_LAYOUTS,
} from './app/library'
import {
  type ItemTemplate, STARTUP_VIEWS, type StartupView,
} from './app/settings'
import CardFieldsSettings from './settings/CardFieldsSettings'
import LibraryFieldsSettings from './settings/LibraryFieldsSettings'
import { hiddenLabels } from './app/libraryFields'
import { HiddenFieldsContext } from './app/hiddenFieldsContext'
import CustomFieldsSettings from './settings/CustomFieldsSettings'
import AppearanceSettings from './settings/AppearanceSettings'
import BehaviorSettings from './settings/BehaviorSettings'
import LibrariesSettings from './settings/LibrariesSettings'
import ShortcutsSettings from './settings/ShortcutsSettings'
import IntegrationsSettings from './settings/IntegrationsSettings'
import type { ToolId } from './app/tools'
import type { BrokenAsset } from './app/brokenAssets'
import DataSettings from './settings/DataSettings'
import MaintenanceSettings from './settings/MaintenanceSettings'
import { orderWeek, setDatePrefs } from './utils/datePrefs'
import { customAccentVars } from './app/accent'
import { useCustomCss } from './hooks/useCustomCss'
import { useA11y } from './hooks/useA11y'


// Views that publish their own top-bar meta (like plugins do).
// Date#getDay() index → the weekday values used by `airingDay`.
const TODAY_WEEKDAY = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']



const SELF_META_VIEWS = new Set<string>(['home', 'arcade', 'gacha', 'calendar', 'playlists'])

type SettingsTab = 'appearance' | 'behavior' | 'libraries' | 'fields' | 'cards' | 'customFields' | 'shortcuts' | 'data' | 'sync' | 'integrations' | 'maintenance'

// Settings sections in display order, grouped under the sidebar headings.
const SETTINGS_SECTIONS: { id: SettingsTab; label: string; group: string; icon: React.ReactNode }[] = [
  { id: 'appearance', label: tk('Appearance'), group: tk('Look & feel'), icon: <PaletteIcon /> },
  { id: 'behavior', label: tk('Behavior'), group: tk('Look & feel'), icon: <GearIcon /> },
  { id: 'libraries', label: tk('Enabled libraries'), group: tk('Libraries'), icon: <StackIcon /> },
  { id: 'fields', label: tk('Library fields'), group: tk('Libraries'), icon: <ListIcon /> },
  { id: 'cards', label: tk('Card fields'), group: tk('Libraries'), icon: <GridIcon /> },
  { id: 'customFields', label: tk('Custom fields'), group: tk('Libraries'), icon: <PencilIcon /> },
  { id: 'shortcuts', label: tk('Keyboard shortcuts'), group: tk('Libraries'), icon: <KeyboardIcon /> },
  { id: 'data', label: tk('Backup, import & export'), group: tk('Data'), icon: <ArchiveIcon /> },
  { id: 'sync', label: tk('Sync'), group: tk('Data'), icon: <SyncIcon /> },
  { id: 'integrations', label: tk('Integrations & network'), group: tk('Data'), icon: <LinkIcon /> },
  { id: 'maintenance', label: tk('Maintenance & about'), group: tk('Data'), icon: <WrenchIcon /> },
]

function App() {
  const { pickFolder, pickSaveFile, pickOpenFile } = useFolderPicker()
  const [activeCategory, setActiveCategory] = useState<CategoryId>(CATEGORIES[0].id)
  // Library data, loading and saving (see hooks/useLibraryData.ts). The
  // callbacks only touch UI state: startup view and open editor fields.
  const skipHistoryRef = useRef(false)
  const {
    items, setItems, collections, setCollections, settings, setSettings, loaded,
    musicArtists, setMusicArtists, arcadeGames, setArcadeGames, gachaGames, setGachaGames, smartLists, setSmartLists,
    playlists, setPlaylists, customOrders, setCustomOrders, loadFromDisk,
  } = useLibraryData({
    skipHistoryRef,
    onSettingsLoaded: (merged) => {
      setLayout(merged.defaultLayout)
      if (merged.startupCategory === 'last' && merged.lastCategory && isCategoryId(merged.lastCategory)) {
        setActiveCategory(merged.lastCategory)
        // Same per-library sort and view as switching categories by hand.
        setSortBy(sortForLibrary(merged, merged.lastCategory))
        setLayout(layoutForLibrary(merged, merged.lastCategory, merged.defaultLayout))
      }
      if (merged.startupCategory === 'home') setSpecialView('home')
      const target = merged.startupTarget
      if (merged.startupCategory === 'library' && target && isCategoryId(target)) {
        setActiveCategory(target)
        setSortBy(sortForLibrary(merged, target))
        setLayout(layoutForLibrary(merged, target, merged.defaultLayout))
      }
      if (merged.startupCategory === 'view' && (STARTUP_VIEWS as readonly string[]).includes(target ?? '')) {
        setSpecialView(target as StartupView)
      }
    },
    onAssetsRenamed: (swap) => {
      setCover((v) => swap(v))
      setBannerImage((v) => swap(v))
      setLogoImage((v) => swap(v))
      setMovieBanner((v) => swap(v))
      setArtistPhotoField((v) => swap(v))
      setArtistBannerField((v) => swap(v))
      setCollectionCoverField((v) => swap(v))
      setVolumeCovers((list) => list.map((v) => ({ ...v, cover: swap(v.cover) })))
      setSingleCovers((list) => list.map((c) => ({ ...c, cover: swap(c.cover) })))
      setEditions((list) => list.map((e) => ({ ...e, cover: swap(e.cover) })))
      setBundleContents((list) => list.map((b) => ({ ...b, cover: swap(b.cover) })))
      setDlcList((list) => list.map((d) => ({ ...d, cover: swap(d.cover) })))
      setAltCovers((list) => list.map((c) => ({ ...c, path: swap(c.path) })))
      setScreenshots((list) => list.map((s) => ({ ...s, path: swap(s.path) })))
      setSaveFiles((list) => list.map((f) => ({ ...f, path: swap(f.path) })))
      setAchievementsList((list) => list.map((a) => (a.icon ? { ...a, icon: swap(a.icon) } : a)))
      setViewing((v) => (v ? renameItemAssets(v, swap) : v))
      setViewingArtist((a) => (a ? renameArtistAssets(a, swap) : a))
    },
  })
  const [layout, setLayout] = useState<Layout>('grid')
  // Card size while the slider is being dragged; saved on release.
  const [cardSizeDraft, setCardSizeDraft] = useState<number | null>(null)
  const [groupBy, setGroupBy] = useState<GroupBy>('none')
  // ItemCard only supports the three classic layouts; degrade for special views.
  const classicLayout: 'list' | 'grid' | 'compact' =
    layout === 'list' || layout === 'compact' ? layout : 'grid'
  const [specialView, setSpecialView] = useState<'none' | 'home' | 'libraries' | 'simulcastBoard' | 'stats' | 'calendar' | 'settings' | 'arcade' | 'gacha' | 'playlists'>('none')
  const [activeSmartListId, setActiveSmartListId] = useState<string | null>(null)
  const [smartListsModalOpen, setSmartListsModalOpen] = useState(false)
  const [apiGuide, setApiGuide] = useState<ApiGuideId | null>(null)
  const saveExportInApp = async (
    body: string,
    suggestedName: string,
    extension: string,
    filterLabel: string,
  ) => {
    const chosen = await pickSaveFile(
      t('Save {filterLabel}', { filterLabel: filterLabel }),
      suggestedName,
      extension,
      settings.lastExportFolder,
    )
    if (!chosen) return
    let r = await invoke('library:save-text-to', chosen, body, false)
    if (!r.ok && (r as { ok: false; error: string }).error === 'exists') {
      const overwrite = await new Promise<boolean>((resolve) => {
        askConfirm(
          t('A file with that name already exists at: {chosen} Overwrite it?', { chosen: chosen }),
          () => resolve(true),
          false,
          () => resolve(false),
        )
      })
      if (!overwrite) return
      r = await invoke('library:save-text-to', chosen, body, true)
    }
    if (r.ok) {
      setToast(t('Saved to {path}', { path: r.path }))
      const parent = parentOf(r.path)
      if (parent) setSettings((s) => ({ ...s, lastExportFolder: parent }))
    } else {
      setToast(t('Export failed — {error}', { error: (r as { ok: false; error: string }).error }))
    }
  }
  // Non-null when a locally-installed plugin's <View/> replaces the library grid.
  const [activePluginSlug, setActivePluginSlug] = useState<string | null>(null)
  const [pluginCounts, setPluginCounts] = useState<Record<string, number>>({})
  const [pluginPageMeta, setPluginPageMeta] = useState<PluginPageMeta | null>(null)
  useEffect(() => subscribePluginCounts(setPluginCounts), [])

  // Preload sidebar counts before the user opens each plugin the first time.
  useEffect(() => { for (const p of PLUGINS) { void p.preload?.() } }, [])

  // Typing a plugin's slug on Home unlocks or re-locks it. Skip when an
  // input has focus so we don't swallow search keystrokes.
  const pluginKeyBufferRef = useRef('')
  useEffect(() => {
    if (specialView !== 'home' || activePluginSlug) return
    const onKey = (e: KeyboardEvent) => {
      const active = document.activeElement
      const tag = active?.tagName ?? ''
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (active as HTMLElement | null)?.isContentEditable) return
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return
      const ch = e.key.toLowerCase()
      if (!/[a-z]/.test(ch)) { pluginKeyBufferRef.current = ''; return }
      const buf = (pluginKeyBufferRef.current + ch).slice(-32)
      pluginKeyBufferRef.current = buf
      for (const plug of PLUGINS) {
        // Trigger word = plugin slug's singular form, matched case-
        // insensitively at the end of the buffer. Keeps the trigger
        // discoverable-but-unspoken — same word the user would guess
        // if a friend mentioned it exists.
        const triggers = [plug.slug.toLowerCase(), plug.slug.toLowerCase().replace(/s$/, '')]
          .filter((t) => t.length >= 3)
        if (!triggers.some((t) => buf.endsWith(t))) continue
        pluginKeyBufferRef.current = ''
        setSettings((prev) => {
          const unlocked = new Set(prev.unlockedPlugins ?? [])
          if (unlocked.has(plug.slug)) {
            unlocked.delete(plug.slug)
            setToast(t('{label} library deactivated', { label: plug.label }))
          } else {
            unlocked.add(plug.slug)
            setToast(t('Activated {label} library', { label: plug.label }))
          }
          return { ...prev, unlockedPlugins: Array.from(unlocked) }
        })
        break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [specialView, activePluginSlug])
  useEffect(() => { if (!activePluginSlug && !SELF_META_VIEWS.has(specialView)) setPluginPageMeta(null) }, [activePluginSlug, specialView])
  // If the plugin whose view is open gets re-locked or hidden, snap back to Home.
  useEffect(() => {
    if (
      activePluginSlug
      && (!settings.unlockedPlugins?.includes(activePluginSlug)
        || settings.hiddenPlugins?.includes(activePluginSlug))
    ) {
      setActivePluginSlug(null)
      setSpecialView('home')
    }
  }, [activePluginSlug, settings.unlockedPlugins, settings.hiddenPlugins])
  const unlockedPluginDefs: PluginDef[] = useMemo(
    () => PLUGINS.filter((p) => settings.unlockedPlugins?.includes(p.slug)),
    [settings.unlockedPlugins],
  )
  // Settings keeps using unlockedPluginDefs so the checkbox stays reachable.
  const visiblePlugins: PluginDef[] = useMemo(
    () => unlockedPluginDefs.filter((p) => !settings.hiddenPlugins?.includes(p.slug)),
    [unlockedPluginDefs, settings.hiddenPlugins],
  )
  const [viewing, setViewing] = useState<AnyItem | null>(null)
  const [comparing, setComparing] = useState<[AnyItem, AnyItem] | null>(null)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance')
  // Phones show the section list first; picking one opens it full-screen.
  const [settingsSectionOpen, setSettingsSectionOpen] = useState(false)
  const isMobile = useIsMobile()
  const [welcomeStep, setWelcomeStep] = useState<'libraries' | 'keys' | 'tips'>('libraries')
  const [welcomePicks, setWelcomePicks] = useState<Record<string, boolean>>({})
  const [statsCategory, setStatsCategory] = useState<CategoryId>(CATEGORIES[0].id)

  useEffect(() => {
    if (settings.enabledCategories && settings.enabledCategories.length > 0 && !settings.enabledCategories.includes(activeCategory)) {
      // Cross the string[] disk boundary through isCategoryId so a
      // hand-edited settings file with a bad value falls back cleanly.
      const first = settings.enabledCategories[0]
      if (isCategoryId(first)) setActiveCategory(first)
    }
    if (settings.enabledCategories && settings.enabledCategories.length > 0 && !settings.enabledCategories.includes(statsCategory)) {
      const first = settings.enabledCategories[0]
      if (isCategoryId(first)) setStatsCategory(first)
    }
  }, [settings.enabledCategories, activeCategory, statsCategory])

  useEffect(() => {
    if ((settings.arcadeEnabled === false && specialView === 'arcade') || (settings.gachaEnabled === false && specialView === 'gacha')) {
      setSpecialView('home')
    }
  }, [settings.arcadeEnabled, settings.gachaEnabled, specialView])

  const [subView, setSubView] = useState<'items' | 'groups' | 'artists'>('items')
  // Independent of the main library `sortBy` so the two don't clobber each other.
  const [folderSort, setFolderSort] = useState<FolderSort>('alpha')
  const [artistSort, setArtistSort] = useState<ArtistSort>('yearDesc')
  const [viewingArtist, setViewingArtist] = useState<MusicArtist | null>(null)
  const [artistPanelOpen, setArtistPanelOpen] = useState(false)
  const [editingArtistId, setEditingArtistId] = useState<string | null>(null)
  const [artistEditorTab, setArtistEditorTab] = useState<ArtistEditorTab>('overview')
  const [artistNameField, setArtistNameField] = useState('')
  const [artistPhotoField, setArtistPhotoField] = useState('')
  const [artistImageSearch, setArtistImageSearch] = useState<'photo' | 'banner' | null>(null)
  const [seasonBrowserOpen, setSeasonBrowserOpen] = useState(false)
  const [includeKeysInExport, setIncludeKeysInExport] = useState(false)
  const settingsFileInputRef = useRef<HTMLInputElement>(null)
  const [artistBannerField, setArtistBannerField] = useState('')
  const [artistOrigin, setArtistOrigin] = useState('')
  const [artistBandStatus, setArtistBandStatus] = useState<BandStatus | ''>('')
  const [artistGenres, setArtistGenres] = useState<string[]>([])
  const [artistActiveFrom, setArtistActiveFrom] = useState('')
  const [artistActiveTo, setArtistActiveTo] = useState('')
  const [artistLabels, setArtistLabels] = useState<string[]>([])
  const [artistMembers, setArtistMembers] = useState<BandMember[]>([])
  const [artistConcerts, setArtistConcerts] = useState<ConcertEntry[]>([])
  const artistPhotoFileInputRef = useRef<HTMLInputElement>(null)
  const artistBannerFileInputRef = useRef<HTMLInputElement>(null)
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null)
  const [editingCollectionId, setEditingCollectionId] = useState<string | null>(null)
  const [collectionNameField, setCollectionNameField] = useState('')
  const [collectionCoverField, setCollectionCoverField] = useState('')
  const collectionCoverFileRef = useRef<HTMLInputElement>(null)

  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<SortBy>('recent')
  const [filterTags, setFilterTags] = useState<string[]>([])
  const [filterStatus, setFilterStatus] = useState<GameStatus[]>([])
  const [statusFilter, setStatusFilter] = useState<string | null>(null)
  const customStatusMap = useMemo(() => settings.customStatuses ?? {}, [settings.customStatuses])
  const [filterPlatforms, setFilterPlatforms] = useState<Platform[]>([])
  const [filterGenres, setFilterGenres] = useState<string[]>([])
  const [minRating, setMinRating] = useState<number>(0)
  const [deleteMode, setDeleteMode] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [panelOpen, setPanelOpen] = useState(false)
  const [editPreviewMode, setEditPreviewMode] = useState<'card' | 'detail'>('card')
  const [editingId, setEditingId] = useState<string | null>(null)
  const savedScrollRef = useRef<number>(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const bannerFileInputRef = useRef<HTMLInputElement>(null)
  const logoFileInputRef = useRef<HTMLInputElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)
  const [chartMode, setChartMode] = useState<'pie' | 'bar'>('pie')
  const { toast, setToast } = useToast()
  // A phone wrote a merged library to this PC: show it.
  const { syncAchievements } = useAchievementSync(viewing, settings, setItems, setViewing, setToast)
  usePlaytimeWatcher(items, setItems, setToast)
  const syncServerInfo = useSyncServer(loaded, settings.syncServer, () => {
    void loadFromDisk({ applySettings: false }).then(() => setToast(t('Library synced with your phone')))
  })
  const [dupOpen, setDupOpen] = useState(false)
  const [brokenAssetsOpen, setBrokenAssetsOpen] = useState(false)
  const [genreNormalizerOpen, setGenreNormalizerOpen] = useState(false)
  const [roleNormalizerOpen, setRoleNormalizerOpen] = useState(false)
  const [tagHierarchyOpen, setTagHierarchyOpen] = useState(false)
  const [imageGuideOpen, setImageGuideOpen] = useState(false)
  const [randomizerOpen, setRandomizerOpen] = useState(false)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [auditOpen, setAuditOpen] = useState(false)
  const [brokenAssets, setBrokenAssets] = useState<BrokenAsset[]>([])

  // Mirror of storage:clear-asset-ref in memory so a Clear from the
  // broken-cover modal reflects instantly instead of firing 404s until reload.
  const applyClearedRefLocally = (b: { itemId: string; category: string; field: string }) => {
    skipHistoryRef.current = true
    if (b.category === 'artists') {
      setMusicArtists((list) => list.map((a) => {
        if (a.id !== b.itemId) return a
        if (b.field === 'photo')  return { ...a, photo: undefined }
        if (b.field === 'banner') return { ...a, bannerImage: undefined }
        return a
      }))
      return
    }
    if (b.category === 'collections') {
      setCollections((list) => list.map((g) => (g.id === b.itemId && b.field === 'cover' ? { ...g, cover: undefined } : g)))
      return
    }
    setItems((list) => list.map((it) => {
      if (it.id !== b.itemId) return it
      if (b.field === 'cover')     return { ...it, cover: undefined }
      if (b.field === 'banner')    return { ...it, bannerImage: undefined }
      if (b.field === 'banner 2')  return { ...it, bannerImage2: undefined }
      if (b.field === 'logo')      return { ...it, logoImage: undefined }
      if (b.field.startsWith('volume ')) {
        const n = b.field.slice(7)
        return { ...it, volumeCovers: it.volumeCovers?.map((v) => (String(v.number ?? '?') === n ? { ...v, cover: '' } : v)) }
      }
      if (b.field.startsWith('single ')) {
        const n = b.field.slice(7)
        return { ...it, singleCovers: it.singleCovers?.map((s) => ((s.name ?? '?') === n ? { ...s, cover: '' } : s)) }
      }
      if (b.field.startsWith('edition ')) {
        const n = b.field.slice(8)
        return { ...it, editions: it.editions?.map((e) => ((e.name ?? '?') === n ? { ...e, cover: undefined } : e)) }
      }
      if (b.field.startsWith('bundle ')) {
        const n = b.field.slice(7)
        return { ...it, bundleContents: it.bundleContents?.map((x) => ((x.name ?? '?') === n ? { ...x, cover: undefined } : x)) }
      }
      return it
    }))
  }
  const [searchOpen, setSearchOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [ctxMenu, setCtxMenu] = useState<{ item: AnyItem; x: number; y: number } | null>(null)
  const [libraryPickerFor, setLibraryPickerFor] = useState<AnyItem | null>(null)
  const [playlistPickerFor, setPlaylistPickerFor] = useState<AnyItem | null>(null)
  const [editorTab, setEditorTab] = useState<EditorTab>('overview')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [sgdbOpen, setSgdbOpen] = useState<null | 'grids' | 'heroes' | 'logos'>(null)
  // SteamGridDB cover for one bundled game or DLC entry of the game being edited.
  const [bundleSgdbFor, setBundleSgdbFor] = useState<null | { entryId: string; title: string; list?: 'bundle' | 'dlc' | 'editions' | 'altCovers' }>(null)
  // In-app updates (see hooks/useUpdater.ts).
  const {
    updateInfo, updateCheckState, updateCheckError, updateBannerDismissed, setUpdateBannerDismissed,
    updateInstallKind, downloadState, updateModalOpen, setUpdateModalOpen,
    runUpdateCheck, startAssistedDownload, finalizeUpdate,
  } = useUpdater()

  // Single open-state for every metadata fetcher. Holds the registration
  // id (`'tmdb'` / `'igdb'` / …) of the modal currently on screen.
  const [activeFetcher, setActiveFetcher] = useState<string | null>(null)
  const [malOpen, setMalOpen] = useState(false)
  const [appsImportOpen, setAppsImportOpen] = useState(false)
  const [genericImportOpen, setGenericImportOpen] = useState(false)
  const [steamOpen, setSteamOpen] = useState(false)
  const [letterboxdOpen, setLetterboxdOpen] = useState(false)
  const [highlightsImportOpen, setHighlightsImportOpen] = useState(false)
  const [lastfmImportOpen, setLastfmImportOpen] = useState(false)
  const [traktImportOpen, setTraktImportOpen] = useState(false)
  const [vndbImportOpen, setVndbImportOpen] = useState(false)
  const [discogsImportOpen, setDiscogsImportOpen] = useState(false)
  const [backloggdOpen, setBackloggdOpen] = useState(false)
  const [storyGraphOpen, setStoryGraphOpen] = useState(false)
  const [imdbOpen, setImdbOpen] = useState(false)
  const [rymOpen, setRymOpen] = useState(false)
  const [lastFmOpen, setLastFmOpen] = useState(false)
  const [musicScanOpen, setMusicScanOpen] = useState(false)
  const [serializdOpen, setSerializdOpen] = useState(false)
  const [spotifyOpen, setSpotifyOpen] = useState(false)
  const [moveMenuOpen, setMoveMenuOpen] = useState(false)
  const [wrappedOpen, setWrappedOpen] = useState(false)
  const [coverWallOpen, setCoverWallOpen] = useState(false)
  const [catalogPdfOpen, setCatalogPdfOpen] = useState(false)
  const [backupPassword, setBackupPassword] = useState<{ mode: 'set' | 'enter'; onSubmit: (password: string) => Promise<string | null> } | null>(null)
  const [shareImageFor, setShareImageFor] = useState<{ item: AnyItem | null } | null>(null)
  const [franchiseTimelineOpen, setFranchiseTimelineOpen] = useState<string | null>(null)
  const [discographyCheckerOpen, setDiscographyCheckerOpen] = useState(false)
  const [installScanOpen, setInstallScanOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportScope, setExportScope] = useState<string>('all')

  // Undo / redo (see hooks/useHistory.ts).
  const pinLock = usePinLock(settings.pinLock, settings.pinLockAfter, loaded)
  const { undo, redo } = useHistory({ loaded, items, collections, musicArtists, setItems, setCollections, setMusicArtists, setToast, skipHistoryRef })

  const [confirmState, setConfirmState] = useState<{ message: string; onConfirm: () => void; onCancel?: () => void; suppressible?: boolean } | null>(null)
  const [dontAskAgain, setDontAskAgain] = useState(false)
  const [alertMsg, setAlertMsg] = useState<string | null>(null)
  const askConfirm = (message: string, onConfirm: () => void, suppressible = false, onCancel?: () => void) => { setDontAskAgain(false); setConfirmState({ message, onConfirm, onCancel, suppressible }) }

  // Item editor fields (see editor/useItemFormState.ts).
  const form = useItemFormState()
  const {
    title, setTitle, cover, setCover, notes, setNotes, libraryCustomValues, setLibraryCustomValues,
    tags, setTags, rating, setRating, finishedAt, setFinishedAt, customStatus, setCustomStatus, setSuggestedTags,
    devs, setDevs, publishers, setPublishers, achievementsUnlocked, setAchievementsUnlocked, achievementsTotal, setAchievementsTotal,
    releaseDate, setReleaseDate, bannerImage, setBannerImage, logoImage, setLogoImage, description, setDescription,
    platforms, setPlatforms, ownership, setOwnership, gameStatus, setGameStatus, playTime, setPlayTime,
    playthroughs, setPlaythroughs, vnEndings, setVnEndings, storeLinks, setStoreLinks, purchases, setPurchases,
    deckCompat, setDeckCompat, protonRating, setProtonRating, viewings, setViewings, bookHighlights, setBookHighlights,
    bookmarkChapter, setBookmarkChapter, bookmarkNote, setBookmarkNote, listeningNote, setListeningNote, hasDlc, setHasDlc,
    dlcList, setDlcList, hasAddons, setHasAddons, addonsList, setAddonsList, isBundle, setIsBundle,
    bundleContents, setBundleContents, saveFiles, setSaveFiles, achievementsList, setAchievementsList, screenshots, setScreenshots,
    chapterNotes, setChapterNotes, pcgwPage, setPcgwPage, exePath, setExePath, releaseYear, setReleaseYear, duration, setDuration,
    consumed, setConsumed, artist, setArtist, musicType, setMusicType, genres, setGenres,
    label, setLabel, partOfAlbum, setPartOfAlbum, partOfAlbumId, setPartOfAlbumId, hasTracks, setHasTracks,
    tracks, setTracks, singleCovers, setSingleCovers, editions, setEditions, altCovers, setAltCovers, unitCount, setUnitCount,
    mangaAuthors, setMangaAuthors, mangaArtists, setMangaArtists, volumeCovers, setVolumeCovers, mangaDescription, setMangaDescription,
    directors, setDirectors, cast, setCast, productionCompanies, setProductionCompanies, distributors, setDistributors,
    movieDescription, setMovieDescription, studios, setStudios, animeFormat, setAnimeFormat, airingStatus, setAiringStatus,
    airingDay, setAiringDay, watchStatus, setWatchStatus, episodesWatched, setEpisodesWatched, totalEpisodes, setTotalEpisodes,
    animeDescription, setAnimeDescription, season, setSeason, seasonYear, setSeasonYear, demographic, setDemographic,
    alternativeTitles, setAlternativeTitles, animeSource, setAnimeSource, episodeDuration, setEpisodeDuration, airedFrom, setAiredFrom,
    airedTo, setAiredTo, ageRating, setAgeRating, favoriteEpisode, setFavoriteEpisode, favoriteEpisodeNote, setFavoriteEpisodeNote,
    droppedAtEpisode, setDroppedAtEpisode, droppedReason, setDroppedReason, hasEpisodes, setHasEpisodes, episodes, setEpisodes,
    animeReview, setAnimeReview, rewatches, setRewatches, relatedItems, setRelatedItems, recommendedItems, setRecommendedItems,
    customFields, setCustomFields, seriesStatus, setSeriesStatus, seriesFormat, setSeriesFormat, seriesDescription, setSeriesDescription,
    showrunners, setShowrunners, writers, setWriters, network, setNetwork, country, setCountry,
    language, setLanguage, contentRating, setContentRating, hasSeasons, setHasSeasons, seasons, setSeasons,
    seriesReview, setSeriesReview, musicSource, setMusicSource, vinylCondition, setVinylCondition, producers, setProducers,
    musicReview, setMusicReview, mangaSource, setMangaSource, mediaOwnership, setMediaOwnership, discCount, setDiscCount,
    mangadexId, setMangadexId, magazine, setMagazine, mangaReview, setMangaReview, hasChapters, setHasChapters,
    chapters, setChapters, bookStatus, setBookStatus, bookFormat, setBookFormat, bookSource, setBookSource,
    pagesRead, setPagesRead, totalPages, setTotalPages, publisher, setPublisher, saga, setSaga,
    sagaIndex, setSagaIndex, isbn, setIsbn, translator, setTranslator, bookReview, setBookReview,
    visualNovelStatus, setVisualNovelStatus, vnLength, setVnLength, vnLengthHours, setVnLengthHours, vnEngine, setVnEngine,
    vnOriginalLanguage, setVnOriginalLanguage, vnLanguages, setVnLanguages, vnAliases, setVnAliases, vnCharacters, setVnCharacters,
    vnStaff, setVnStaff, vnScreenshots, setVnScreenshots, vnCovers, setVnCovers, vnEditions, setVnEditions,
    vnPublishers, setVnPublishers, vnCommunityRating, setVnCommunityRating, vnDevStatus, setVnDevStatus, vnDescription, setVnDescription,
    vnReview, setVnReview, vndbId, setVndbId, nsfw, setNsfw, movieSource, setMovieSource,
    movieReview, setMovieReview, gameSource, setGameSource, originalWorkId, setOriginalWorkId, gameReview, setGameReview,
    franchise, setFranchise, basedOnItemId, setBasedOnItemId, watchedWhere, setWatchedWhere, movieBanner, setMovieBanner,
    hasSpoilers, setHasSpoilers, timesWatched, setTimesWatched, pubStatus, setPubStatus, readingStatus, setReadingStatus,
    chaptersRead, setChaptersRead, totalChapters, setTotalChapters, volumesRead, setVolumesRead, totalVolumesM, setTotalVolumesM,
    startDate, setStartDate, startYear, setStartYear, endYear, setEndYear, units, setUnits,
  } = form

  const movieBannerFileInputRef = useRef<HTMLInputElement>(null)
  const handleMovieBannerFile = pickImageToDataUrl(setMovieBanner)




  useKeyboardShortcuts(settings.shortcutOverrides, {
    'focus-search': () => {
      if (subView !== 'items' || specialView !== 'none') return false
      searchInputRef.current?.focus()
    },
    'open-global-search': () => setSearchOpen(true),
    undo,
    redo,
    'redo-alt': redo,
    refresh: () => { void loadFromDisk({ applySettings: false }).then(() => setToast(t('Library refreshed'))) },
    shortcuts: () => setShortcutsOpen(true),
    home: () => { setSpecialView('home'); closePanel(); closeAllDetailViews() },
    lock: () => { if (!settings.pinLock) return false; pinLock.lock() },
    'custom-css': () => {
      if (!settings.customCss?.trim()) return false
      const on = settings.customCssEnabled === false
      setSettings((s) => ({ ...s, customCssEnabled: on }))
      setToast(on ? t('Custom CSS on') : t('Custom CSS off'))
    },
  })


  // Next episodes and new-episode notifications (see hooks/useAiringSync.ts).
  useAiringSync({ loaded, items, settings, setItems, skipHistoryRef })
  // Titles added with just a name get looked up and filled in (hooks/useAutoFill.ts).
  useAutoFill({ loaded, items, settings, setItems, skipHistoryRef, setToast })
  // Tray icon and the system-wide Quick add shortcut (hooks/useDesktopShell.ts).
  useDesktopShell(loaded, settings, () => setQuickAddOpen(true), setToast)

  // Quick add (the popover and the Home widget): a title-only stub, filled in afterwards when possible.
  const addStub = (categoryId: CategoryId, title: string) => {
    const keys = { tmdb: settings.tmdbApiKey, igdbId: settings.igdbClientId, igdbSecret: settings.igdbClientSecret }
    const fill = settings.autoFillOnAdd !== false && !!autoFillSource(categoryId, keys)
    const stub: AnyItem = {
      id: crypto.randomUUID(),
      categoryId,
      title,
      cover: '',
      tags: [],
      createdAt: Date.now(),
      ...(fill ? { autoFillPending: true } : {}),
    }
    setItems((prev) => [...prev, stub])
    setToast(fill ? t('Added "{title}". Looking it up…', { title: title }) : t('Added "{title}"', { title: title }))
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (alertMsg) setAlertMsg(null)
      else if (confirmState) { confirmState.onCancel?.(); setConfirmState(null) }
      else if (artistPanelOpen) closeArtistPanel()
      else if (panelOpen) closePanel()
      else if (viewing) setViewing(null)
      else if (viewingArtist) setViewingArtist(null)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
    // closePanel / closeArtistPanel change every render; the closure captures the latest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertMsg, confirmState, viewing, viewingArtist, artistPanelOpen, panelOpen])



  // Surface image:download failures — otherwise a bad URL / rate-limit leaves
  // the item with no cover and no visible reason why.
  useEffect(() => {
    const h = (e: Event) => {
      const detail = (e as CustomEvent<{ kind: string; error: string }>).detail
      setToast(t('Cover download failed — {error}. Try another asset.', { error: detail?.error ?? 'unknown' }))
    }
    window.addEventListener('omnio-image-download-error', h)
    return () => window.removeEventListener('omnio-image-download-error', h)
  }, [])

  useAutoBackup(settings, setSettings, setToast)

  // Clicking an <img class="zoomable"> opens the lightbox (see hooks/useImageZoom.ts).
  const { zoomState, setZoomState } = useImageZoom()

  const handlePlayTimeChange = (v: string) => { if (/^\d*\.?\d{0,2}$/.test(v)) setPlayTime(v) }
  const intHandler = (setter: (v: string) => void) => (v: string) => { if (/^\d*$/.test(v)) setter(v) }
  const yearHandler = (setter: (v: string) => void) => (v: string) => { if (/^\d{0,4}$/.test(v)) setter(v) }

  const handleUnitCountChange = (v: string) => {
    if (!/^\d*$/.test(v)) return
    setUnitCount(v)
    const n = parseInt(v || '0', 10)
    setUnits((prev) => {
      const arr: Unit[] = []
      for (let i = 1; i <= n; i++) {
        const existing = prev.find((u) => u.number === i)
        arr.push({ number: i, watched: existing?.watched ?? false })
      }
      return arr
    })
  }

  const current = CATEGORIES.find((c) => c.id === activeCategory)
  const itemsInCategory = items.filter((i) => i.categoryId === activeCategory)
  const isVideojuegos = activeCategory === 'videojuegos'
  const isSeriesLike = activeCategory === 'series'
  const isAnime = isAnimeLikeCategory(activeCategory)
  const isManga = isMangaLike(activeCategory)
  const categoryCollections = collections.filter((c) => c.categoryId === activeCategory)
  const activeCollection = collections.find((c) => c.id === activeCollectionId) || null
  const musicList = items.filter((i) => i.categoryId === 'musica')

  const scopedItems = subView === 'groups' && activeCollection
    ? (activeCollection.itemIds.map((id) => itemsInCategory.find((i) => i.id === id)).filter(Boolean) as Item[])
    : itemsInCategory

  const showFolderListing = subView === 'groups' && !activeCollectionId
  const availableTags = getUniqueTags(scopedItems)
  const availablePlatforms = Array.from(new Set(scopedItems.flatMap((i) => i.platforms || [])))
  const availableGenres = Array.from(new Set(scopedItems.flatMap((i) => i.genres || []))).sort()
  // Inside a collection, `custom` reads the collection's itemIds; outside,
  // the per-category custom order map. Memoized for a stable ref.
  const effectiveCustomOrder = useMemo(
    () => activeCollection ? activeCollection.itemIds : (customOrders[activeCategory] || []),
    [activeCollection, customOrders, activeCategory],
  )
  const activeSmartList = useMemo(
    () => (activeSmartListId ? smartLists.find((l) => l.id === activeSmartListId) ?? null : null),
    [activeSmartListId, smartLists],
  )
  const allItemTags = useMemo(() => getUniqueTags(items), [items])
  const visibleItems = useMemo(
    () => {
      let filtered = filterAndSort(scopedItems, search, filterTags, filterStatus, filterPlatforms, filterGenres, sortBy, effectiveCustomOrder, minRating, settings.tagTree)
      if (statusFilter) {
        const own = statusFilter.startsWith('custom:') ? statusFilter.slice(7) : null
        filtered = filtered.filter((it) => own ? activeCustomStatus(it, customStatusMap)?.id === own : getUniversalStatusValue(it) === statusFilter)
      }
      if (!activeSmartList) return filtered
      return filtered.filter((it) => matchesSmartList(it, activeSmartList))
    },
    [scopedItems, search, filterTags, filterStatus, statusFilter, customStatusMap, filterPlatforms, filterGenres, sortBy, effectiveCustomOrder, minRating, settings.tagTree, activeSmartList],
  )
  // Long libraries draw a page of cards at a time; changing the view
  // starts again from the top, editing an item keeps the current depth.
  const listViewKey = [activeCategory, activeCollectionId, search, sortBy, statusFilter, minRating, groupBy, layout, activeSmartList?.id, filterTags.join(), filterStatus.join(), filterPlatforms.join(), filterGenres.join()].join('|')
  const progressiveList = useProgressiveList(visibleItems.length, listViewKey)

  const editingItem = items.find((i) => i.id === editingId) || null

  // Stable ref for every RelatedListEditor's cross-library allItems prop.
  const relatedCrossLibraryOptions = useMemo(
    () => items.filter((i) => i.id !== editingId),
    [items, editingId],
  )

  // Setter bag reused by resetForm / loadItemIntoForm. Memoized just to
  // avoid rebuilding the literal each render.
  const formSetters: FormSetters = useMemo(() => ({
    setActiveCategory, setEditingId,
    setTitle, setCover, setNotes, setTags, setRating, setFinishedAt, setCustomStatus, setCustomFields,
    setDevs, setPublishers, setAchievementsUnlocked, setAchievementsTotal, setReleaseDate, setBannerImage, setLogoImage, setDescription,
    setPlatforms, setOwnership, setGameStatus, setPlayTime,
    setHasDlc, setDlcList, setHasAddons, setAddonsList, setIsBundle, setBundleContents, setSaveFiles, setAchievementsList, setScreenshots, setChapterNotes, setPcgwPage, setExePath,
    setGameSource, setOriginalWorkId, setGameReview, setHasSpoilers, setFranchise,
    setReleaseYear, setDuration, setConsumed, setArtist, setMusicType, setGenres, setLabel, setPartOfAlbum, setPartOfAlbumId, setHasTracks, setTracks, setSingleCovers, setEditions, setAltCovers,
    setMusicSource, setVinylCondition, setProducers, setMusicReview,
    setMangaAuthors, setMangaArtists, setVolumeCovers, setMangaDescription, setPubStatus, setReadingStatus, setChaptersRead, setTotalChapters, setVolumesRead, setTotalVolumesM, setStartDate,
    setMangaSource, setMagazine, setMangaReview, setHasChapters, setChapters, setMediaOwnership, setDiscCount, setMangadexId,
    setStudios, setAnimeFormat, setAiringStatus, setAiringDay, setWatchStatus, setEpisodesWatched, setTotalEpisodes, setAnimeDescription,
    setSeason, setSeasonYear, setDemographic, setAlternativeTitles, setAnimeSource, setEpisodeDuration, setAiredFrom, setAiredTo, setAgeRating,
    setFavoriteEpisode, setFavoriteEpisodeNote, setDroppedAtEpisode, setDroppedReason, setHasEpisodes, setEpisodes, setAnimeReview, setRewatches, setRelatedItems, setRecommendedItems,
    setSeriesStatus, setSeriesFormat, setSeriesDescription, setShowrunners, setWriters, setNetwork, setCountry, setLanguage, setContentRating, setHasSeasons, setSeasons, setSeriesReview,
    setUnitCount, setStartYear, setEndYear, setUnits,
    setDirectors, setCast, setProductionCompanies, setDistributors, setMovieDescription, setMovieSource, setMovieReview, setWatchedWhere, setMovieBanner, setTimesWatched,
    setBookStatus, setBookFormat, setBookSource, setPagesRead, setTotalPages, setPublisher, setSaga, setSagaIndex, setIsbn, setTranslator, setBookReview,
    setVisualNovelStatus, setVnLength, setVnLengthHours, setVnEngine, setVnOriginalLanguage, setVnLanguages, setVnAliases, setVnCharacters, setVnStaff, setVnScreenshots, setVnCovers, setVnEditions, setVnPublishers, setVnCommunityRating, setVnDevStatus, setVnDescription, setVnReview, setVndbId, setNsfw,
  }), [])

  const resetForm = () => {
    resetFormImpl(formSetters)
    setLibraryCustomValues({})
    setPlaythroughs([]); setVnEndings([])
    setStoreLinks([]); setPurchases([]); setDeckCompat(undefined); setProtonRating(undefined)
    setViewings([]); setBookHighlights([])
    setBookmarkChapter(''); setBookmarkNote(''); setListeningNote('')
    setSuggestedTags([])
  }

  const resetListControls = () => { setSearch(''); setFilterTags([]); setFilterStatus([]); setStatusFilter(null); setFilterPlatforms([]); setFilterGenres([]) }

  const handleAddArtist = (name: string) => {
    setMusicArtists((prev) => [...prev, { id: crypto.randomUUID(), name, createdAt: Date.now() }])
  }

  const handleDeleteArtist = (id: string) => {
    askConfirm(t('Delete this artist? Your songs/albums stay, only the artist entry is removed.'), () => {
      const artist = musicArtists.find((a) => a.id === id)
      if (artist) {
        deleteAssetFile(artist.photo)
        deleteAssetFile(artist.bannerImage)
      }
      setMusicArtists((prev) => prev.filter((a) => a.id !== id))
      if (viewingArtist?.id === id) setViewingArtist(null)
    })
  }

  const openArtistEditPanel = (a: MusicArtist) => {
    setEditingArtistId(a.id)
    setArtistNameField(a.name)
    setArtistPhotoField(a.photo ?? '')
    setArtistBannerField(a.bannerImage ?? '')
    setArtistOrigin(a.origin ?? '')
    setArtistBandStatus(a.bandStatus ?? '')
    setArtistGenres(a.genres ?? [])
    setArtistActiveFrom(a.activeFrom ?? '')
    setArtistActiveTo(a.activeTo ?? '')
    setArtistLabels(a.labels ?? [])
    setArtistMembers(a.members ?? [])
    setArtistConcerts(a.concerts ?? [])
    setArtistEditorTab('overview')
    setArtistPanelOpen(true)
  }

  const closeArtistPanel = () => {
    setArtistPanelOpen(false)
    setEditingArtistId(null)
  }

  const handleArtistPhotoFile  = pickImageToDataUrl(setArtistPhotoField)
  const handleArtistBannerFile = pickImageToDataUrl(setArtistBannerField)

  const handleSaveArtistEdit = async () => {
    if (!artistNameField.trim() || !editingArtistId) return
    const persistArtistImg = async (val: string, kind: 'photo' | 'banner'): Promise<string | undefined> => {
      const trimmed = val.trim()
      if (!trimmed) return undefined
      if (!trimmed.startsWith('data:')) return trimmed
      const rel = await window.ipcRenderer.invoke('image:save', 'artists', 'photo', trimmed, assetBasename(artistNameField.trim(), kind))
      return typeof rel === 'string' ? rel : trimmed
    }
    const photo = await persistArtistImg(artistPhotoField, 'photo')
    const bannerImage = await persistArtistImg(artistBannerField, 'banner')
    const cleanMembers = artistMembers
      .filter((m) => m.name.trim())
      .map((m) => ({ ...m, name: m.name.trim(), roles: m.roles.filter((r) => r.trim()) }))
    const updated: Partial<MusicArtist> = {
      name: artistNameField.trim(), photo, bannerImage,
      origin: artistOrigin.trim() || undefined,
      bandStatus: artistBandStatus || undefined,
      genres: artistGenres.length > 0 ? artistGenres : undefined,
      activeFrom: artistActiveFrom.trim() || undefined,
      activeTo: artistActiveTo.trim() || undefined,
      labels: artistLabels.length > 0 ? artistLabels : undefined,
      members: cleanMembers.length > 0 ? cleanMembers : undefined,
      concerts: artistConcerts.length > 0 ? artistConcerts : undefined,
    }
    // Delete replaced/cleared image files.
    const oldArtist = musicArtists.find((a) => a.id === editingArtistId)
    if (oldArtist) {
      if (isLocalAssetPath(oldArtist.photo) && oldArtist.photo !== photo) deleteAssetFile(oldArtist.photo)
      if (isLocalAssetPath(oldArtist.bannerImage) && oldArtist.bannerImage !== bannerImage) deleteAssetFile(oldArtist.bannerImage)
    }
    setMusicArtists((prev) => prev.map((a) => (a.id === editingArtistId ? { ...a, ...updated } : a)))
    if (viewingArtist && viewingArtist.id === editingArtistId) setViewingArtist({ ...viewingArtist, ...updated })
    closeArtistPanel()
  }

  const closeAllDetailViews = () => {
    setViewing(null); setViewingArtist(null)
  }

  const switchCategory = (id: CategoryId) => {
    const nextSort = sortForLibrary(settings, id)
    setLayout((current) => layoutForLibrary(settings, id, current, activeCategory))
    setActiveCategory(id); setSpecialView('none'); setSubView('items'); setActiveCollectionId(null); resetListControls(); setSortBy(nextSort); closePanel()
    closeAllDetailViews()
    setSettings((s) => ({ ...s, lastCategory: id }))
  }

  // Persists the sort for the active category; non-UI callers bypass this.
  const setSortByPersistent = (v: SortBy) => {
    setSortBy(v)
    if (settings.rememberCategorySort && activeCategory) {
      setSettings((s) => ({ ...s, categorySortModes: { ...(s.categorySortModes ?? {}), [activeCategory]: v } }))
    }
  }

  const applyItemTemplate = (t: ItemTemplate | undefined) => {
    if (!t) return
    if (t.gameStatus !== undefined) setGameStatus(t.gameStatus)
    if (t.watchStatus !== undefined) setWatchStatus(t.watchStatus)
    if (t.seriesStatus !== undefined) setSeriesStatus(t.seriesStatus)
    if (t.mangaStatus !== undefined) setReadingStatus(t.mangaStatus)
    if (t.bookStatus !== undefined) setBookStatus(t.bookStatus)
    if (t.visualNovelStatus !== undefined) setVisualNovelStatus(t.visualNovelStatus)
    if (t.consumed !== undefined) setConsumed(t.consumed)
    if (t.ownership !== undefined) setOwnership(t.ownership)
    if (t.gameSource !== undefined) setGameSource(t.gameSource)
    if (t.tags !== undefined) setTags(t.tags)
    if (t.platforms !== undefined) setPlatforms(t.platforms)
  }

  const captureCurrentTemplate = (): ItemTemplate => {
    // `undefined` = "don't override"; empty arrays / '' are meaningful.
    const t: ItemTemplate = {}
    if (activeCategory === 'videojuegos') {
      t.gameStatus = gameStatus
      t.ownership = ownership
      t.gameSource = gameSource
      t.platforms = platforms
    } else if (activeCategory === 'anime' || activeCategory === 'donghua') {
      t.watchStatus = watchStatus
    } else if (activeCategory === 'series') {
      t.seriesStatus = seriesStatus
    } else if (isMangaLike(activeCategory)) {
      t.mangaStatus = readingStatus
    } else if (activeCategory === 'libros') {
      t.bookStatus = bookStatus
    } else if (activeCategory === 'visual_novels') {
      t.visualNovelStatus = visualNovelStatus
    } else if (activeCategory === 'musica' || activeCategory === 'peliculas') {
      t.consumed = consumed
    }
    t.tags = tags
    return t
  }

  const openAddPanel = () => {
    setEditingId(null); resetForm(); setBasedOnItemId('')
    // Applied after resetForm so template slots override the reset defaults.
    applyItemTemplate(settings.itemTemplates?.[activeCategory])
    setPanelOpen(true)
  }

  const loadItemIntoForm = (item: AnyItem) => {
    loadItemIntoFormImpl(formSetters, item)
    // Fields not covered by FormSetters — wired inline to avoid rippling
    // through every form-related type.
    setBasedOnItemId((item as { basedOnItemId?: string }).basedOnItemId ?? '')
    setLibraryCustomValues(item.libraryCustomFieldValues ?? {})
    setPlaythroughs(item.playthroughs ?? [])
    setVnEndings(item.vnEndings ?? [])
    setStoreLinks(item.storeLinks ?? [])
    setPurchases(item.purchases ?? [])
    setDeckCompat(item.deckCompat)
    setProtonRating(item.protonRating)
    setViewings(item.viewings ?? [])
    setBookHighlights(item.bookHighlights ?? [])
    setBookmarkChapter(item.bookmarkChapter ?? '')
    setBookmarkNote(item.bookmarkNote ?? '')
    setListeningNote(item.listeningNote ?? '')
    setSuggestedTags([])
  }

  // Restore the pre-open scroll position after the list remounts. rAF so
  // it runs after the DOM has repainted at scrollTop 0.
  useEffect(() => {
    const anyOpen = viewing || viewingArtist
    if (anyOpen) return
    if (savedScrollRef.current <= 0) return
    const target = savedScrollRef.current
    let cancelled = false
    requestAnimationFrame(() => {
      if (cancelled) return
      const el = document.querySelector('main.content .content-scroll') as HTMLElement | null
      if (el) el.scrollTop = target
    })
    return () => { cancelled = true }
  }, [viewing, viewingArtist])

  const openEditPanel = (item: AnyItem) => {
    const el = document.querySelector('main.content .content-scroll') as HTMLElement | null
    savedScrollRef.current = el?.scrollTop ?? 0
    // Categories in this set route through DetailModalRouter; others open the editor.
    const HAS_DETAIL_MODAL = new Set([
      'videojuegos', 'musica', 'libros', 'visual_novels', 'peliculas', 'series',
    ])
    if (HAS_DETAIL_MODAL.has(item.categoryId) || isMangaLike(item.categoryId) || isAnimeLikeCategory(item.categoryId)) {
      setViewing(item)
      return
    }
    loadItemIntoForm(item)
    setPanelOpen(true)
  }

  const navigateToItem = (item: AnyItem) => {
    setViewing(null); setViewingArtist(null)
    setActiveCategory(item.categoryId)
    setActiveCollectionId(null)
    setSpecialView('none')
    setSubView('items')
    setTimeout(() => openEditPanel(item), 0)
  }

  const navigateToArtist = (a: MusicArtist) => {
    setViewing(null)
    setActiveCategory('musica')
    setSubView('items')
    setSpecialView('none')
    setViewingArtist(a)
  }

  // === Bulk selection ===
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const clearSelection = () => setSelectedIds(new Set())

  const applyToSelected = (updater: (item: AnyItem) => Partial<AnyItem>) => {
    setItems((all) => all.map((it) => selectedIds.has(it.id) ? { ...it, ...updater(it) } : it))
  }
  const bulkAddTag = (op: 'add' | 'remove', tag: string) => {
    setItems((all) => all.map((it) => {
      if (!selectedIds.has(it.id)) return it
      const cur = new Set(it.tags ?? [])
      if (op === 'add') cur.add(tag)
      else cur.delete(tag)
      const arr = Array.from(cur)
      return { ...it, tags: arr.length ? arr : undefined }
    }))
    setToast(op === 'add' ? t('Tag "{tag}" added to {selectedIds} items', { tag: tag, selectedIds: selectedIds.size }) : t('Tag "{tag}" removed from {selectedIds} items', { tag: tag, selectedIds: selectedIds.size }))
  }
  const bulkAddToGroup = (collectionId: string) => {
    setCollections((all) => all.map((c) => {
      if (c.id !== collectionId) return c
      const merged = Array.from(new Set([...c.itemIds, ...Array.from(selectedIds)]))
      return { ...c, itemIds: merged }
    }))
    setToast(t('Added {selectedIds} items to group', { selectedIds: selectedIds.size }))
  }
  const bulkMoveToLibrary = (targetCategoryId: CategoryId) => {
    const targetLabel = CATEGORIES.find((c) => c.id === targetCategoryId)?.label ?? targetCategoryId
    const count = selectedIds.size
    askConfirm(
      plural(count, 'Move {n} item to {targetLabel}? Category-specific fields (like game platforms or manga chapters) stay on the item so nothing is lost if you move it back later — they just stop showing until then.', 'Move {n} items to {targetLabel}? Category-specific fields (like game platforms or manga chapters) stay on the item so nothing is lost if you move it back later — they just stop showing until then.', { targetLabel: targetLabel }),
      () => {
        const ids = new Set(selectedIds)
        setItems((all) => all.map((it) => ids.has(it.id) ? { ...it, categoryId: targetCategoryId } : it))
        // Groups are per-category; drop moved items from mismatched groups.
        setCollections((all) => all.map((c) => c.categoryId === targetCategoryId ? c : { ...c, itemIds: c.itemIds.filter((id) => !ids.has(id)) }))
        clearSelection()
        setToast(plural(count, 'Moved {n} item to {targetLabel}', 'Moved {n} items to {targetLabel}', { targetLabel: targetLabel }))
      },
    )
  }
  const bulkDelete = () => {
    askConfirm(
      t('Delete {selectedIds} items? This cannot be undone. Group memberships and related-item links will be cleaned up automatically.', { selectedIds: selectedIds.size }),
      () => {
        const ids = new Set(selectedIds)
        setItems((all) => all.filter((it) => !ids.has(it.id)))
        setCollections((all) => all.map((c) => ({ ...c, itemIds: c.itemIds.filter((id) => !ids.has(id)) })))
        clearSelection()
        setToast(t('Deleted {ids} items', { ids: ids.size }))
      },
    )
  }

  type FetchHints = { parentGameTitle?: string; vnRelations?: { vndbId: string; relation: string; title: string }[]; suggestedTags?: string[] }
  type PendingMerge = { patch: Partial<AnyItem>; coverPath?: string; bannerPath?: string; sourceLabel: string; hints?: FetchHints; conflicts: PatchConflict[] }
  const [pendingMerge, setPendingMerge] = useState<PendingMerge | null>(null)

  // A downloaded image the user chose not to use doesn't stay on disk.
  const discardFetchedImage = (path: string | undefined, current: string, saved: string | undefined) => {
    if (path && isLocalAssetPath(path) && path !== current && path !== saved) window.ipcRenderer.invoke('image:delete', path)
  }

  // Everything the source brings is shown first: new fields, fields it
  // would replace and fields that already match (MetadataMergeModal).
  const applyFetchedPatch = (
    patch: Partial<AnyItem>,
    coverPath?: string,
    bannerPath?: string,
    sourceLabel = t('Metadata'),
    hints?: FetchHints,
  ) => {
    const current = buildItemFromForm(editingId ?? 'draft', 0)
    const fields = describePatch(patch, current, activeCategory)
    if (bannerPath) fields.unshift({ key: 'bannerImage', label: t('Banner'), current: bannerImage, incoming: bannerPath, kind: fieldKind(bannerImage, bannerPath) })
    if (coverPath) fields.unshift({ key: 'cover', label: t('Cover'), current: cover, incoming: coverPath, kind: fieldKind(cover, coverPath) })
    if (fields.length === 0) { commitFetchedPatch(patch, coverPath, bannerPath, sourceLabel, hints); return }
    setPendingMerge({ patch, coverPath, bannerPath, sourceLabel, hints, conflicts: fields })
  }

  const resolveMerge = (kept: Set<string> | null) => {
    const m = pendingMerge
    setPendingMerge(null)
    if (!m) return
    const keepCover = !kept || kept.has('cover')
    const keepBanner = !kept || kept.has('bannerImage')
    if (keepCover) discardFetchedImage(m.coverPath, cover, editingItem?.cover)
    if (keepBanner) discardFetchedImage(m.bannerPath, bannerImage, editingItem?.bannerImage)
    if (!kept) return
    commitFetchedPatch(withoutKept(m.patch, kept), keepCover ? undefined : m.coverPath, keepBanner ? undefined : m.bannerPath, m.sourceLabel, m.hints)
  }

  const commitFetchedPatch = (
    patch: Partial<AnyItem>,
    coverPath?: string,
    bannerPath?: string,
    sourceLabel = t('Metadata'),
    hints?: FetchHints,
  ) => {
    // Buffered as chips so nothing overwrites the user's own tag list.
    if (hints?.suggestedTags && hints.suggestedTags.length > 0) {
      const clean = Array.from(new Set(
        hints.suggestedTags.map((t) => t.trim()).filter((t) => t.length > 0),
      ))
      setSuggestedTags((prev) => {
        const existing = new Set(prev)
        const currentTags = new Set(tags.map((t) => t.toLowerCase()))
        for (const t of clean) {
          if (currentTags.has(t.toLowerCase())) continue
          existing.add(t)
        }
        return Array.from(existing)
      })
    }
    applyPatchFieldsToForm(patch, formSetters, { activeCategory })

    // If IGDB reported a parent game, look for it locally and prefill originalWorkId.
    if (hints?.parentGameTitle && activeCategory === 'videojuegos') {
      const t = hints.parentGameTitle.toLowerCase().trim()
      const parent = items.find((i) => i.categoryId === 'videojuegos' && i.id !== editingId && i.title.toLowerCase().trim() === t)
      if (parent) setOriginalWorkId(parent.id)
    }
    let franchiseSiblingCount = 0
    if (patch.franchise && activeCategory === 'videojuegos') {
      franchiseSiblingCount = items.filter((i) => i.categoryId === 'videojuegos' && i.franchise === patch.franchise && i.id !== editingId).length
    }

    // Match VNDB relation slugs against existing items' `vndbId`.
    if (hints?.vnRelations && activeCategory === 'visual_novels') {
      const mapRel = (r: string): RelatedItem['relation'] => {
        const t = r.toLowerCase()
        if (t === 'seq' || t === 'sequel') return 'sequel'
        if (t === 'preq' || t === 'prequel') return 'prequel'
        if (t === 'side' || t === 'ser' || t === 'side_story') return 'side_story'
        if (t === 'alt' || t === 'alternative') return 'alt_version'
        if (t === 'char' || t === 'shares') return 'same_universe'
        if (t === 'fan' || t === 'orig') return 'other'
        return 'other'
      }
      const resolved: RelatedItem[] = []
      for (const hint of hints.vnRelations) {
        const match = items.find((i) => i.vndbId === hint.vndbId && i.id !== editingId)
        if (match) resolved.push({ itemId: match.id, relation: mapRel(hint.relation) })
      }
      if (resolved.length > 0) {
        setRelatedItems((prev) => {
          const seen = new Set(prev.map((r) => r.itemId))
          return [...prev, ...resolved.filter((r) => !seen.has(r.itemId))]
        })
      }
    }
    if (coverPath) {
      // Drop a pending-but-unsaved fetched cover so re-fetching doesn't orphan assets.
      const savedCover = editingItem?.cover
      if (isLocalAssetPath(cover) && cover !== savedCover && cover !== coverPath) {
        window.ipcRenderer.invoke('image:delete', cover)
      }
      setCover(coverPath)
    }
    if (bannerPath) {
      const savedBanner = editingItem?.bannerImage
      if (isLocalAssetPath(bannerImage) && bannerImage !== savedBanner && bannerImage !== bannerPath) {
        window.ipcRenderer.invoke('image:delete', bannerImage)
      }
      setBannerImage(bannerPath)
    }
    const franchiseNote = franchiseSiblingCount > 0
      ? ` ${plural(franchiseSiblingCount, '· joins {n} other game in "{franchise}"', '· joins {n} other games in "{franchise}"', { franchise: patch.franchise })}`
      : ''
    setToast(t('{sourceLabel} data applied{franchiseNote}', { sourceLabel: sourceLabel, franchiseNote: franchiseNote }))
  }

  // Book ISBN quick-lookup: OpenLibrary → cover → applyFetchedPatch.
  useEffect(() => {
    const handler = async (e: Event) => {
      const raw = (e as CustomEvent<string>).detail
      if (!raw || activeCategory !== 'libros') return
      const cleaned = raw.replace(/[^0-9Xx]/g, '')
      if (cleaned.length !== 10 && cleaned.length !== 13) {
        setToast(t('ISBN needs 10 or 13 digits'))
        return
      }
      setToast(t('Looking up ISBN…'))
      try {
        const r = await window.ipcRenderer.invoke('openlibrary:search', `isbn:${cleaned}`) as
          | { ok: true; data: Array<Record<string, unknown>> }
          | { ok: false; error: string }
        if (!r?.ok) { setToast(t('ISBN lookup failed: {error}', { error: r?.error ?? 'unknown' })); return }
        const hit = r.data?.[0]
        if (!hit) { setToast(t('No book found for that ISBN')); return }
        const workKey = hit.key as string | undefined
        const wr = workKey
          ? await window.ipcRenderer.invoke('openlibrary:work', workKey) as { ok: boolean; data?: { description?: string | { value?: string }; subjects?: string[] } }
          : null
        const description = wr?.data?.description
        const descStr = typeof description === 'string' ? description : description?.value
        const authorName = Array.isArray(hit.author_name) ? hit.author_name as string[] : undefined
        const publisher = Array.isArray(hit.publisher) ? (hit.publisher as string[])[0] : undefined
        const totalPages = typeof hit.number_of_pages_median === 'number' ? String(hit.number_of_pages_median) : undefined
        const releaseDate = typeof hit.first_publish_year === 'number' ? `${hit.first_publish_year}-01-01` : undefined
        const coverId = typeof hit.cover_i === 'number' ? hit.cover_i as number : undefined
        const coverUrl = coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : null
        const coverPath = coverUrl
          ? await downloadImageAsset(coverUrl, 'libros', 'cover', assetBasename(String(hit.title ?? cleaned), 'cover')) as string | null
          : null
        applyFetchedPatch(
          {
            title: hit.title as string,
            authors: authorName,
            publisher,
            totalPages,
            releaseDate,
            description: descStr,
            isbn: cleaned,
          } as Partial<AnyItem>,
          coverPath || undefined,
          undefined,
          'ISBN lookup',
        )
      } catch (err) {
        setToast(t('ISBN lookup failed: {message}', { message: (err as Error).message }))
      }
    }
    window.addEventListener('omnio-book-isbn-lookup', handler as EventListener)
    return () => window.removeEventListener('omnio-book-isbn-lookup', handler as EventListener)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory])

  const openEditFromModal = () => {
    if (!viewing) return
    loadItemIntoForm(viewing)
    setPanelOpen(true)
  }

  const closePanel = ({ afterSave = false }: { afterSave?: boolean } = {}) => {
    // Unlink assets fetched during the session but never saved.
    // afterSave=true skips this — handleSave already ran the cleanup and
    // the editingItem here would still be stale from React's batch.
    if (!afterSave && editingId && editingItem) {
      const orphanCandidates: (string | undefined)[] = [
        cover !== editingItem.cover ? cover : undefined,
        bannerImage !== editingItem.bannerImage ? bannerImage : undefined,
        logoImage !== editingItem.logoImage ? logoImage : undefined,
        movieBanner !== editingItem.bannerImage2 ? movieBanner : undefined,
      ]
      const savedBundleCovers = new Set((editingItem.bundleContents ?? []).map((b) => b.cover).filter(Boolean) as string[])
      for (const b of bundleContents) {
        if (b.cover && !savedBundleCovers.has(b.cover)) orphanCandidates.push(b.cover)
      }
      for (const c of orphanCandidates) {
        if (isLocalAssetPath(c)) window.ipcRenderer.invoke('image:delete', c)
      }
    } else if (!afterSave && !editingId) {
      // Add + cancel: nothing persisted, so every form asset is transient.
      for (const c of [cover, bannerImage, logoImage, movieBanner]) {
        if (isLocalAssetPath(c)) window.ipcRenderer.invoke('image:delete', c)
      }
      for (const b of bundleContents) {
        if (isLocalAssetPath(b.cover)) window.ipcRenderer.invoke('image:delete', b.cover)
      }
    }
    setPanelOpen(false); setEditingId(null); resetForm()
  }

  const previewItem = useMemo<Item>(() => ({
    id: editingId || 'preview',
    categoryId: activeCategory,
    title: title || t('Untitled'),
    cover,
    notes: description,
    tags,
    rating: rating || undefined,
    createdAt: editingItem?.createdAt || Date.now(),
    gameStatus: gameStatus || undefined,
    playTime: playTime || undefined,
    devs: devs.length > 0 ? devs : undefined,
    publishers: publishers.length > 0 ? publishers : undefined,
    platforms: platforms.length > 0 ? platforms : undefined,
    genres: genres.length > 0 ? genres : undefined,
    bannerImage: bannerImage || undefined,
    logoImage: logoImage || undefined,
    artist: artist || undefined,
    musicType: musicType || undefined,
    releaseYear: releaseYear || undefined,
    releaseDate: releaseDate || undefined,
    consumed: consumed || undefined,
    mangaStatus: readingStatus || undefined,
    chaptersRead: chaptersRead || undefined,
    chaptersTotal: totalChapters || undefined,
    watchStatus: watchStatus || undefined,
    episodesWatched: episodesWatched || undefined,
    episodesTotal: totalEpisodes || undefined,
    seriesStatus: seriesStatus || undefined,
    bookStatus: bookStatus || undefined,
    visualNovelStatus: visualNovelStatus || undefined,
    customStatus: customStatus || undefined,
  } as Item), [
    editingId, editingItem, activeCategory, title, cover, description, tags, rating, customStatus, bookStatus, visualNovelStatus,
    gameStatus, playTime, devs, publishers, platforms, genres, bannerImage, logoImage,
    artist, musicType, releaseYear, releaseDate, consumed, readingStatus,
    chaptersRead, totalChapters, watchStatus, episodesWatched, totalEpisodes, seriesStatus,
  ])

  const handleCoverFile  = pickImageToDataUrl(setCover)
  const handleBannerFile = pickImageToDataUrl(setBannerImage)
  const handleLogoFile   = pickImageToDataUrl(setLogoImage)

  const buildItemFromForm = (id: string, createdAt: number): AnyItem => buildItemFromFormImpl(id, createdAt, {
    activeCategory,
    title, cover, notes, tags, rating, finishedAt, customStatus, customFields,
    devs, publishers, achievementsUnlocked, achievementsTotal, releaseDate,
    bannerImage, logoImage, description, platforms, ownership, gameStatus,
    playTime, hasDlc, dlcList, hasAddons, addonsList, isBundle, bundleContents,
    saveFiles, achievementsList, screenshots, pcgwPage, exePath, gameSource, altCovers,
    originalWorkId, gameReview, hasSpoilers, franchise,
    releaseYear, duration, consumed, artist, musicType, genres, label,
    partOfAlbum, partOfAlbumId, hasTracks, tracks, singleCovers, editions,
    musicSource, vinylCondition, producers, musicReview,
    mangaAuthors, mangaArtists, volumeCovers, mangaDescription, pubStatus,
    readingStatus, chaptersRead, totalChapters, volumesRead, totalVolumesM,
    startDate, mangaSource, magazine, mangaReview, hasChapters, chapters,
    mediaOwnership, discCount, mangadexId,
    studios, animeFormat, airingStatus, airingDay, watchStatus,
    episodesWatched, totalEpisodes, animeDescription, season, seasonYear,
    demographic, alternativeTitles, animeSource, episodeDuration, airedFrom,
    airedTo, ageRating, favoriteEpisode, favoriteEpisodeNote, droppedAtEpisode,
    droppedReason, hasEpisodes, episodes, animeReview,
    rewatches, relatedItems, recommendedItems,
    seriesStatus, seriesFormat, seriesDescription, showrunners, writers,
    network, country, language, contentRating, hasSeasons, seasons,
    seriesReview, unitCount, startYear, endYear, units,
    directors, cast, productionCompanies, distributors, movieDescription,
    movieSource, movieReview, watchedWhere, movieBanner, timesWatched,
    bookStatus, bookFormat, bookSource, pagesRead, totalPages, publisher,
    saga, sagaIndex, isbn, translator, bookReview, chapterNotes,
    visualNovelStatus, vnLength, vnLengthHours, vnEngine, vnOriginalLanguage,
    vnLanguages, vnAliases, vnCharacters, vnStaff, vnScreenshots, vnCovers,
    vnEditions, vnPublishers, vnCommunityRating, vnDevStatus, vnDescription,
    vnReview, vndbId, nsfw,
  })
  // Saves an uploaded image (data URL) as an asset file through the backend.
  const saveImageFile: SaveImage = async (categoryId, kind, dataUrl, basename) => {
    const rel = await window.ipcRenderer.invoke('image:save', categoryId, kind, dataUrl, basename)
    return typeof rel === 'string' ? rel : null
  }


  const deleteAssetFile = (rel: string | undefined | null) => {
    if (isLocalAssetPath(rel)) window.ipcRenderer.invoke('image:delete', rel)
  }


  const handleSave = async () => {
    if (!title.trim()) return
    // basedOnItemId lives on BaseItem but the form scaffolding is per-category.
    const withBasedOn = (it: AnyItem): AnyItem =>
      basedOnItemId ? ({ ...it, basedOnItemId } as AnyItem) : ({ ...it, basedOnItemId: undefined } as AnyItem)
    const withPlaythroughs = (it: AnyItem): AnyItem => {
      if (it.categoryId !== 'videojuegos') return it
      if (playthroughs.length === 0) {
        const { playthroughs: _drop, ...rest } = it
        void _drop
        return rest as AnyItem
      }
      return { ...it, playthroughs }
    }
    const withVnEndings = (it: AnyItem): AnyItem => {
      if (it.categoryId !== 'visual_novels') return it
      if (vnEndings.length === 0) {
        const { vnEndings: _drop, ...rest } = it
        void _drop
        return rest as AnyItem
      }
      return { ...it, vnEndings }
    }
    const withGamePolish = (it: AnyItem): AnyItem => {
      if (it.categoryId !== 'videojuegos') return it
      const {
        storeLinks: _s, purchases: _p, deckCompat: _d, protonRating: _r,
        ...rest
      } = it
      void _s; void _p; void _d; void _r
      const next = { ...rest } as AnyItem
      if (storeLinks.length > 0) next.storeLinks = storeLinks
      if (purchases.length > 0) next.purchases = purchases
      if (deckCompat) next.deckCompat = deckCompat
      if (protonRating) next.protonRating = protonRating
      return next
    }
    const withEfinishPolish = (it: AnyItem): AnyItem => {
      let next = it
      if (it.categoryId === 'peliculas') {
        const { viewings: _v, ...rest } = next
        void _v
        next = viewings.length > 0 ? { ...rest, viewings } as AnyItem : rest as AnyItem
      }
      if (it.categoryId === 'libros') {
        const { bookHighlights: _h, ...rest } = next
        void _h
        next = bookHighlights.length > 0 ? { ...rest, bookHighlights } as AnyItem : rest as AnyItem
      }
      if (it.categoryId === 'manga' || it.categoryId === 'manhwa' || it.categoryId === 'manhua' || it.categoryId === 'comics_west') {
        const { bookmarkChapter: _c, bookmarkNote: _n, ...rest } = next
        void _c; void _n
        const patched = { ...rest } as AnyItem
        if (bookmarkChapter.trim()) patched.bookmarkChapter = bookmarkChapter.trim()
        if (bookmarkNote.trim()) patched.bookmarkNote = bookmarkNote.trim()
        next = patched
      }
      if (it.categoryId === 'musica') {
        const { listeningNote: _l, ...rest } = next
        void _l
        next = listeningNote.trim() ? { ...rest, listeningNote: listeningNote.trim() } as AnyItem : rest as AnyItem
      }
      return next
    }
    const withLibraryCustom = (it: AnyItem): AnyItem => {
      const cleaned: Record<string, string | number | boolean | null> = {}
      let has = false
      for (const [k, v] of Object.entries(libraryCustomValues)) {
        if (v === null || v === '' || v === undefined) continue
        cleaned[k] = v
        has = true
      }
      if (!has) {
        const { libraryCustomFieldValues: _drop, ...rest } = it
        void _drop
        return rest as AnyItem
      }
      return { ...it, libraryCustomFieldValues: cleaned }
    }
    const autoStatusOpts = {
      enabled: settings.autoStatusOnRate !== false,
      autoFinishedAt: settings.autoFinishedAtOnComplete !== false,
    }
    if (editingId) {
      const oldItem = items.find((it) => it.id === editingId)
      const createdAt = oldItem?.createdAt ?? Date.now()
      const built = withSidecarFields(oldItem, withEfinishPolish(withGamePolish(withVnEndings(withPlaythroughs(withLibraryCustom(withBasedOn(buildItemFromForm(editingId, createdAt))))))))
      const withAuto = applyAutoStatus(oldItem ?? null, built, autoStatusOpts)
      const updated = await persistItemImages(withAuto, saveImageFile)
      findOrphanedItemAssets(oldItem, updated).forEach(deleteAssetFile)
      setItems((prev) => prev.map((it) => (it.id === editingId ? updated : it)))
      if (viewing && viewing.id === editingId) setViewing(updated)
    } else {
      const built = withEfinishPolish(withGamePolish(withVnEndings(withPlaythroughs(withLibraryCustom(withBasedOn(buildItemFromForm(crypto.randomUUID(), Date.now())))))))
      const withAuto = applyAutoStatus(null, built, autoStatusOpts)
      const created = await persistItemImages(withAuto, saveImageFile)
      setItems((prev) => [...prev, created])
    }
    setToast(t('Saved'))
    closePanel({ afterSave: true })
  }

  // Ctrl/Cmd+S saves whichever editor is open, like the plugin editors.
  useEffect(() => {
    if (!panelOpen && !artistPanelOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 's') return
      e.preventDefault()
      if (artistPanelOpen) void handleSaveArtistEdit()
      else void handleSave()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const performDelete = (item: AnyItem) => {
    deleteAssetFile(item.cover)
    deleteAssetFile(item.bannerImage)
    deleteAssetFile(item.bannerImage2)
    deleteAssetFile(item.logoImage)
    ;(item.volumeCovers ?? []).forEach((v) => deleteAssetFile(v.cover))
    ;(item.singleCovers ?? []).forEach((s) => deleteAssetFile(s.cover))
    ;(item.editions ?? []).forEach((e) => deleteAssetFile(e.cover))
    ;(item.vnCovers ?? []).forEach((c) => deleteAssetFile(c.path))
    ;(item.vnScreenshots ?? []).forEach((s) => deleteAssetFile(s.path))
    ;(item.vnCharacters ?? []).forEach((c) => deleteAssetFile(c.image))
    setItems((prev) => prev.filter((i) => i.id !== item.id))
    setCollections((prev) => prev.map((c) => ({ ...c, itemIds: c.itemIds.filter((id) => id !== item.id) })))
    if (editingId === item.id) closePanel()
    if (viewing && viewing.id === item.id) setViewing(null)
  }

  const handleDelete = (item: AnyItem) => {
    if (settings.confirmDelete) askConfirm(t('Delete "{title}"? This can\'t be undone.', { title: item.title }), () => performDelete(item), true)
    else performDelete(item)
  }

  const toggleItemFavorite = (item: AnyItem) => {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, favorite: !i.favorite } : i)))
  }

  const handleDeleteFromPanel = () => { if (editingItem) handleDelete(editingItem) }

  const addFromAniList = async (m: AniListMedia) => {
    const categoryId = activeCategory === 'donghua' ? 'donghua' : 'anime'
    const title = aniListTitle(m)
    const coverUrl = aniListCover(m)
    const cover = coverUrl ? await downloadImageAsset(coverUrl, categoryId, 'cover', assetBasename(title, 'cover')) : null
    const next = m.nextAiringEpisode
    const item = {
      ...aniListAnimePatch(m),
      id: crypto.randomUUID(),
      categoryId,
      title,
      createdAt: Date.now(),
      watchStatus: 'plan_to_watch',
      cover: cover ?? undefined,
      anilistCheckedAt: Date.now(),
      nextAiring: next ? { episode: next.episode, airingAt: next.airingAt, checkedAt: Date.now() } : undefined,
      airingDay: next ? weekdayOfTimestamp(next.airingAt) : undefined,
    } as AnyItem
    setItems((prev) => [...prev, item])
    setToast(t('Added "{title}" to {value}', { title: title, value: categoryId === 'donghua' ? t('Donghua') : t('Anime') }))
  }

  const togglePinned = (item: AnyItem) => {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, pinnedAt: i.pinnedAt ? undefined : Date.now() } as AnyItem : i)))
    setToast(item.pinnedAt ? t('Unpinned "{title}"', { title: item.title }) : t('Pinned "{title}" to Home', { title: item.title }))
  }

  const buildCardMenu = (item: AnyItem): CardMenuAction[] => {
    const dup = () => {
      const copy: AnyItem = { ...item, id: crypto.randomUUID(), title: t('{title} (Copy)', { title: item.title }), createdAt: Date.now() }
      setItems((prev) => [...prev, copy])
      setToast(t('Duplicated as "{title}"', { title: copy.title }))
    }
    return [
      { label: t('Open'), onClick: () => openEditPanel(item) },
      { label: t('Edit'), onClick: () => { openEditPanel(item); setTimeout(() => loadItemIntoForm(item), 0); setPanelOpen(true) } },
      { label: t('Duplicate'), onClick: dup },
      { label: t('Export as JSON…'), onClick: () => void saveExportInApp(
        JSON.stringify(item, null, 2),
        item.title.replace(/[/\\:*?"<>|\r\n]+/g, '_').replace(/\s+/g, ' ').trim() || 'item',
        'json',
        'JSON',
      ) },
      { label: t('Share an image…'), onClick: () => setShareImageFor({ item }) },
      { label: t('Export as HTML…'), onClick: async () => {
        const dir = await pickFolder(t('Choose where to export the item'), settings.lastExportFolder)
        if (!dir) return
        const artistsForItem = item.categoryId === 'musica' ? musicArtists : []
        const html = buildStaticSiteHtml([item], artistsForItem, item.title)
        const r = await window.ipcRenderer.invoke('export:site', dir, html, buildRssFeed([item], item.title).xml)
        if (r?.ok) { setToast(t('Exported to {path}', { path: r.path })); setSettings((s) => ({ ...s, lastExportFolder: dir })) }
        else setToast(t('Export failed: {error}', { error: r?.error ?? 'unknown' }))
      } },
      { divider: true, label: '', onClick: () => {} },
      { label: item.pinnedAt ? t('Unpin from Home') : t('Pin to Home'), onClick: () => togglePinned(item) },
      { label: t('Move to library…'), onClick: () => setLibraryPickerFor(item) },
      { label: t('Add to playlist…'), onClick: () => setPlaylistPickerFor(item) },
      { divider: true, label: '', onClick: () => {} },
      { label: t('Delete…'), danger: true, onClick: () => handleDelete(item) },
    ]
  }

  const handleDuplicate = () => {
    if (!viewing) return
    const copy: AnyItem = { ...viewing, id: crypto.randomUUID(), title: t('{title} (Copy)', { title: viewing.title }), createdAt: Date.now() }
    setItems((prev) => [...prev, copy])
    setViewing(null)
    loadItemIntoForm(copy)
    setPanelOpen(true)
  }

  const handleCreateCollection = (name: string) => {
    const newCol: Collection = { id: crypto.randomUUID(), name, categoryId: activeCategory, itemIds: [], createdAt: Date.now() }
    setCollections((prev) => [...prev, newCol])
  }

  const handleDeleteCollection = (id: string) => {
    askConfirm(t('Delete this group? Items stay, they just stop being grouped.'), () => {
      const target = collections.find((c) => c.id === id)
      if (target) deleteAssetFile(target.cover)
      setCollections((prev) => prev.filter((c) => c.id !== id))
      if (activeCollectionId === id) setActiveCollectionId(null)
    })
  }

  const openCollectionEditModal = (c: Collection) => {
    setEditingCollectionId(c.id)
    setCollectionNameField(c.name)
    setCollectionCoverField(c.cover ?? '')
  }

  const closeCollectionEditModal = () => {
    setEditingCollectionId(null)
    setCollectionNameField('')
    setCollectionCoverField('')
  }

  const handleCollectionCoverFile = pickImageToDataUrl(setCollectionCoverField)

  const handleSaveCollectionEdit = async () => {
    if (!collectionNameField.trim() || !editingCollectionId) return
    const trimmedCover = collectionCoverField.trim()
    let cover: string | undefined
    if (!trimmedCover) cover = undefined
    else if (trimmedCover.startsWith('data:')) {
      const rel = await window.ipcRenderer.invoke('image:save', 'groups', 'cover', trimmedCover, assetBasename(collectionNameField.trim(), 'cover'))
      cover = typeof rel === 'string' ? rel : trimmedCover
    } else cover = trimmedCover
    const oldCollection = collections.find((c) => c.id === editingCollectionId)
    if (oldCollection && isLocalAssetPath(oldCollection.cover) && oldCollection.cover !== cover) {
      deleteAssetFile(oldCollection.cover)
    }
    setCollections((prev) => prev.map((c) => (c.id === editingCollectionId ? { ...c, name: collectionNameField.trim(), cover } : c)))
    closeCollectionEditModal()
  }

  const handleToggleItemInCollection = (collectionId: string, itemId: string) => {
    setCollections((prev) => prev.map((c) => c.id === collectionId
      ? { ...c, itemIds: c.itemIds.includes(itemId) ? c.itemIds.filter((x) => x !== itemId) : [...c.itemIds, itemId] }
      : c))
  }

  const handleReorder = (draggedId: string, targetId: string) => {
    if (!activeCollectionId || draggedId === targetId) return
    setCollections((prev) => prev.map((c) => {
      if (c.id !== activeCollectionId) return c
      const ids = [...c.itemIds]
      const from = ids.indexOf(draggedId)
      const to = ids.indexOf(targetId)
      if (from === -1 || to === -1) return c
      ids.splice(from, 1)
      ids.splice(to, 0, draggedId)
      return { ...c, itemIds: ids }
    }))
  }

  const handleReorderCategory = (draggedId: string, targetId: string) => {
    if (draggedId === targetId) return
    setCustomOrders((prev) => {
      const base = prev[activeCategory] && prev[activeCategory].length > 0 ? prev[activeCategory] : itemsInCategory.map((i) => i.id)
      const ids = [...base]
      if (!ids.includes(draggedId)) ids.push(draggedId)
      if (!ids.includes(targetId)) ids.push(targetId)
      const from = ids.indexOf(draggedId)
      const to = ids.indexOf(targetId)
      ids.splice(from, 1)
      ids.splice(to, 0, draggedId)
      return { ...prev, [activeCategory]: ids }
    })
  }

  const backupJson = () => JSON.stringify({ items, collections, settings, artists: musicArtists, customOrders }, null, 2)
  const handleExportEncrypted = () => {
    setBackupPassword({
      mode: 'set',
      onSubmit: async (password) => {
        setBackupPassword(null)
        const { encryptBackup } = await import('./utils/backupCrypto')
        const sealed = await encryptBackup(backupJson(), password)
        await saveExportInApp(sealed, `omnio-backup-${new Date().toISOString().slice(0, 10)}.encrypted`, 'json', t('Encrypted backup'))
        return null
      },
    })
  }
  // Asks before replacing everything with a backup's contents.
  const applyBackup = (parsed: { items?: AnyItem[]; collections?: Collection[]; settings?: typeof settings; artists?: MusicArtist[]; customOrders?: typeof customOrders }) => {
    askConfirm(t('This replaces all current data with the imported file. Continue?'), () => {
      if (parsed.items) setItems(parsed.items)
      if (parsed.collections) setCollections(parsed.collections)
      if (parsed.settings) setSettings(parsed.settings)
      if (parsed.artists) setMusicArtists(parsed.artists)
      if (parsed.customOrders) setCustomOrders(parsed.customOrders)
    })
  }
  // Plain backups go straight to the confirmation; encrypted ones ask for their password first.
  const restoreBackupText = async (text: string) => {
    let parsed: unknown
    try { parsed = JSON.parse(text) } catch { setAlertMsg(t('That file is not a valid Omnio backup.')); return }
    const { isEncryptedBackup, decryptBackup, WrongPasswordError } = await import('./utils/backupCrypto')
    if (!isEncryptedBackup(parsed)) { applyBackup(parsed as Parameters<typeof applyBackup>[0]); return }
    setBackupPassword({
      mode: 'enter',
      onSubmit: async (password) => {
        try {
          const inner = JSON.parse(await decryptBackup(parsed, password))
          setBackupPassword(null)
          applyBackup(inner)
          return null
        } catch (e) {
          return e instanceof WrongPasswordError ? t('That password doesn\'t open this backup.') : t('That file is not a valid Omnio backup.')
        }
      },
    })
  }

  const handleExport = () => {
    const data = backupJson()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `omnio-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportBackup = async () => {
    const path = await pickOpenFile(t('Choose an Omnio backup'), 'json', settings.lastExportFolder)
    if (!path) return
    const r = await invoke('fs:read-text-file', path)
    if (!r.ok) { setAlertMsg(t('Could not read that file — {error}', { error: r.error })); return }
    await restoreBackupText(r.text)
  }
  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    // Legacy OS-input fallback for the hidden <input>; new callers use handleImportBackup.
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => { void restoreBackupText(reader.result as string) }
    reader.readAsText(file)
    e.target.value = ''
  }

  // Opens one of the dialogs listed in app/tools.ts.
  const openTool = (id: ToolId) => {
    const openers: Record<ToolId, (open: boolean) => void> = {
      audit: setAuditOpen,
      backloggd: setBackloggdOpen,
      brokenAssets: setBrokenAssetsOpen,
      coverWall: setCoverWallOpen,
      catalogPdf: setCatalogPdfOpen,
      shareImage: (open) => setShareImageFor(open ? { item: null } : null),
      discographyChecker: setDiscographyCheckerOpen,
      discogsImport: setDiscogsImportOpen,
      dup: setDupOpen,
      genericImport: setGenericImportOpen,
      genreNormalizer: setGenreNormalizerOpen,
      highlightsImport: setHighlightsImportOpen,
      imageGuide: setImageGuideOpen,
      imdb: setImdbOpen,
      installScan: setInstallScanOpen,
      lastFm: setLastFmOpen,
      lastfmImport: setLastfmImportOpen,
      letterboxd: setLetterboxdOpen,
      mal: setMalOpen,
      musicScan: setMusicScanOpen,
      roleNormalizer: setRoleNormalizerOpen,
      rym: setRymOpen,
      serializd: setSerializdOpen,
      spotify: setSpotifyOpen,
      steam: setSteamOpen,
      storyGraph: setStoryGraphOpen,
      tagHierarchy: setTagHierarchyOpen,
      traktImport: setTraktImportOpen,
      appsImport: setAppsImportOpen,
      vndbImport: setVndbImportOpen,
      wrapped: setWrappedOpen,
    }
    openers[id](true)
  }
  const handleWipeAll = () => {
    askConfirm(t('This permanently deletes ALL items and groups in every category. This cannot be undone.'), () => {
      setItems([])
      setCollections([])
    })
  }

  // Kanban / Timeline / Diary need a real item list — artist/group views degrade to classic.
  const supportsExtendedViews = subView === 'items' && !viewingArtist && !activeCollectionId
  const VIEW_OPTIONS: { value: Layout; icon: React.ReactNode; label: string; extended?: boolean }[] = [
    { value: 'list',     icon: <ListIcon />, label: t('List') },
    { value: 'grid',     icon: <GridIcon />, label: t('Grid') },
    { value: 'compact',  icon: <CompactIcon />, label: t('Compact') },
    { value: 'kanban',   icon: <KanbanIcon />, label: t('Kanban'),   extended: true },
    { value: 'timeline', icon: <TimelineIcon />, label: t('Timeline'), extended: true },
    { value: 'diary',    icon: <PencilIcon />, label: t('Diary'),    extended: true },
  ]
  const cardSizeControl: CardSizeControl = {
    value: cardSizeDraft ?? cardSizeOf(settings),
    preview: setCardSizeDraft,
    commit: (px) => { setCardSizeDraft(null); if (px !== settings.cardSize) setSettings((s) => ({ ...s, cardSize: px })) },
  }
  const availableViews = VIEW_OPTIONS.filter((o) => !o.extended || supportsExtendedViews)
  const exportShown = (kind: 'csv' | 'json') => {
    if (visibleItems.length === 0) return
    const activeList = activeSmartListId ? smartLists.find((l) => l.id === activeSmartListId) : null
    const stem = activeList ? `omnio-${activeList.name.replace(/\s+/g, '-')}` : `omnio-${activeCategory}`
    if (kind === 'csv') void saveExportInApp(buildSingleCsv(visibleItems as Item[]), stem, 'csv', 'CSV')
    else void saveExportInApp(JSON.stringify(visibleItems, null, 2), stem, 'json', 'JSON')
  }
  const backToLibrary = () => setSpecialView('none')
  type PageChip = { key: string; label: string; count: number; active: boolean; onClick: () => void; accent?: boolean }
  // Status segments in the top bar filter the library in place.
  const buildCategoryChips = (): PageChip[] => {
    const options = getUniversalStatusOptions(activeCategory)
    if (options.length === 0) return []
    return [
      { key: 'all', label: t('All'), count: itemsInCategory.length, active: !statusFilter, onClick: () => setStatusFilter(null) },
      ...options.map((o) => ({
        key: o.value, label: o.label,
        count: itemsInCategory.filter((i) => getUniversalStatusValue(i) === o.value).length,
        active: statusFilter === o.value,
        onClick: () => setStatusFilter(statusFilter === o.value ? null : o.value),
      })),
      ...(customStatusMap[activeCategory] ?? []).map((c) => {
        const key = `custom:${c.id}`
        return {
          key, label: c.name,
          count: itemsInCategory.filter((i) => activeCustomStatus(i, customStatusMap)?.id === c.id).length,
          active: statusFilter === key,
          onClick: () => setStatusFilter(statusFilter === key ? null : key),
        }
      }),
    ]
  }
  // Settings → Appearance: open titles beside the library instead of over it.
  const splitOn = !!settings.splitView && !isMobile && specialView === 'none' && !activePluginSlug && !viewingArtist
  type PageCount = { n: number; unit: string }
  const pageMeta: { icon: React.ReactNode; title: string; count?: PageCount; onBack?: () => void; actions?: React.ReactNode; chips?: PageChip[] } | null = (() => {
    // These views publish their own meta through setPluginPageMeta, like a plugin.
    if (SELF_META_VIEWS.has(specialView)) return pluginPageMeta
    // Active plugin publishes its meta via setPageMeta; mirror it here.
    if (activePluginSlug) return pluginPageMeta
    // An open item: back arrow + title; its actions live in the page hero.
    if (viewing && !splitOn) {
      const lib = CATEGORIES.find((c) => c.id === viewing.categoryId)
      return { icon: <CategoryIcon id={viewing.categoryId} />, title: lib?.label ?? viewing.title, onBack: () => setViewing(null) }
    }
    if (specialView === 'stats') {
      const statCats = CATEGORIES.filter((c) => !settings.enabledCategories || settings.enabledCategories.includes(c.id))
      return {
        icon: <InsightsIcon />,
        title: tk('Statistics'),
        actions: (
          <div className="ctl">
            <select className="ctl-select" value={statsCategory} onChange={(e) => setStatsCategory(e.target.value as CategoryId)} aria-label={t('Library')}>
              {statCats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <div className="seg" role="tablist" aria-label={t('Chart type')}>
              <button type="button" className={chartMode === 'pie' ? 'on' : ''} onClick={() => setChartMode('pie')}>{t('◔ Pie')}</button>
              <button type="button" className={chartMode === 'bar' ? 'on' : ''} onClick={() => setChartMode('bar')}>{t('▤ Bar')}</button>
            </div>
          </div>
        ),
      }
    }
    if (specialView === 'libraries') return { icon: <StackIcon />, title: tk('Libraries') }
    if (specialView === 'settings') {
      const section = SETTINGS_SECTIONS.find((s) => s.id === settingsTab)
      if (isMobile && settingsSectionOpen && section) return { icon: section.icon, title: section.label, onBack: () => setSettingsSectionOpen(false) }
      return { icon: <SettingsIcon />, title: tk('Settings') }
    }
    if (viewingArtist && specialView === 'none') {
      const n = musicList.filter((m) => m.artist === viewingArtist.name).length
      return {
        icon: <CategoryIcon id="musica" />,
        title: viewingArtist.name,
        count: { n, unit: n === 1 ? tk('release') : tk('releases') },
        onBack: () => setViewingArtist(null),
        actions: (
          <PageControls
            search={search}
            onSearch={setSearch}
            searchPlaceholder={tk('Search releases')}
            sort={artistSort}
            sortOptions={ARTIST_SORTS}
            onSort={setArtistSort}
            layout={classicLayout}
            layoutOptions={FOLDER_LAYOUTS}
            onLayout={setLayout}
            extra={<button type="button" className="secondary-btn" onClick={() => openArtistEditPanel(viewingArtist)}>✎ {t('Edit')}</button>}
          />
        ),
      }
    }
    if (specialView === 'simulcastBoard') {
      const airing = itemsInCategory.filter((i) => i.airingStatus === 'airing' && airingWeekday(i))
      const browse = <button className="secondary-btn" onClick={() => setSeasonBrowserOpen(true)} title={t('See this season on AniList and add shows')}>{t('Browse season')}</button>
      return { icon: <CategoryIcon id={activeCategory} />, title: tk('This season'), count: { n: airing.length, unit: airing.length === 1 ? tk('show') : tk('shows') }, onBack: backToLibrary, actions: browse }
    }
    const count: PageCount = showFolderListing
      ? { n: categoryCollections.length, unit: categoryCollections.length === 1 ? tk('group') : tk('groups') }
      : { n: visibleItems.length, unit: visibleItems.length === 1 ? tk('item') : tk('items') }
    const isAnimeLike = activeCategory === 'anime' || activeCategory === 'donghua'
    const label = current?.label ?? ''
    // Groups and Artists are sub-pages of the library with a back arrow.
    if (subView !== 'items' && !activeCollectionId) {
      const isGroups = subView === 'groups'
      return {
        icon: isGroups ? <FolderIcon /> : <CategoryIcon id={activeCategory} />,
        title: t('{label} · {t}', { label: label, t: isGroups ? t('Groups') : t('Artists') }),
        count: isGroups ? count : { n: musicArtists.length, unit: musicArtists.length === 1 ? tk('artist') : tk('artists') },
        onBack: () => { setSubView('items'); resetListControls() },
        actions: (
          <PageControls
            search={search}
            onSearch={setSearch}
            searchPlaceholder={isGroups ? tk('Search groups') : tk('Search artists')}
            sort={folderSort}
            sortOptions={FOLDER_SORTS}
            onSort={setFolderSort}
            layout={classicLayout}
            layoutOptions={FOLDER_LAYOUTS}
            onLayout={setLayout}
            create={isGroups
              ? { label: tk('+ New group'), placeholder: tk('Group name'), onCreate: handleCreateCollection }
              : { label: tk('+ Add artist'), placeholder: tk('Artist name'), onCreate: handleAddArtist }}
          />
        ),
      }
    }
    const libActions = (
      <LibraryControls
        search={search}
        onSearch={setSearch}
        searchRef={searchInputRef}
        filters={
          <FiltersDropdown
            availableTags={availableTags}
            filterTags={filterTags}
            onToggleTag={(t) => setFilterTags((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t])}
            showStatus={false}
            filterStatus={filterStatus}
            onToggleStatus={(st) => setFilterStatus((prev) => prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st])}
            showPlatform={isVideojuegos}
            availablePlatforms={availablePlatforms}
            filterPlatforms={filterPlatforms}
            onTogglePlatform={(pl) => setFilterPlatforms((prev) => prev.includes(pl) ? prev.filter((x) => x !== pl) : [...prev, pl])}
            showGenre={activeCategory === 'musica'}
            availableGenres={availableGenres}
            filterGenres={filterGenres}
            onToggleGenre={(g) => setFilterGenres((prev) => prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g])}
            minRating={minRating}
            onSetMinRating={setMinRating}
            onClear={() => { setFilterTags([]); setFilterStatus([]); setFilterPlatforms([]); setFilterGenres([]); setMinRating(0) }}
            tagTree={settings.tagTree}
          />
        }
        sort={sortBy}
        sortOptions={sortOptionsFor(activeCategory, !!activeCollection)}
        onSort={setSortByPersistent}
        groupBy={groupBy}
        groupOptions={GROUP_OPTIONS}
        onGroupBy={setGroupBy}
        groupDisabled={layout === 'kanban' || layout === 'timeline' || layout === 'diary'}
        layout={layout}
        layoutOptions={availableViews.map((o) => ({ value: o.value, label: o.label, icon: o.icon }))}
        onLayout={setLayout}
        cardSize={layout === 'grid' ? cardSizeControl : undefined}
        smartLists={smartLists.filter((l) => l.categoryId === 'all' || l.categoryId === activeCategory)}
        activeSmartListId={activeSmartListId}
        onSmartList={setActiveSmartListId}
        onManageSmartLists={() => setSmartListsModalOpen(true)}
        views={activeCollectionId ? [] : [
          { label: tk('Groups'), icon: <FolderIcon />, onClick: () => { setSubView('groups'); resetListControls() } },
          ...(activeCategory === 'musica' ? [{ label: tk('Artists'), icon: <MusicNoteIcon />, onClick: () => { setSubView('artists'); resetListControls() } }] : []),
        ]}
        deleteMode={deleteMode}
        onToggleDelete={() => setDeleteMode((v) => !v)}
        exportCount={visibleItems.length}
        onExport={exportShown}
        extra={isAnimeLike && !activeCollectionId ? (
          <button
            className="secondary-btn"
            onClick={() => { setSpecialView('simulcastBoard'); closePanel(); closeAllDetailViews() }}
            title={t('Airing anime grouped by weekday')}
          >{t('This season')}</button>
        ) : undefined}
        addLabel={t('+ Add')}
        onAdd={openAddPanel}
      />
    )
    // Chips only render at the library root; groups/artist views suppress them.
    const chips = !activeCollectionId ? buildCategoryChips() : []
    return {
      icon: activeCollectionId ? <FolderIcon /> : <CategoryIcon id={current?.id ?? ''} />,
      title: (activeCollectionId ? activeCollection?.name : label) ?? '',
      count,
      onBack: activeCollectionId ? () => { setActiveCollectionId(null); resetListControls() } : undefined,
      actions: libActions,
      chips: chips.length > 0 ? chips : undefined,
    }
  })()

  // With app-drawn window controls every view keeps a top bar, even one
  // that hasn't published its meta yet, so the controls have a place.
  const customTitleBar = usesCustomTitleBar()
  const navMeta: typeof pageMeta = pageMeta ?? (customTitleBar ? { icon: null, title: '' } : null)
  const goHome = () => { setActivePluginSlug(null); setSpecialView('home'); closePanel(); closeAllDetailViews() }
  // Phone Libraries tab: every library and section, as a screen.
  const openLibrariesTab = () => { setActivePluginSlug(null); setSpecialView('libraries'); closePanel(); closeAllDetailViews() }

  // Android's back gesture asks window.__omnioBack first (MainActivity.kt):
  // close whatever is on top, then step back a page, then go Home. False
  // lets Android send the app to the background.
  const backRef = useRef<() => boolean>(() => false)
  backRef.current = () => {
    const sheet = document.querySelector<HTMLElement>('.mobile-sheet-backdrop')
    if (sheet) { sheet.click(); return true }
    if (searchOpen) { setSearchOpen(false); return true }
    const menu = document.querySelector<HTMLElement>('.pop, .filters-menu, .er-menu')
    if (menu) { menu.click(); return true }
    if (document.querySelector('.modal-overlay, .panel-backdrop, .es-backdrop, .hero-actions .pop, .er-menu')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      return true
    }
    if (navMeta?.onBack) { navMeta.onBack(); return true }
    // On phones, a library or section returns to the Libraries tab first.
    if (isMobile && specialView !== 'home' && specialView !== 'libraries') { openLibrariesTab(); return true }
    if (specialView !== 'home') { goHome(); return true }
    return false
  }
  useEffect(() => {
    const w = window as Window & { __omnioBack?: () => boolean }
    w.__omnioBack = () => backRef.current()
    return () => { delete w.__omnioBack }
  }, [])

  // On phones menus are bottom sheets whose dimmed backdrop belongs to the
  // menu element itself (mobile.css). A tap there counts as a tap outside,
  // which every menu already closes on.
  useEffect(() => {
    if (!isMobile) return
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.matches?.('.pop, .filters-menu')) {
        document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [isMobile])

  // Applied during render so every t() call below already sees it; the
  // keyed body remounts the screens when it changes. Until settings load,
  // the language remembered from the last launch stays in place.
  const uiLanguage: Language = settings.language ?? getLanguage()
  if (loaded) applyUiLanguage(uiLanguage)
  const switchLanguage = (language: Language) => {
    if (language === uiLanguage) return
    setSettings((s) => ({ ...s, language }))
    // Labels built when modules load only change on a fresh start, so the
    // window reloads once the setting is saved.
    window.setTimeout(() => window.location.reload(), 600)
  }

  useCustomCss(settings.customCssEnabled === false ? '' : settings.customCss ?? '')
  useA11y()
  // Read while rendering by calendars and short dates everywhere below.
  setDatePrefs(settings.weekStart, settings.dateFormat)
  const ratingScales = useMemo(() => Object.fromEntries(Object.entries(settings.libraryDefaults ?? {}).filter(([, d]) => d?.rating).map(([id, d]) => [id, d!.rating!])), [settings.libraryDefaults])

  const openSettingsTab = (tab: SettingsTab) => { setSettingsTab(tab); setSettingsSectionOpen(true); setSpecialView('settings'); closePanel(); closeAllDetailViews() }
  const guideSteps = getGuideSteps({
    items,
    homeCustomized: settings.homeWidgets !== undefined,
    autoBackup: !!settings.autoBackupTarget && (settings.autoBackupInterval ?? 'off') !== 'off',
    synced: !!settings.syncRemote?.lastSyncAt,
    mobile: isMobile,
  })
  const guideTitle = items.find((i) => !i.cover) ?? items[0]
  const homeGuide = showGuide(settings.gettingStarted, guideSteps, items.length) ? {
    steps: guideSteps,
    actions: {
      quickAdd: () => setQuickAddOpen(true),
      importList: () => openSettingsTab('data'),
      openTitle: guideTitle ? () => navigateToItem(guideTitle) : undefined,
      openBackups: () => openSettingsTab('data'),
      openSync: () => openSettingsTab('sync'),
    },
    onHide: () => setSettings((s) => ({ ...s, gettingStarted: 'hidden' })),
  } : null
  const libraryView = <LibraryView activeCategory={activeCategory} current={current} settings={settings} setItems={setItems} itemsInCategory={itemsInCategory} visibleItems={visibleItems} musicArtists={musicArtists} musicList={musicList} categoryCollections={categoryCollections} activeCollection={activeCollection} setActiveCollectionId={setActiveCollectionId} showFolderListing={showFolderListing} subView={subView} layout={layout} classicLayout={classicLayout} groupBy={groupBy} sortBy={sortBy} setSortBy={setSortBy} folderSort={folderSort} search={search} deleteMode={deleteMode} selectedIds={selectedIds} progressiveList={progressiveList} openAddPanel={openAddPanel} openTool={openTool} openEditPanel={openEditPanel} resetListControls={resetListControls} handleDelete={handleDelete} toggleItemFavorite={toggleItemFavorite} toggleSelect={toggleSelect} handleReorder={handleReorder} handleReorderCategory={handleReorderCategory} setCtxMenu={setCtxMenu} handleDeleteCollection={handleDeleteCollection} openCollectionEditModal={openCollectionEditModal} setViewingArtist={setViewingArtist} handleDeleteArtist={handleDeleteArtist} />
  const detailView = viewing ? (
    <HiddenFieldsContext.Provider value={hiddenLabels(settings.hiddenFields?.[viewing.categoryId])}>
    <SpoilerContext.Provider value={!!settings.hideSpoilers}>
      <DetailModalRouter
        viewing={viewing}
        items={items}
        collections={collections}
        onClose={() => setViewing(null)}
        onEdit={openEditFromModal}
        onDuplicate={handleDuplicate}
        onSyncAchievements={canSyncAchievements(viewing, settings) ? () => syncAchievements(viewing) : undefined}
        onNavigate={(id) => { const target = items.find((i) => i.id === id); if (target) setViewing(target) }}
        onOpenCrossLibraryFranchise={(name) => setFranchiseTimelineOpen(name)}
        franchiseSections={settings.franchiseSections}
        franchiseViewMode={settings.franchiseViewMode}
        franchiseGraphs={settings.franchiseGraphs}
        tmdbApiKey={settings.tmdbApiKey}
        onAddFromCollection={async (part, collection) => {
          const year = part.releaseDate?.slice(0, 4) || undefined
          const poster = posterUrl(part.posterPath, 'w780')
          const cover = poster ? await downloadImageAsset(poster, 'peliculas', 'cover', assetBasename(part.title, 'cover')) : null
          const movie = {
            id: crypto.randomUUID(),
            categoryId: 'peliculas',
            title: part.title,
            createdAt: Date.now(),
            cover: cover ?? undefined,
            releaseYear: year,
            releaseDate: part.releaseDate || undefined,
            franchise: viewing.franchise ?? collection.name,
            movieDescription: part.overview || undefined,
            consumed: false,
            tags: [],
          } as AnyItem
          setItems((prev) => [...prev, movie])
          setToast(t('Added "{title}"', { title: part.title }))
        }}
        onSaveTrackLyrics={(item, trackId, lyrics) => {
          const updated: AnyItem = { ...item, tracks: (item.tracks ?? []).map((t) => t.id === trackId ? { ...t, lyrics: lyrics.trim() || undefined } : t) }
          setItems((prev) => prev.map((i) => i.id === item.id ? updated : i))
          setViewing(updated)
          setToast(t('Lyrics saved'))
        }}
      />
    </SpoilerContext.Provider>
    </HiddenFieldsContext.Provider>
  ) : null

  return (
    <RatingScaleContext.Provider value={ratingScales}>
    <CustomStatusContext.Provider value={customStatusMap}>
    <Suspense fallback={null}>
    <div
      className="app"
      data-theme={settings.theme}
      data-accent={settings.accent === 'default' ? undefined : settings.accent}
      data-density={settings.density}
      data-motion={settings.motion}
      data-contrast={settings.contrast ?? 'auto'}
      data-blur-adult={settings.blurAdultCovers ? '' : undefined}
      data-layout={isMobile ? 'mobile' : 'sidebar'}
      data-sidebar={settings.sidebarCollapsed ? 'collapsed' : 'expanded'}
      data-card-zoom={cardZoomStep(cardSizeControl.value)}
      style={{ ...cardSizeStyle(cardSizeControl.value), ...(settings.accent === 'custom' ? customAccentVars(settings.accentColor) : {}) }}
      data-titlebar={customTitleBar ? 'custom' : undefined}
    >
      <a className="skip-link" href="#main-content" onClick={(e) => { e.preventDefault(); document.getElementById('main-content')?.focus() }}>{t('Skip to content')}</a>
      {updateInfo && !updateBannerDismissed && (
        <div className="update-banner">
          <span className="update-banner-icon">↗</span>
          <div className="update-banner-body">
            <span className="update-banner-title">{t('Omnio {latest} is available', { latest: updateInfo.latest })}</span>
            <span className="update-banner-sub">
              {t('You\'re on {current}.{value}', { current: updateInfo.current, value: updateInfo.matchedAssetName ? ` ${t('Update from within the app: {matchedAssetName}.', { matchedAssetName: updateInfo.matchedAssetName })}` : t(' Pick the build for your platform on the release page.') })}
            </span>
          </div>
          <div className="update-banner-actions">
            {updateInfo.matchedAssetUrl && (
              <button type="button" className="update-banner-btn primary" onClick={startAssistedDownload}>{t('Update')}</button>
            )}
            <button type="button" className={updateInfo.matchedAssetUrl ? 'update-banner-btn ghost' : 'update-banner-btn primary'} onClick={() => { if (updateInfo.htmlUrl) invoke('updates:open-url', updateInfo.htmlUrl) }}>{t('Release page')}</button>
            <button type="button" className="update-banner-btn ghost" onClick={() => setUpdateBannerDismissed(true)}>{t('Later')}</button>
          </div>
        </div>
      )}
      <div className="body" key={uiLanguage}>
        {/* Phones reach these from the Libraries tab instead. */}
        {!isMobile && (
        <div className="sidebar-slot">
        <Sidebar
          items={items}
          collections={collections}
          enabledCategories={settings.enabledCategories}
          arcadeEnabled={settings.arcadeEnabled}
          arcadeCount={arcadeGames.length}
          gachaEnabled={settings.gachaEnabled}
          gachaCount={new Set(gachaGames.map((g) => g.preset ?? `custom:${g.title.trim().toLowerCase()}`)).size /* games, not accounts: as gacha/accounts.ts groups them */}
          active={
            specialView === 'home' ? { kind: 'home' } :
            specialView === 'calendar' ? { kind: 'special', id: 'calendar' } :
            specialView === 'stats' ? { kind: 'special', id: 'stats' } :
            specialView === 'settings' ? { kind: 'special', id: 'settings' } :
            specialView === 'arcade' ? { kind: 'arcade' } :
            specialView === 'gacha' ? { kind: 'gacha' } :
            specialView === 'playlists' ? { kind: 'special', id: 'playlists' } :
            activePluginSlug ? { kind: 'plugin', slug: activePluginSlug } :
            { kind: 'library', categoryId: activeCategory }
          }
          collapsed={!!settings.sidebarCollapsed}
          onToggleCollapsed={() => setSettings((s) => ({ ...s, sidebarCollapsed: !s.sidebarCollapsed }))}
          onOpenHome={() => { setActivePluginSlug(null); setSpecialView('home'); closePanel(); closeAllDetailViews() }}
          onOpenLibrary={(id) => { setActivePluginSlug(null); switchCategory(id); closePanel(); closeAllDetailViews() }}
          onOpenCalendar={() => { setActivePluginSlug(null); setSpecialView('calendar'); closePanel(); closeAllDetailViews() }}
          onOpenStats={() => { setActivePluginSlug(null); setSpecialView('stats'); closePanel(); closeAllDetailViews() }}
          onOpenSettings={() => { setActivePluginSlug(null); setSpecialView('settings'); closePanel(); closeAllDetailViews() }}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
          onOpenRandomizer={() => setRandomizerOpen(true)}
          onOpenArcade={() => { setSpecialView('arcade'); setActivePluginSlug(null); closePanel(); closeAllDetailViews() }}
          onOpenGacha={() => { setSpecialView('gacha'); setActivePluginSlug(null); closePanel(); closeAllDetailViews() }}
          onOpenPlaylists={() => { setSpecialView('playlists'); setActivePluginSlug(null); closePanel(); closeAllDetailViews() }}
          onDropItemOnLibrary={(itemId, targetCat) => {
            const it = items.find((x) => x.id === itemId)
            if (!it || it.categoryId === targetCat || !isCategoryId(targetCat)) return
            setItems((prev) => prev.map((x) => (x.id === itemId ? { ...x, categoryId: targetCat } as AnyItem : x)))
            const label = CATEGORIES.find((c) => c.id === targetCat)?.label ?? targetCat
            setToast(t('Moved "{title}" to {label}', { title: it.title, label: label }))
          }}
          pluginCounts={pluginCounts}
          visiblePlugins={visiblePlugins}
          onOpenPlugin={(slug) => { setSpecialView('none'); setActivePluginSlug(slug); closePanel(); closeAllDetailViews() }}
        />
        </div>
        )}

        <div className="main-column">
      {navMeta && (
        <nav className="topnav" data-tauri-drag-region>
          <div className="topnav-page" data-tauri-drag-region>
            {navMeta.onBack && (
              <button className="topnav-back" onClick={navMeta.onBack} title={t('Back')} aria-label={t('Back')}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </button>
            )}
            <span className="topnav-page-icon">{navMeta.icon}</span>
            <span className="topnav-page-title" data-tauri-drag-region>{t(navMeta.title)}</span>
            {navMeta.count && (
              <span className="topnav-page-count">
                <span className="count-n">{navMeta.count.n}</span>
                <span className="count-unit">{t(navMeta.count.unit)}</span>
              </span>
            )}
            {navMeta.chips && (
              <div className="seg topnav-seg" role="tablist" aria-label={t('Filter by status')}>
                {navMeta.chips.map((c) => (
                  <button
                    key={c.key}
                    role="tab"
                    aria-selected={c.active}
                    className={c.active ? 'on' : ''}
                    onClick={c.onClick}
                  >
                    {c.label}
                    {c.count > 0 && <span className={c.accent ? 'seg-n accent' : 'seg-n'}>{c.count}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          {navMeta.actions && (
            <div className="topnav-page-actions">{navMeta.actions}</div>
          )}
          <WindowControls />
        </nav>
      )}
        <main className="content" id="main-content" tabIndex={-1}>
          {viewing && !splitOn ? (
            detailView
          ) : viewingArtist ? (
            <ArtistDetailView
              artist={viewingArtist}
              items={musicList.filter((m) => m.artist === viewingArtist.name)}
              layout={classicLayout}
              search={search}
              sortMode={artistSort}
              onOpenItem={openEditPanel}
              onDeleteItem={handleDelete}
              musicFields={settings.musicFields}
            />
          ) : (
            <>
          {specialView === 'simulcastBoard' && (() => {
            const airing = itemsInCategory.filter((i) => isCurrentlyAiring(i) && airingWeekday(i))
            const byDay = new Map<string, Item[]>()
            for (const w of WEEKDAY_OPTIONS) byDay.set(w.value, [])
            for (const item of airing) byDay.get(airingWeekday(item)!)?.push(item)
            const airTime = (i: Item) => (i.nextAiring ? new Date(i.nextAiring.airingAt * 1000) : null)
            const minuteOfDay = (i: Item) => { const d = airTime(i); return d ? d.getHours() * 60 + d.getMinutes() : 24 * 60 }
            for (const list of byDay.values()) list.sort((a, b) => minuteOfDay(a) - minuteOfDay(b) || a.title.localeCompare(b.title))
            const totalAiring = itemsInCategory.filter((i) => isCurrentlyAiring(i)).length
            const missingDay = totalAiring - airing.length
            return (
              <div className="content-scroll">
                {airing.length === 0 && (
                  <p className="empty">
                    {t('No airing shows with a weekday set. In the editor, set')}{' '}<b>{t('Airing status')}</b> to
                    <em>{' '}{t('Airing')}</em>{' '}{t('and pick a weekday under')}{' '}<b>{t('Airs on')}</b>{' '}{t('for anything you\'re currently watching this season.')}
                  </p>
                )}
                {missingDay > 0 && airing.length > 0 && (
                  <p className="hint" style={{ margin: '0 0 12px' }}>
                    {plural(missingDay, '{n} airing show has no weekday set — open the editor and pick one under', '{n} airing shows have no weekday set — open the editor and pick one under')}{' '}<b>{t('Airs on')}</b>{' '}{t('to slot it here.')}
                  </p>
                )}
                {airing.length > 0 && (
                  <div className="simulcast-grid">
                    {orderWeek(WEEKDAY_OPTIONS).map((w) => {
                      const list = byDay.get(w.value) ?? []
                      const isToday = w.value === TODAY_WEEKDAY[new Date().getDay()]
                      return (
                        <div key={w.value} className={`simulcast-col${isToday ? ' today' : ''}`}>
                          <div className="simulcast-col-header">
                            <span className="simulcast-day">{w.short}{isToday && <span className="simulcast-today">{t('Today')}</span>}</span>
                            {list.length > 0 && <span className="simulcast-day-count">{list.length}</span>}
                          </div>
                          <div className="simulcast-col-body list grid">
                            {list.length === 0 && <span className="simulcast-empty">—</span>}
                            {list.map((i) => (
                              <ItemCard
                                key={i.id}
                                item={i}
                                layout="grid"
                                onOpen={openEditPanel}
                                onDelete={handleDelete} onToggleFavorite={toggleItemFavorite}
                                animeFields={settings.animeFields}
                              />
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })()}

          {specialView === 'libraries' && (
            <MobileLibrariesView
              items={items}
              enabledCategories={settings.enabledCategories}
              arcadeEnabled={settings.arcadeEnabled}
              gachaEnabled={settings.gachaEnabled}
              visiblePlugins={visiblePlugins}
              pluginCounts={pluginCounts}
              onOpenLibrary={(id) => { setActivePluginSlug(null); switchCategory(id); closePanel(); closeAllDetailViews() }}
              onOpenPlugin={(slug) => { setSpecialView('none'); setActivePluginSlug(slug); closePanel(); closeAllDetailViews() }}
              onOpenArcade={() => { setSpecialView('arcade'); setActivePluginSlug(null) }}
              onOpenGacha={() => { setSpecialView('gacha'); setActivePluginSlug(null) }}
              onOpenCalendar={() => setSpecialView('calendar')}
              onOpenPlaylists={() => setSpecialView('playlists')}
              onOpenStats={() => setSpecialView('stats')}
              onOpenRandomizer={() => setRandomizerOpen(true)}
              onOpenSettings={() => { setSettingsSectionOpen(false); setSpecialView('settings') }}
            />
          )}
          {specialView === 'stats' && <StatsView items={items} musicArtists={musicArtists} musicList={musicList} settings={settings} statsCategory={statsCategory} setStatsCategory={setStatsCategory} chartMode={chartMode} />}

          {specialView === 'home' && (
            <Suspense fallback={<div style={{ padding: 32 }} className="hint">{t('Loading…')}</div>}>
              <Home
                setPageMeta={setPluginPageMeta}
                items={items}
                arcadeGames={arcadeGames}
                gachaGames={gachaGames}
                enabledCategories={settings.enabledCategories}
                layout={settings.homeWidgets}
                onSaveLayout={(next) => setSettings((s) => ({ ...s, homeWidgets: next }))}
                onOpenCategory={(id) => switchCategory(id)}
                onOpenItem={navigateToItem}
                onOpenCalendar={() => { setSpecialView('calendar'); closePanel(); closeAllDetailViews() }}
                onOpenStats={() => { setSpecialView('stats'); closePanel(); closeAllDetailViews() }}
                onOpenArcade={() => { setSpecialView('arcade'); closePanel(); closeAllDetailViews() }}
                onOpenGacha={() => { setSpecialView('gacha'); closePanel(); closeAllDetailViews() }}
                onOpenSettings={() => { setSpecialView('settings'); closePanel(); closeAllDetailViews() }}
                onOpenSearch={() => setSearchOpen(true)}
                onOpenRandomizer={() => setRandomizerOpen(true)}
                onQuickAdd={(categoryId, title) => addStub(categoryId as CategoryId, title)}
                guide={homeGuide}
              />
            </Suspense>
          )}

          {specialView === 'calendar' && (
            <Suspense fallback={<div style={{ padding: 32 }} className="hint">{t('Loading…')}</div>}>
              <ReleaseCalendar items={items} onNavigate={navigateToItem} setPageMeta={setPluginPageMeta} />
            </Suspense>
          )}

          {specialView === 'playlists' && (
            <Suspense fallback={<div style={{ padding: 32 }} className="hint">{t('Loading…')}</div>}>
              <PlaylistsView
                playlists={playlists}
                items={items}
                onChange={setPlaylists}
                onOpenItem={navigateToItem}
                setPageMeta={setPluginPageMeta}
              />
            </Suspense>
          )}

          {activePluginSlug && (() => {
            const p = PLUGINS.find((x) => x.slug === activePluginSlug)
            if (!p) return null
            const View = p.View
            const overrides = settings.pluginCardFields?.[p.slug] ?? {}
            const cardFields: Record<string, boolean> = {}
            for (const f of p.cardFields ?? []) {
              cardFields[f.value] = overrides[f.value] ?? f.default ?? true
            }
            return (
              <Suspense fallback={<div style={{ padding: 32 }} className="hint">{t('Loading…')}</div>}>
                <View setPageMeta={setPluginPageMeta} cardFields={cardFields} />
              </Suspense>
            )
          })()}

          {specialView === 'arcade' && (
            <Suspense fallback={<div style={{ padding: 32 }} className="hint">{t('Loading…')}</div>}>
              <ArcadeView
                games={arcadeGames}
                setPageMeta={setPluginPageMeta}
                onCreate={(g) => setArcadeGames((prev) => [...prev, g])}
                onUpdate={(gid, patch) => setArcadeGames((prev) => prev.map((g) => g.id === gid ? { ...g, ...patch } : g))}
                onDelete={(gid) => setArcadeGames((prev) => prev.filter((g) => g.id !== gid))}
                onAddRun={(gid, run) => setArcadeGames((prev) => prev.map((g) => g.id === gid ? { ...g, runs: [...g.runs, { ...run, id: crypto.randomUUID() }] } : g))}
                onRemoveRun={(gid, rid) => setArcadeGames((prev) => prev.map((g) => g.id === gid ? { ...g, runs: g.runs.filter((r) => r.id !== rid) } : g))}
                onUpdateRun={(gid, rid, patch) => setArcadeGames((prev) => prev.map((g) => g.id === gid ? { ...g, runs: g.runs.map((r) => r.id === rid ? { ...r, ...patch } : r) } : g))}
                sgdbApiKey={settings.sgdbApiKey}
              />
            </Suspense>
          )}

          {specialView === 'gacha' && (
            <Suspense fallback={<div style={{ padding: 32 }} className="hint">{t('Loading…')}</div>}>
              <GachaView
                games={gachaGames}
                setPageMeta={setPluginPageMeta}
                onCreate={(g) => setGachaGames((prev) => [...prev, g])}
                onUpdate={(gid, patch) => setGachaGames((prev) => prev.map((g) => g.id === gid ? { ...g, ...(typeof patch === 'function' ? patch(g) : patch) } : g))}
                onDelete={(gid) => setGachaGames((prev) => prev.filter((g) => g.id !== gid))}
              />
            </Suspense>
          )}

          {specialView === 'settings' && (
            <>
              {/* On phones the section list and each section are separate
                  screens; the top bar's back arrow returns to the list. */}
              <div className="settings-layout" data-mobile-view={settingsSectionOpen ? 'section' : 'list'}>
              <aside className="settings-sidebar">
                {SETTINGS_SECTIONS.filter((s) => !(isMobile && s.id === 'shortcuts')).map((s, i, list) => (
                  <Fragment key={s.id}>
                    {(i === 0 || list[i - 1].group !== s.group) && <div className="settings-nav-group-label">{t(s.group)}</div>}
                    <button className={settingsTab === s.id ? 'settings-nav-btn active' : 'settings-nav-btn'} onClick={() => { setSettingsTab(s.id); setSettingsSectionOpen(true) }}>
                      <span className="settings-nav-icon">{s.icon}</span>{t(s.label)}
                      <span className="settings-nav-chevron"><ChevronIcon open={false} /></span>
                    </button>
                  </Fragment>
                ))}
              </aside>
              <div className="settings-main">
              <div className="settings-form">
                {settingsTab === 'appearance' && <AppearanceSettings settings={settings} setSettings={setSettings} setLayout={setLayout} switchLanguage={switchLanguage} cardSize={cardSizeControl} />}

                {settingsTab === 'behavior' && <BehaviorSettings settings={settings} setSettings={setSettings} setToast={setToast} />}

                {settingsTab === 'libraries' && <LibrariesSettings settings={settings} setSettings={setSettings} unlockedPluginDefs={unlockedPluginDefs} />}

                {settingsTab === 'fields' && <LibraryFieldsSettings settings={settings} setSettings={setSettings} />}
                {settingsTab === 'cards' && <CardFieldsSettings settings={settings} setSettings={setSettings} visiblePlugins={visiblePlugins} />}

                {settingsTab === 'customFields' && <CustomFieldsSettings settings={settings} setSettings={setSettings} />}

                {settingsTab === 'shortcuts' && <ShortcutsSettings settings={settings} setSettings={setSettings} />}

                {settingsTab === 'data' && <DataSettings pickFolder={pickFolder} settings={settings} setSettings={setSettings} items={items} musicArtists={musicArtists} smartLists={smartLists} setSmartLists={setSmartLists} setToast={setToast} askConfirm={askConfirm} exportScope={exportScope} setExportScope={setExportScope} exporting={exporting} setExporting={setExporting} includeKeysInExport={includeKeysInExport} setIncludeKeysInExport={setIncludeKeysInExport} handleExport={handleExport} handleExportEncrypted={handleExportEncrypted} handleImportBackup={handleImportBackup} handleImportFile={handleImportFile} importInputRef={importInputRef} settingsFileInputRef={settingsFileInputRef} saveExportInApp={saveExportInApp} openTool={openTool} />}

                {settingsTab === 'sync' && <SyncSettings settings={settings} setSettings={setSettings} setToast={setToast} serverInfo={syncServerInfo} reloadLibrary={() => loadFromDisk({ applySettings: false })} />}

                {settingsTab === 'integrations' && <IntegrationsSettings settings={settings} setSettings={setSettings} setToast={setToast} setApiGuide={setApiGuide} updateInfo={updateInfo} updateCheckState={updateCheckState} updateCheckError={updateCheckError} runUpdateCheck={runUpdateCheck} startAssistedDownload={startAssistedDownload} />}

                {settingsTab === 'maintenance' && <MaintenanceSettings setSettings={setSettings} setItems={setItems} setCollections={setCollections} setMusicArtists={setMusicArtists} setLayout={setLayout} skipHistoryRef={skipHistoryRef} setBrokenAssets={setBrokenAssets} setToast={setToast} askConfirm={askConfirm} handleWipeAll={handleWipeAll} openTool={openTool} />}
              </div>
              </div>
              </div>
            </>
          )}

          {specialView === 'none' && !activePluginSlug && (splitOn ? (
            <div className="split-view">
              <div className="split-list">{libraryView}</div>
              {viewing && (
                <aside className="split-detail" aria-label={viewing.title}>
                  <div className="split-detail-bar">
                    <button type="button" className="ghost-btn" onClick={() => setSettings((s) => ({ ...s, splitView: false }))}>{t('Full page')}</button>
                    <button type="button" className="icon-btn" aria-label={t('Close')} title={t('Close')} onClick={() => setViewing(null)}><XIcon size={14} /></button>
                  </div>
                  <div className="split-detail-body">{detailView}</div>
                </aside>
              )}
            </div>
          ) : libraryView)}
            </>
          )}
        </main>
        {panelOpen && (
          <ItemEditorPanel
            form={form}
            activeCategory={activeCategory}
            current={current}
            isVideojuegos={isVideojuegos}
            isSeriesLike={isSeriesLike}
            isAnime={isAnime}
            isManga={isManga}
            settings={settings}
            setSettings={setSettings}
            items={items}
            setItems={setItems}
            categoryCollections={categoryCollections}
            setCollections={setCollections}
            editingId={editingId}
            editingItem={editingItem}
            previewItem={previewItem}
            relatedCrossLibraryOptions={relatedCrossLibraryOptions}
            editorTab={editorTab}
            setEditorTab={setEditorTab}
            editPreviewMode={editPreviewMode}
            setEditPreviewMode={setEditPreviewMode}
            moveMenuOpen={moveMenuOpen}
            setMoveMenuOpen={setMoveMenuOpen}
            fileInputRef={fileInputRef}
            bannerFileInputRef={bannerFileInputRef}
            logoFileInputRef={logoFileInputRef}
            movieBannerFileInputRef={movieBannerFileInputRef}
            handleCoverFile={handleCoverFile}
            handleBannerFile={handleBannerFile}
            handleLogoFile={handleLogoFile}
            handleMovieBannerFile={handleMovieBannerFile}
            handlePlayTimeChange={handlePlayTimeChange}
            handleUnitCountChange={handleUnitCountChange}
            intHandler={intHandler}
            yearHandler={yearHandler}
            captureCurrentTemplate={captureCurrentTemplate}
            resetForm={resetForm}
            handleSave={handleSave}
            closePanel={closePanel}
            handleDeleteFromPanel={handleDeleteFromPanel}
            handleToggleItemInCollection={handleToggleItemInCollection}
            setActiveFetcher={setActiveFetcher}
            setSgdbOpen={setSgdbOpen}
            setBundleSgdbFor={setBundleSgdbFor}
            setToast={setToast}
            askConfirm={askConfirm}
          />
        )}
        </div>
      </div>

      {isMobile && (
        <MobileNav
          homeActive={specialView === 'home'}
          onHome={goHome}
          onLibraries={openLibrariesTab}
          onSearch={() => setSearchOpen(true)}
          onAdd={() => setQuickAddOpen(true)}
        />
      )}

      {!settings.welcomeShown && items.length === 0 && loaded && <WelcomeModal settings={settings} setSettings={setSettings} welcomeStep={welcomeStep} setWelcomeStep={setWelcomeStep} welcomePicks={welcomePicks} setWelcomePicks={setWelcomePicks} setActiveCategory={setActiveCategory} />}

      {editingCollectionId && (
        <div className="modal-overlay" onClick={closeCollectionEditModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ width: 380 }}>
            <p className="modal-brand">{t('Edit group')}</p>
            <div className="field-group">
              <label>{t('Name')}</label>
              <input value={collectionNameField} onChange={(e) => setCollectionNameField(e.target.value)} autoFocus />
            </div>
            <div className="field-group">
              <label>{t('Cover image')}</label>
              {collectionCoverField && (
                <div className="cover-preview">
                  <img src={assetSrc(collectionCoverField) ?? collectionCoverField} alt="" />
                </div>
              )}
              <div className="upload-row">
                <button type="button" className="upload-btn" onClick={() => collectionCoverFileRef.current?.click()}>{t('Upload')}</button>
                <input type="file" accept="image/*" ref={collectionCoverFileRef} style={{ display: 'none' }} onChange={handleCollectionCoverFile} />
                {collectionCoverField && (
                  <button type="button" className="upload-btn clear" onClick={() => setCollectionCoverField('')}>{t('Clear')}</button>
                )}
              </div>
            </div>
            <div className="modal-actions">
              <button className="ghost" onClick={closeCollectionEditModal}>{t('Cancel')}</button>
              <button className="primary" onClick={handleSaveCollectionEdit}>{t('Save')}</button>
            </div>
          </div>
        </div>
      )}

      {confirmState && (
        <div className="modal-overlay">
          <div className="modal-box">
            <p className="modal-brand">{t('Omnio')}</p>
            <p className="modal-message">{confirmState.message}</p>
            {confirmState.suppressible && (
              <label className="dont-ask">
                <input type="checkbox" checked={dontAskAgain} onChange={(e) => setDontAskAgain(e.target.checked)} />
                <span>{t('Don’t ask again')}</span>
              </label>
            )}
            <div className="modal-actions">
              <button className="ghost" onClick={() => { confirmState.onCancel?.(); setConfirmState(null) }}>{t('Cancel')}</button>
              <button className="danger-solid" onClick={() => { if (confirmState.suppressible && dontAskAgain) setSettings((s) => ({ ...s, confirmDelete: false })); confirmState.onConfirm(); setConfirmState(null) }}>{t('Confirm')}</button>
            </div>
          </div>
        </div>
      )}

      {seasonBrowserOpen && (activeCategory === 'anime' || activeCategory === 'donghua') && (
        <Suspense fallback={null}>
          <SeasonBrowser
            categoryId={activeCategory}
            items={items}
            onAdd={addFromAniList}
            onClose={() => setSeasonBrowserOpen(false)}
          />
        </Suspense>
      )}

      {artistPanelOpen && <ArtistEditorPanel editingArtistId={editingArtistId} artistEditorTab={artistEditorTab} setArtistEditorTab={setArtistEditorTab} artistNameField={artistNameField} setArtistNameField={setArtistNameField} artistPhotoField={artistPhotoField} setArtistPhotoField={setArtistPhotoField} artistBannerField={artistBannerField} setArtistBannerField={setArtistBannerField} artistImageSearch={artistImageSearch} setArtistImageSearch={setArtistImageSearch} artistOrigin={artistOrigin} setArtistOrigin={setArtistOrigin} artistBandStatus={artistBandStatus} setArtistBandStatus={setArtistBandStatus} artistGenres={artistGenres} setArtistGenres={setArtistGenres} artistActiveFrom={artistActiveFrom} setArtistActiveFrom={setArtistActiveFrom} artistActiveTo={artistActiveTo} setArtistActiveTo={setArtistActiveTo} artistLabels={artistLabels} setArtistLabels={setArtistLabels} artistMembers={artistMembers} setArtistMembers={setArtistMembers} artistConcerts={artistConcerts} setArtistConcerts={setArtistConcerts} artistPhotoFileInputRef={artistPhotoFileInputRef} artistBannerFileInputRef={artistBannerFileInputRef} handleArtistPhotoFile={handleArtistPhotoFile} handleArtistBannerFile={handleArtistBannerFile} closeArtistPanel={closeArtistPanel} handleSaveArtistEdit={handleSaveArtistEdit} handleDeleteArtist={handleDeleteArtist} setlistFmKey={settings.setlistFmApiKey} />}

      <GlobalSearch
        open={searchOpen}
        items={items}
        artists={musicArtists}
        onClose={() => setSearchOpen(false)}
        onOpenItem={navigateToItem}
        onOpenArtist={navigateToArtist}
        paletteState={{ hideSpoilers: settings.hideSpoilers, blurAdultCovers: settings.blurAdultCovers, notifyNewEpisodes: settings.notifyNewEpisodes, arcadeEnabled: settings.arcadeEnabled, gachaEnabled: settings.gachaEnabled }}
        onRunAction={(a) => {
          if (a.kind === 'open-library') {
            switchCategory(a.categoryId as CategoryId)
            setSpecialView('none')
            setActivePluginSlug(null)
          } else if (a.kind === 'open-view') {
            setActivePluginSlug(null)
            if (a.view === 'randomizer') { setRandomizerOpen(true); return }
            setSpecialView(a.view)
          } else if (a.kind === 'franchise') {
            setFranchiseTimelineOpen(a.franchise)
          } else if (a.kind === 'tool') {
            openTool(a.tool)
          } else if (a.kind === 'toggle') {
            setSettings((s) => ({ ...s, [a.setting]: a.on }))
            setToast(a.label)
          } else if (a.kind === 'add-item') {
            if (a.categoryId) switchCategory(a.categoryId as CategoryId)
            setSpecialView('none')
            setActivePluginSlug(null)
            openAddPanel()
            if (!a.title) return
            // Wait for the panel to mount before prefilling the title.
            setTimeout(() => {
              const el = document.querySelector<HTMLInputElement>('.add-panel input[name="title"], .add-panel input[type="text"]')
              if (el) { el.value = a.title; el.dispatchEvent(new Event('input', { bubbles: true })); el.focus() }
            }, 60)
          }
        }}
      />

      {dupOpen && (
        <DuplicatesModal
          items={items}
          onOpenItem={navigateToItem}
          onClose={() => setDupOpen(false)}
        />
      )}

      {auditOpen && (
        <DataHealthAuditModal
          items={items}
          hiddenFields={settings.hiddenFields}
          onOpenItem={navigateToItem}
          onClose={() => setAuditOpen(false)}
        />
      )}

      {imageGuideOpen && (
        <Suspense fallback={null}>
          <ImageUploadGuide onClose={() => setImageGuideOpen(false)} />
        </Suspense>
      )}

      {randomizerOpen && (
        <Suspense fallback={null}>
          <RandomizerModal
            items={items}
            enabledCategories={settings.enabledCategories}
            onOpenItem={navigateToItem}
            onClose={() => setRandomizerOpen(false)}
          />
        </Suspense>
      )}

      {quickAddOpen && (
        <QuickAddPopover
          enabledCategories={settings.enabledCategories ?? CATEGORIES.map((c) => c.id)}
          onSubmit={addStub}
          onClose={() => setQuickAddOpen(false)}
        />
      )}

      {roleNormalizerOpen && (
        <Suspense fallback={null}>
          <RoleNormalizerModal
            artists={musicArtists}
            onClose={() => setRoleNormalizerOpen(false)}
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

      {tagHierarchyOpen && (
        <Suspense fallback={null}>
          <TagHierarchyModal
            items={items}
            tagTree={settings.tagTree}
            onClose={() => setTagHierarchyOpen(false)}
            onSave={(next) => {
              setSettings((s) => ({ ...s, tagTree: next }))
              const count = Object.keys(next).length
              setToast(count === 0 ? t('Tag hierarchy cleared') : plural(count, 'Tag hierarchy saved ({n} nested tag)', 'Tag hierarchy saved ({n} nested tags)'))
            }}
          />
        </Suspense>
      )}

      {genreNormalizerOpen && (
        <GenreNormalizerModal
          items={items}
          onClose={() => setGenreNormalizerOpen(false)}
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

      {ctxMenu && (
        <CardContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          actions={buildCardMenu(ctxMenu.item)}
          onClose={() => setCtxMenu(null)}
        />
      )}

      {libraryPickerFor && (
        <LibraryPickerModal
          currentCategoryId={libraryPickerFor.categoryId}
          enabledCategories={settings.enabledCategories}
          onClose={() => setLibraryPickerFor(null)}
          onPick={(cid) => {
            const target = libraryPickerFor
            const targetLabel = CATEGORIES.find((c) => c.id === cid)?.label ?? cid
            if (isCategoryId(cid)) {
              setItems((prev) => prev.map((i) => (i.id === target.id ? { ...i, categoryId: cid } as AnyItem : i)))
              setToast(t('Moved "{title}" to {targetLabel}', { title: target.title, targetLabel: targetLabel }))
            }
            setLibraryPickerFor(null)
          }}
        />
      )}

      {playlistPickerFor && (
        <PlaylistPickerModal
          playlists={playlists}
          itemCategoryId={playlistPickerFor.categoryId}
          itemId={playlistPickerFor.id}
          onClose={() => setPlaylistPickerFor(null)}
          onPick={(playlistId) => {
            const it = playlistPickerFor
            if (!it) return
            setPlaylists((prev) => prev.map((p) => {
              if (p.id !== playlistId) return p
              if (p.entries.some((e) => e.categoryId === it.categoryId && e.itemId === it.id)) return p
              return { ...p, entries: [...p.entries, { categoryId: it.categoryId, itemId: it.id, addedAt: Date.now() }], updatedAt: Date.now() }
            }))
            const pl = playlists.find((p) => p.id === playlistId)
            if (pl) setToast(t('Added to "{name}"', { name: pl.name }))
            setPlaylistPickerFor(null)
          }}
          onCreate={(name) => {
            if (!name) return null
            const id = crypto.randomUUID()
            const it = playlistPickerFor
            const entries = it ? [{ categoryId: it.categoryId, itemId: it.id, addedAt: Date.now() }] : []
            setPlaylists((prev) => [...prev, { id, name, entries, createdAt: Date.now() }])
            setToast(t('Created "{name}"', { name: name }))
            return id
          }}
        />
      )}

      {shortcutsOpen && <ShortcutsCheatsheet setShortcutsOpen={setShortcutsOpen} />}

      {brokenAssetsOpen && <BrokenAssetsModal brokenAssets={brokenAssets} setBrokenAssets={setBrokenAssets} setBrokenAssetsOpen={setBrokenAssetsOpen} applyClearedRefLocally={applyClearedRefLocally} setToast={setToast} />}

      <BulkActionBar
        items={items}
        onCompare={(pair) => setComparing(pair as [AnyItem, AnyItem])}
        selectedIds={selectedIds}
        collections={collections}
        onClear={clearSelection}
        onApplyStatus={applyToSelected}
        onApplyTag={bulkAddTag}
        onApplyRating={(r) => {
          setItems((all) => all.map((it) => selectedIds.has(it.id) ? { ...it, rating: r || undefined } : it))
          setToast(r ? t('Rating set to ★{r} on {selectedIds} items', { r: r, selectedIds: selectedIds.size }) : t('Rating cleared on {selectedIds} items', { selectedIds: selectedIds.size }))
        }}
        onApplyGenre={(op, g) => {
          setItems((all) => all.map((it) => {
            if (!selectedIds.has(it.id)) return it
            const cur = it.genres ?? []
            if (op === 'add') {
              if (cur.includes(g)) return it
              return { ...it, genres: [...cur, g] }
            }
            return { ...it, genres: cur.filter((x) => x !== g) }
          }))
          setToast(op === 'add' ? t('Genre "{g}" added to {selectedIds} items', { g: g, selectedIds: selectedIds.size }) : t('Genre "{g}" removed from {selectedIds} items', { g: g, selectedIds: selectedIds.size }))
        }}
        onAddToGroup={bulkAddToGroup}
        onMoveToLibrary={bulkMoveToLibrary}
        onDelete={bulkDelete}
        onExportHtml={async () => {
          const picked = items.filter((i) => selectedIds.has(i.id))
          if (picked.length === 0) return
          const dir = await pickFolder(t('Choose where to export the selection'), settings.lastExportFolder)
          if (!dir) return
          const includesMusic = picked.some((i) => i.categoryId === 'musica')
          const scopedArtists = includesMusic ? musicArtists : []
          const html = buildStaticSiteHtml(picked, scopedArtists, t('Omnio selection ({picked} items)', { picked: picked.length }))
          const r = await window.ipcRenderer.invoke('export:site', dir, html, buildRssFeed(picked, t('Omnio selection ({picked} items)', { picked: picked.length })).xml)
          if (r?.ok) { setToast(t('Exported {picked} items to {path}', { picked: picked.length, path: r.path })); setSettings((s) => ({ ...s, lastExportFolder: dir })) }
          else setToast(t('Export failed: {error}', { error: r?.error ?? 'unknown' }))
        }}
      />

      {sgdbOpen && (
        <SteamGridDbPicker
          apiKey={settings.sgdbApiKey}
          initialQuery={title}
          kind={sgdbOpen}
          onPick={(rel) => {
            // Drop the prior transient asset so re-picking doesn't leak.
            const savedCover = editingItem?.cover
            const savedBanner = editingItem?.bannerImage
            const savedLogo = editingItem?.logoImage
            if (sgdbOpen === 'grids') {
              if (isLocalAssetPath(cover) && cover !== savedCover && cover !== rel) window.ipcRenderer.invoke('image:delete', cover)
              setCover(rel)
            } else if (sgdbOpen === 'heroes') {
              if (isLocalAssetPath(bannerImage) && bannerImage !== savedBanner && bannerImage !== rel) window.ipcRenderer.invoke('image:delete', bannerImage)
              setBannerImage(rel)
            } else if (sgdbOpen === 'logos') {
              if (isLocalAssetPath(logoImage) && logoImage !== savedLogo && logoImage !== rel) window.ipcRenderer.invoke('image:delete', logoImage)
              setLogoImage(rel)
            }
            setToast(t('Artwork downloaded'))
          }}
          onClose={() => setSgdbOpen(null)}
        />
      )}

      {bundleSgdbFor && (
        <SteamGridDbPicker
          apiKey={settings.sgdbApiKey}
          initialQuery={bundleSgdbFor.title}
          kind="grids"
          saveAsKind={bundleSgdbFor.list === 'altCovers' ? 'cover' : bundleSgdbFor.list ?? 'bundle'}
          onPick={(rel) => {
            if (bundleSgdbFor.list === 'altCovers') {
              // An extra cover; with no main cover yet it becomes the main one.
              if (!cover) setCover(rel)
              else setAltCovers((prev) => [...prev, { id: crypto.randomUUID(), path: rel }])
              setToast(t('Cover added'))
              return
            }
            const list = bundleSgdbFor.list ?? 'bundle'
            const id = bundleSgdbFor.entryId
            const savedList = list === 'dlc' ? editingItem?.dlcList : list === 'editions' ? editingItem?.editions : editingItem?.bundleContents
            const currentList = list === 'dlc' ? dlcList : list === 'editions' ? editions : bundleContents
            const saved = savedList?.find((b) => b.id === id)?.cover
            const current = currentList.find((b) => b.id === id)?.cover
            if (isLocalAssetPath(current) && current !== saved && current !== rel) {
              window.ipcRenderer.invoke('image:delete', current)
            }
            const withCover = <T extends { id: string; cover?: string }>(prev: T[]) => prev.map((b) => (b.id === id ? { ...b, cover: rel } : b))
            if (list === 'dlc') setDlcList(withCover)
            else if (list === 'editions') setEditions(withCover)
            else setBundleContents(withCover)
            setToast(list === 'dlc' ? t('DLC cover downloaded') : list === 'editions' ? t('Edition cover downloaded') : t('Bundle cover downloaded'))
          }}
          onClose={() => setBundleSgdbFor(null)}
        />
      )}

      {pendingMerge && (
        <MetadataMergeModal
          sourceLabel={pendingMerge.sourceLabel}
          conflicts={pendingMerge.conflicts}
          onApply={(kept) => resolveMerge(kept)}
          onCancel={() => resolveMerge(null)}
        />
      )}

      {activeFetcher && (() => {
        const reg = getFetchersFor(activeCategory).find((r) => r.id === activeFetcher)
        if (!reg) return null
        return reg.render({
          initialQuery: title,
          categoryId: activeCategory,
          settings,
          onApply: (p, c, b, h) => applyFetchedPatch(p, c, b, reg.label, h),
          onClose: () => setActiveFetcher(null),
        })
      })()}

      {malOpen && (
        <MalImporter
          existingItems={items}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(t('Imported {newItems} items', { newItems: newItems.length }))
          }}
          onClose={() => setMalOpen(false)}
        />
      )}

      {appsImportOpen && (
        <AppsImporter
          existingItems={items}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(t('Imported {newItems} items', { newItems: newItems.length }))
          }}
          onClose={() => setAppsImportOpen(false)}
        />
      )}

      {genericImportOpen && (
        <GenericImporter
          existingItems={items}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(t('Imported {newItems} items', { newItems: newItems.length }))
          }}
          onClose={() => setGenericImportOpen(false)}
        />
      )}

      {steamOpen && (
        <Suspense fallback={null}>
          <SteamImporter
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(t('Imported {newItems} games from Steam', { newItems: newItems.length }))
            }}
            onClose={() => setSteamOpen(false)}
          />
        </Suspense>
      )}

      {letterboxdOpen && (
        <LetterboxdImporter
          existingItems={items}
          onImport={(newItems) => {
            setItems((all) => [...all, ...newItems])
            setToast(plural(newItems.length, 'Imported {n} movie from Letterboxd', 'Imported {n} movies from Letterboxd'))
          }}
          onClose={() => setLetterboxdOpen(false)}
        />
      )}

      {backloggdOpen && (
        <Suspense fallback={null}>
          <BackloggdImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} game from Backloggd', 'Imported {n} games from Backloggd'))
            }}
            onClose={() => setBackloggdOpen(false)}
          />
        </Suspense>
      )}

      {storyGraphOpen && (
        <Suspense fallback={null}>
          <StoryGraphImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} book from StoryGraph', 'Imported {n} books from StoryGraph'))
            }}
            onClose={() => setStoryGraphOpen(false)}
          />
        </Suspense>
      )}

      {imdbOpen && (
        <Suspense fallback={null}>
          <ImdbImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} entry from IMDb', 'Imported {n} entries from IMDb'))
            }}
            onClose={() => setImdbOpen(false)}
          />
        </Suspense>
      )}

      {rymOpen && (
        <Suspense fallback={null}>
          <RymImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} album from RateYourMusic', 'Imported {n} albums from RateYourMusic'))
            }}
            onClose={() => setRymOpen(false)}
          />
        </Suspense>
      )}


      {musicScanOpen && (
        <Suspense fallback={null}>
          <MusicFolderScanner
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} album from folder', 'Imported {n} albums from folder'))
            }}
            onClose={() => setMusicScanOpen(false)}
          />
        </Suspense>
      )}

      {lastFmOpen && (
        <Suspense fallback={null}>
          <LastfmApiSync
            existingItems={items}
            apiKey={settings.lastFmApiKey ?? ''}
            username={settings.lastFmUsername ?? ''}
            onPatch={(patches) => {
              const byId = new Map(patches.map((p) => [p.id, p]))
              setItems((all) => all.map((it) => {
                const patch = byId.get(it.id)
                if (!patch) return it
                return { ...it, consumed: patch.consumed, rewatches: patch.rewatches } as Item
              }))
              setToast(plural(patches.length, 'Synced {n} album from Last.fm', 'Synced {n} albums from Last.fm'))
            }}
            onClose={() => setLastFmOpen(false)}
          />
        </Suspense>
      )}

      {serializdOpen && (
        <Suspense fallback={null}>
          <SerializdImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} show from Serializd', 'Imported {n} shows from Serializd'))
            }}
            onClose={() => setSerializdOpen(false)}
          />
        </Suspense>
      )}

      {spotifyOpen && (
        <Suspense fallback={null}>
          <SpotifyImporter
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Imported {n} album from Spotify', 'Imported {n} albums from Spotify'))
            }}
            onClose={() => setSpotifyOpen(false)}
          />
        </Suspense>
      )}

      {discogsImportOpen && (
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
          onClose={() => setDiscogsImportOpen(false)}
        />
      )}

      {traktImportOpen && (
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
          onClose={() => setTraktImportOpen(false)}
        />
      )}

      {vndbImportOpen && (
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
            onClose={() => setVndbImportOpen(false)}
          />
        </Suspense>
      )}

      {lastfmImportOpen && (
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
          onClose={() => setLastfmImportOpen(false)}
        />
      )}

      {highlightsImportOpen && (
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
          onClose={() => setHighlightsImportOpen(false)}
        />
      )}

      {backupPassword && (
        <Suspense fallback={null}>
          <BackupPasswordModal mode={backupPassword.mode} onSubmit={backupPassword.onSubmit} onClose={() => setBackupPassword(null)} />
        </Suspense>
      )}
      {catalogPdfOpen && (
        <Suspense fallback={null}>
          <CatalogPdfModal items={items} collections={collections} onClose={() => setCatalogPdfOpen(false)} />
        </Suspense>
      )}
      {shareImageFor && (
        <Suspense fallback={null}>
          <ShareImageModal
            items={items}
            item={shareImageFor.item}
            blurAdult={!!settings.blurAdultCovers}
            onClose={() => setShareImageFor(null)}
          />
        </Suspense>
      )}
      {coverWallOpen && (
        <Suspense fallback={null}>
          <CoverWallExporter
            open={coverWallOpen}
            items={items}
            enabledCategories={settings.enabledCategories}
            onClose={() => setCoverWallOpen(false)}
          />
        </Suspense>
      )}
      {franchiseTimelineOpen && (
        <Suspense fallback={null}>
          <CrossLibraryFranchiseModal
            franchise={franchiseTimelineOpen}
            allItems={items}
            sections={settings.franchiseSections?.[franchiseTimelineOpen] ?? []}
            onSaveSections={(next) => setSettings((s) => {
              const map = { ...(s.franchiseSections ?? {}) }
              if (next.length === 0) delete map[franchiseTimelineOpen]
              else map[franchiseTimelineOpen] = next
              return { ...s, franchiseSections: map }
            })}
            viewMode={settings.franchiseViewMode?.[franchiseTimelineOpen]}
            onSetViewMode={(mode) => setSettings((s) => {
              const map = { ...(s.franchiseViewMode ?? {}) }
              map[franchiseTimelineOpen] = mode
              return { ...s, franchiseViewMode: map }
            })}
            graph={settings.franchiseGraphs?.[franchiseTimelineOpen]}
            onSaveGraph={(next) => setSettings((s) => {
              const map = { ...(s.franchiseGraphs ?? {}) }
              if (!next || (next.nodes.length === 0 && next.edges.length === 0)) delete map[franchiseTimelineOpen]
              else map[franchiseTimelineOpen] = next
              return { ...s, franchiseGraphs: map }
            })}
            onClose={() => setFranchiseTimelineOpen(null)}
            onNavigate={(id) => {
              const target = items.find((i) => i.id === id)
              if (target) navigateToItem(target)
            }}
          />
        </Suspense>
      )}
      {installScanOpen && (
        <Suspense fallback={null}>
          <LocalInstallScanner
            existingItems={items}
            onImport={(newItems) => {
              setItems((all) => [...all, ...newItems])
              setToast(plural(newItems.length, 'Added {n} game from install scan · open each to fetch cover/metadata', 'Added {n} games from install scan · open each to fetch cover/metadata'))
            }}
            onClose={() => setInstallScanOpen(false)}
          />
        </Suspense>
      )}
      {discographyCheckerOpen && (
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
            onClose={() => setDiscographyCheckerOpen(false)}
          />
        </Suspense>
      )}
      {wrappedOpen && (
        <YearlyWrapped items={items} onClose={() => setWrappedOpen(false)} />
      )}

      {toast && <Toast message={toast} />}

      {apiGuide && <ApiRegistrationGuide guideId={apiGuide} onClose={() => setApiGuide(null)} />}

      <SmartListsModal
        open={smartListsModalOpen}
        smartLists={smartLists}
        allTags={allItemTags}
        onClose={() => setSmartListsModalOpen(false)}
        onSave={(list) => {
          setSmartLists((prev) => {
            const i = prev.findIndex((l) => l.id === list.id)
            if (i === -1) return [...prev, list]
            const next = prev.slice()
            next[i] = list
            return next
          })
        }}
        onDelete={(id) => {
          setSmartLists((prev) => prev.filter((l) => l.id !== id))
          if (activeSmartListId === id) setActiveSmartListId(null)
        }}
        onApply={(list) => {
          if (list.categoryId !== 'all' && isCategoryId(list.categoryId)) {
            setActiveCategory(list.categoryId)
            setSpecialView('none')
          }
          setActiveSmartListId(list.id)
          setSmartListsModalOpen(false)
        }}
      />


      {updateModalOpen && updateInfo && <UpdateModal updateInfo={updateInfo} downloadState={downloadState} updateInstallKind={updateInstallKind} setUpdateModalOpen={setUpdateModalOpen} startAssistedDownload={startAssistedDownload} finalizeUpdate={finalizeUpdate} />}

      {alertMsg && (
        <div className="modal-overlay">
          <div className="modal-box">
            <p className="modal-brand">{t('Omnio')}</p>
            <p className="modal-message">{alertMsg}</p>
            <div className="modal-actions">
              <button className="primary" onClick={() => setAlertMsg(null)}>{t('OK')}</button>
            </div>
          </div>
        </div>
      )}

      {zoomState && (
        <ImageLightbox
          images={zoomState.images}
          index={zoomState.index}
          onIndex={(i) => setZoomState((s) => (s ? { ...s, index: i } : s))}
          onClose={() => setZoomState(null)}
        />
      )}

      {/* First-run wizard: shown once on a fresh install. Any of the three
          CTAs dismisses it permanently (setting welcomeShown=true) and
          routes the user to the matching entry point. */}
      {items.length === 0 && !settings.welcomeShown && (
        <FirstRunWizard
          onImport={() => { setSettings((s) => ({ ...s, welcomeShown: true })); setSpecialView('settings') }}
          onOpenIntegrations={() => { setSettings((s) => ({ ...s, welcomeShown: true })); setSpecialView('settings') }}
          onSyncFromPc={isPhoneApp() ? () => { setSettings((s) => ({ ...s, welcomeShown: true })); setSettingsTab('sync'); setSettingsSectionOpen(true); setSpecialView('settings') } : undefined}
          onAddFirst={(cat) => { setSettings((s) => ({ ...s, welcomeShown: true })); switchCategory(cat); setTimeout(() => openAddPanel(), 0) }}
          onDismiss={() => setSettings((s) => ({ ...s, welcomeShown: true }))}
        />
      )}
      {comparing && (
        <Suspense fallback={null}>
          <CompareModal items={comparing} onClose={() => setComparing(null)} onOpen={(item) => { setComparing(null); clearSelection(); openEditPanel(item) }} />
        </Suspense>
      )}
      {pinLock.locked && settings.pinLock && <LockScreen pin={settings.pinLock} onUnlock={pinLock.unlock} />}
    </div>
    </Suspense>
    </CustomStatusContext.Provider>
    </RatingScaleContext.Provider>
  )
}

export default App