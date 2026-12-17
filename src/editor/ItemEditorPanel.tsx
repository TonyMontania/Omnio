import CollectibleEditorSection from '../collectibles/CollectibleEditorSection'
import { isCollectibleCategory } from '../types/items'
import { useEffect, useState } from 'react'
import RatingText from '../components/RatingText'
import { EditorLibraryContext } from '../app/ratingScale'
import { EditorCustomStatusContext } from '../app/customStatuses'
import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from 'react'
import ItemCard from '../ItemCard'
import { type ItemTemplate, type Settings } from '../app/settings'
import { fieldNameOf, hiddenLabels } from '../app/libraryFields'
import { CATEGORIES } from '../categories'
import { BasedOnPicker } from '../components/BasedOn'
import LibraryCustomFieldsSection from '../components/LibraryCustomFieldsSection'
import AnimeEditorSection from '../components/editors/AnimeEditorSection'
import BookEditorSection from '../components/editors/BookEditorSection'
import BookHighlightsEditor from '../components/editors/BookHighlightsEditor'
import GameEditorSection from '../components/editors/GameEditorSection'
import MangaEditorSection from '../components/editors/MangaEditorSection'
import MovieEditorSection from '../components/editors/MovieEditorSection'
import MovieViewingsEditor from '../components/editors/MovieViewingsEditor'
import MusicEditorSection from '../components/editors/MusicEditorSection'
import SeriesEditorSection from '../components/editors/SeriesEditorSection'
import TagEditor from '../components/editors/TagEditor'
import VisualNovelEditorSection from '../components/editors/VisualNovelEditorSection'
import VnEndingsEditor from '../components/editors/VnEndingsEditor'
import { type FetcherRegistration, authReady, getFetchersFor, resolveHint } from '../fetchers/registry'
import SourceLogo from '../fetchers/SourceLogo'
import { plural, t } from '../i18n'
import { AGE_RATING_OPTIONS, AIRING_STATUS_OPTIONS, ANIME_FORMAT_OPTIONS, ANIME_SEASON_OPTIONS, ANIME_SOURCE_OPTIONS, ANIME_STATUS_OPTIONS, type AnyItem, type Collection, DEMOGRAPHIC_OPTIONS, GAME_SOURCE_OPTIONS, GAME_STATUS_OPTIONS, type Item, MANGA_SOURCE_OPTIONS, MANGA_STATUS_OPTIONS, NOVEL_FORMAT_OPTIONS, MOVIE_SOURCE_OPTIONS, MUSIC_SOURCE_OPTIONS, OWNERSHIP_OPTIONS, PUBLICATION_STATUS_OPTIONS, SERIES_FORMAT_OPTIONS, SERIES_STATUS_OPTIONS, assetSrc, isMangaLike, renderMiniMarkdown } from '../types'
import { type CategoryId } from '../types/items'
import { detectQuickAddUrl } from '../utils/quickAddUrl'
import type { Category } from '../categories'
import type { ItemFormState } from './useItemFormState'
import { imageDropHandlers } from '../utils/files'
import { editorTabLabel, type EditorTab } from './tabLabels'
import { useIsMobile } from '../hooks/useIsMobile'
import MobileEditorBar from '../mobile/MobileEditorBar'
import { shortDate } from '../utils/datePrefs'

// Label of a stored option value for the live preview ("owned" →
// "Owned"); unknown values show as they are.
function optionLabel<T extends string>(options: { value: T; label: string }[], value: T | ''): string {
  return options.find((o) => o.value === value)?.label ?? value
}

export type { EditorTab }

interface Props {
  form: ItemFormState
  activeCategory: CategoryId
  current: Category | undefined
  isVideojuegos: boolean
  isSeriesLike: boolean
  isAnime: boolean
  isManga: boolean
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  items: AnyItem[]
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  categoryCollections: Collection[]
  setCollections: Dispatch<SetStateAction<Collection[]>>
  editingId: string | null
  editingItem: AnyItem | null
  previewItem: Item
  relatedCrossLibraryOptions: AnyItem[]
  editorTab: EditorTab
  setEditorTab: (tab: EditorTab) => void
  editPreviewMode: 'card' | 'detail'
  setEditPreviewMode: (mode: 'card' | 'detail') => void
  moveMenuOpen: boolean
  setMoveMenuOpen: Dispatch<SetStateAction<boolean>>
  fileInputRef: RefObject<HTMLInputElement>
  bannerFileInputRef: RefObject<HTMLInputElement>
  logoFileInputRef: RefObject<HTMLInputElement>
  movieBannerFileInputRef: RefObject<HTMLInputElement>
  handleCoverFile: (e: ChangeEvent<HTMLInputElement>) => Promise<void>
  handleBannerFile: (e: ChangeEvent<HTMLInputElement>) => Promise<void>
  handleLogoFile: (e: ChangeEvent<HTMLInputElement>) => Promise<void>
  handleMovieBannerFile: (e: ChangeEvent<HTMLInputElement>) => Promise<void>
  handlePlayTimeChange: (v: string) => void
  handleUnitCountChange: (v: string) => void
  intHandler: (setter: (v: string) => void) => (v: string) => void
  yearHandler: (setter: (v: string) => void) => (v: string) => void
  captureCurrentTemplate: () => ItemTemplate
  resetForm: () => void
  handleSave: () => Promise<void>
  closePanel: (options?: { afterSave?: boolean }) => void
  handleDeleteFromPanel: () => void
  handleToggleItemInCollection: (collectionId: string, itemId: string) => void
  setActiveFetcher: (id: string | null) => void
  setSgdbOpen: (kind: null | 'grids' | 'heroes' | 'logos') => void
  setBundleSgdbFor: (target: null | { entryId: string; title: string; list?: 'bundle' | 'dlc' | 'editions' | 'altCovers' }) => void
  setToast: (message: string) => void
  askConfirm: (message: string, onConfirm: () => void, suppressible?: boolean, onCancel?: () => void) => void
}

// The full-screen add / edit panel: live preview on the left, the tabbed
// form on the right and the action bar at the bottom.
export default function ItemEditorPanel({ form, ...ctx }: Props) {
  const {
    activeCategory, current, isVideojuegos, isSeriesLike, isAnime, isManga, settings, setSettings,
    items, setItems, categoryCollections, setCollections, editingId, editingItem, previewItem,
    relatedCrossLibraryOptions, editorTab, setEditorTab, editPreviewMode, setEditPreviewMode,
    moveMenuOpen, setMoveMenuOpen, fileInputRef, bannerFileInputRef, logoFileInputRef,
    movieBannerFileInputRef, handleCoverFile, handleBannerFile, handleLogoFile,
    handleMovieBannerFile, handlePlayTimeChange, handleUnitCountChange, intHandler, yearHandler,
    captureCurrentTemplate, resetForm, handleSave, closePanel, handleDeleteFromPanel,
    handleToggleItemInCollection, setActiveFetcher, setSgdbOpen, setBundleSgdbFor, setToast,
    askConfirm,
  } = ctx
  const {
    collectible, setCollectible,
    achievementsList, achievementsTotal, achievementsUnlocked, addonsList, ageRating, airedFrom,
    airedTo, airingDay, airingStatus, alternativeTitles, animeDescription, animeFormat,
    animeReview, animeSource, artist, bannerImage, basedOnItemId, bookFormat, bookHighlights,
    bookReview, bookSource, bookStatus, bookmarkChapter, bookmarkNote, bundleContents, cast,
    chapterNotes, readingSessions, chapters, chaptersRead, consumed, contentRating, country, cover, customFields,
    deckCompat, demographic, description, devs, directors, discCount, distributors, dlcList,
    droppedAtEpisode, droppedReason, duration, editions, altCovers, endYear, episodeDuration, episodes,
    episodesWatched, favoriteEpisode, favoriteEpisodeNote, finishedAt, franchise, gameReview,
    gameSource, gameStatus, genres, hasAddons, hasChapters, hasDlc, hasEpisodes, hasSeasons,
    hasSpoilers, hasTracks, isBundle, isbn, label, language, libraryCustomValues, listeningNote,
    logoImage, magazine, mangaArtists, mangaAuthors, mangaDescription, mangaReview, mangaSource, novelFormat,
    mangadexId, metronId, mediaOwnership, movieBanner, movieDescription, movieReview, movieSource,
    musicReview, musicSource, musicType, network, notes, nsfw, originalWorkId, ownership,
    pagesRead, partOfAlbum, partOfAlbumId, pcgwPage, exePath, platforms, playTime, playthroughs, producers,
    productionCompanies, protonRating, pubStatus, publisher, publishers, purchases, rating,
    readingStatus, recommendedItems, relatedItems, releaseDate, releaseYear, rewatches, saga,
    sagaIndex, saveFiles, screenshots, season, seasonYear, seasons, seriesDescription,
    seriesFormat, seriesReview, seriesStatus, setAchievementsList, setAchievementsTotal,
    setAchievementsUnlocked, setAddonsList, setAgeRating, setAiredFrom, setAiredTo, setAiringDay,
    setAiringStatus, setAlternativeTitles, setAnimeDescription, setAnimeFormat, setAnimeReview,
    setAnimeSource, setArtist, setBannerImage, setBasedOnItemId, setBookFormat, setBookHighlights,
    setBookReview, setBookSource, setBookStatus, setBookmarkChapter, setBookmarkNote,
    setBundleContents, setCast, setChapterNotes, setReadingSessions, setChapters, setChaptersRead, setConsumed,
    setContentRating, setCountry, setCover, setCustomFields, setDeckCompat, setDemographic,
    setDescription, setDevs, setDirectors, setDiscCount, setDistributors, setDlcList,
    setDroppedAtEpisode, setDroppedReason, setDuration, setEditions, setAltCovers, setEndYear,
    setEpisodeDuration, setEpisodes, setEpisodesWatched, setFavoriteEpisode,
    setFavoriteEpisodeNote, setFinishedAt, setFranchise, setGameReview, setGameSource,
    setGameStatus, setGenres, setHasAddons, setHasChapters, setHasDlc, setHasEpisodes,
    setHasSeasons, setHasSpoilers, setHasTracks, setIsBundle, setIsbn, setLabel, setLanguage,
    setLibraryCustomValues, setListeningNote, setLogoImage, setMagazine, setMangaArtists,
    setMangaAuthors, setMangaDescription, setMangaReview, setMangaSource, setNovelFormat, setMangadexId, setMetronId,
    setMediaOwnership, setMovieBanner, setMovieDescription, setMovieReview, setMovieSource,
    setMusicReview, setMusicSource, setMusicType, setNetwork, setNotes, setNsfw, setOriginalWorkId,
    setOwnership, setPagesRead, setPartOfAlbum, setPartOfAlbumId, setPcgwPage, setExePath, setPlatforms,
    setPlayTime, setPlaythroughs, setProducers, setProductionCompanies, setProtonRating,
    setPubStatus, setPublisher, setPublishers, setPurchases, setRating, setReadingStatus,
    setRecommendedItems, setRelatedItems, setReleaseDate, setReleaseYear, setRewatches, setSaga,
    setSagaIndex, setSaveFiles, setScreenshots, setSeason, setSeasonYear, setSeasons,
    setSeriesDescription, setSeriesFormat, setSeriesReview, setSeriesStatus, setShowrunners,
    setSingleCovers, setStartDate, setStartYear, setStoreLinks, setStudios, setSuggestedTags,
    setTags, setTimesWatched, setTitle, setTotalChapters, setTotalEpisodes, setTotalPages,
    setTotalVolumesM, setTracks, setTranslator, setViewings, setVinylCondition,
    setVisualNovelStatus, setVnAliases, setVnCharacters, setVnCommunityRating, setVnCovers,
    setVnDescription, setVnDevStatus, setVnEditions, setVnEndings, setVnEngine, setVnLanguages,
    setVnLength, setVnLengthHours, setVnOriginalLanguage, setVnPublishers, setVnReview,
    setVnScreenshots, setVnStaff, setVndbId, setVolumeCovers, setVolumesRead, setWatchStatus,
    setWatchedWhere, setWriters, showrunners, singleCovers, startDate, startYear, storeLinks,
    studios, suggestedTags, tags, timesWatched, title, totalChapters, totalEpisodes, totalPages,
    totalVolumesM, tracks, translator, unitCount, viewings, vinylCondition, visualNovelStatus,
    vnAliases, vnCharacters, vnCommunityRating, vnCovers, vnDescription, vnDevStatus, vnEditions,
    wishlist, setWishlist, priceWatch, setPriceWatch, speedruns, setSpeedruns, physicalCopies, setPhysicalCopies, physicalVolumes, setPhysicalVolumes, licenses, setLicenses,
    vnEndings, vnEngine, vnLanguages, vnLength, vnLengthHours, vnOriginalLanguage, vnPublishers,
    vnReview, vnScreenshots, vnStaff, vndbId, volumeCovers, volumesRead, watchStatus, watchedWhere,
    writers,
  } = form

  // Tabs left with nothing to show (every field in them hidden).
  const [emptyTabs, setEmptyTabs] = useState('')
  useEffect(() => {
    if (emptyTabs.split(',').includes(editorTab)) setEditorTab('overview')
  }, [emptyTabs, editorTab, setEditorTab])

  // Toggle `.editor-hidden` per section based on the active tab, then keep
  // it in sync as fetchers add nodes post-render. Sections without
  // data-belongs-to default to 'notes'. attributes is deliberately not
  // observed so our own class writes don't self-trigger.
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.form[data-editor-tab]')
    if (!root) return
    const apply = () => {
      const headers = Array.from(root.querySelectorAll<HTMLElement>('.form-section-header'))
      if (headers.length === 0) return
      const firstHeader = headers[0]
      // Section 0 (fetch-metadata + basic-info block) shows only in overview.
      let node: ChildNode | null = root.firstChild
      while (node && node !== firstHeader) {
        if (node instanceof HTMLElement) node.classList.toggle('editor-hidden', editorTab !== 'overview')
        node = node.nextSibling
      }
      // Fields hidden in Settings → Library fields; a section with no
      // field left hides too, and a tab with no section left.
      const hidden = hiddenLabels(settings.hiddenFields?.[activeCategory])
      const tabHasContent = new Map<string, boolean>()
      const isOff = (g: Element, title: string) => hidden.has(fieldNameOf(g, title))
      for (let i = 0; i < headers.length; i++) {
        const h = headers[i]
        const belongsTo = h.getAttribute('data-belongs-to') ?? 'notes'
        const show = belongsTo === editorTab
        const title = h.querySelector('.form-section-title')?.textContent?.trim() ?? ''
        const next = headers[i + 1]
        let sectionHasContent = false
        let cur: ChildNode | null = h.nextSibling
        while (cur && cur !== next) {
          if (cur instanceof HTMLElement) {
            cur.classList.toggle('editor-hidden', !show)
            const groups = cur.matches('.field-group')
              ? [cur]
              : Array.from(cur.querySelectorAll('.field-group')).filter((g) => !g.parentElement?.closest('.field-group'))
            for (const g of groups) g.classList.toggle('field-off', isOff(g, title))
            const off = groups.length > 0 && groups.every((g) => g.classList.contains('field-off'))
            if (!cur.matches('.field-group')) cur.classList.toggle('field-off', off)
            if (!off && !cur.matches('.form-section-hint')) sectionHasContent = true
          }
          cur = cur.nextSibling
        }
        h.classList.toggle('editor-hidden', !show)
        h.classList.toggle('field-off', !sectionHasContent)
        tabHasContent.set(belongsTo, (tabHasContent.get(belongsTo) ?? false) || sectionHasContent)
      }
      // A tab no section belongs to is empty too.
      const empty = (['identity', 'progress', 'media', 'history', 'related', 'notes'] as const).filter((tab) => !tabHasContent.get(tab)).sort().join(',')
      setEmptyTabs((prev) => (prev === empty ? prev : empty))
      measure()
    }
    // Each section is drawn as a card (like Settings): the header's
    // ::before spans down to the lowest visible field of its section,
    // so the flat header-then-fields markup every library uses stays.
    const measure = () => {
      const headers = Array.from(root.querySelectorAll<HTMLElement>('.form-section-header'))
      headers.forEach((h, i) => {
        if (!h.offsetParent) return
        const next = headers[i + 1]
        let bottom = h.offsetTop + h.offsetHeight
        for (let cur = h.nextElementSibling; cur && cur !== next; cur = cur.nextElementSibling) {
          if (cur instanceof HTMLElement && cur.offsetParent) bottom = Math.max(bottom, cur.offsetTop + cur.offsetHeight)
        }
        const height = `${bottom - h.offsetTop}px`
        if (h.style.getPropertyValue('--section-h') !== height) h.style.setProperty('--section-h', height)
      })
    }
    apply()
    const observer = new MutationObserver(apply)
    observer.observe(root, { childList: true, subtree: true })
    // Fields growing (text areas, images loading, a narrower window) move the card edges.
    const resize = new ResizeObserver(measure)
    resize.observe(root)
    return () => { observer.disconnect(); resize.disconnect() }
  }, [editorTab, editingId, activeCategory, settings.hiddenFields])

  const isMobile = useIsMobile()
  const panelTitle = editingId ? t('Edit {label}', { label: current?.label }) : t('Add {label}', { label: current?.label })
  const saveAsTemplate = () => {
    const template = captureCurrentTemplate()
    setSettings((s) => ({
      ...s,
      itemTemplates: { ...(s.itemTemplates ?? {}), [activeCategory]: template },
    }))
    setToast(t('Template saved for {label}', { label: current?.label ?? t('this category') }))
  }
  const clearFields = () => askConfirm(t('Clear every field in this editor? The item stays in your library — Save changes only overwrites when you press it.'), () => resetForm())
  const moveTo = (c: Category) => askConfirm(
    t('Move "{title}" to {label}? Category-specific fields stay on the item and reappear if you move it back.', { title: title || 'this item', label: c.label }),
    () => {
      if (!editingId) return
      setItems((all) => all.map((it) => it.id === editingId ? { ...it, categoryId: c.id } : it))
      setCollections((all) => all.map((col) => col.categoryId === c.id ? col : { ...col, itemIds: col.itemIds.filter((id) => id !== editingId) }))
      setToast(t('Moved to {label}', { label: c.label }))
      closePanel()
    },
  )
  const otherLibraries = CATEGORIES.filter((c) => c.id !== activeCategory)

  return (
    <EditorLibraryContext.Provider value={activeCategory}>
    <EditorCustomStatusContext.Provider value={{ list: settings.customStatuses?.[activeCategory] ?? [], value: form.customStatus, set: form.setCustomStatus }}>
      <div className="panel-backdrop">
      <aside className="detail-panel fullscreen">
        {isMobile ? (
          <MobileEditorBar
            title={panelTitle}
            onBack={() => closePanel()}
            onSave={handleSave}
            saveLabel={editingId ? t('Save') : t('Add')}
            actions={[
              ...(!editingId ? [{ label: t('Save as template'), onClick: saveAsTemplate }] : []),
              { label: t('Clear fields'), onClick: clearFields },
              ...(editingId ? [
                { label: t('Move to library'), options: otherLibraries.map((c) => ({ label: c.label, onClick: () => moveTo(c) })) },
                { label: t('Delete'), danger: true, onClick: handleDeleteFromPanel },
              ] : []),
            ]}
          />
        ) : (
        <div className="panel-header">
        <h3>{panelTitle}</h3>
        <div className="panel-header-actions">
          {!editingId && (
            <button
              type="button"
              className="ghost-btn compact"
              title={t('Save the current status / tags / platforms as the default for new {label}', { label: current?.label ?? 'items' })}
              onClick={saveAsTemplate}
            >{t('Save as template')}</button>
          )}
          <button className="panel-close" onClick={() => closePanel()}>✕</button>
        </div>
      </div>
        )}
      <>
          <div className="edit-columns">
          <aside className="edit-preview-col">
            <div className="edit-preview-topbar">
              <span className="edit-preview-label">{t('Live preview')}</span>
              {editingItem && <span className="edit-preview-added">{t('Added {date}', { date: shortDate(new Date(editingItem.createdAt)) })}</span>}
            </div>
            <div className="edit-preview-toggle">
              <button type="button" className={editPreviewMode === 'card' ? 'active' : ''} onClick={() => setEditPreviewMode('card')}>{t('Card')}</button>
              <button type="button" className={editPreviewMode === 'detail' ? 'active' : ''} onClick={() => setEditPreviewMode('detail')}>{t('Detail')}</button>
            </div>
            {editPreviewMode === 'card' ? (
              <div className="edit-preview-frame card-mode list grid edit-preview-grid">
                <ItemCard
                  item={previewItem}
                  layout="grid"
                  onOpen={() => { /* preview only */ }}
                  onDelete={() => { /* preview only */ }}
                  gameFields={settings.gameFields}
                  musicFields={settings.musicFields}
                  mangaFields={settings.mangaFields}
                  movieFields={settings.movieFields}
                  animeFields={settings.animeFields}
                  seriesFields={settings.seriesFields}
                  bookFields={settings.bookFields}
                  vnFields={settings.vnFields}
                  collectionFields={settings.collectionFields}
                />
              </div>
            ) : (
              <div className="edit-preview-frame">
                <div className="edit-preview-detail">
                  {(isVideojuegos || activeCategory === 'peliculas' || activeCategory === 'series') && (
                    bannerImage || movieBanner
                      ? <div className="pd-banner"><img src={assetSrc(bannerImage || movieBanner)} alt="" />
                          {isVideojuegos && logoImage && (
                            <img className="pd-logo" src={assetSrc(logoImage)} alt="" />
                          )}
                        </div>
                      : <div className="pd-banner">{t('No banner')}
                          {isVideojuegos && logoImage && (
                            <img className="pd-logo" src={assetSrc(logoImage)} alt="" />
                          )}
                        </div>
                  )}
                  {isVideojuegos && logoImage && !bannerImage && (
                    <div className="pd-logo-row"><img src={assetSrc(logoImage)} alt="" /></div>
                  )}
                  <div className="pd-cover-row">
                    <div className={activeCategory === 'musica' ? 'pd-cover square' : 'pd-cover'}>
                      {cover ? <img src={assetSrc(cover)} alt="" /> : <span>{(title || '?').charAt(0).toUpperCase()}</span>}
                    </div>
                    <div className="pd-info">
                      <h3 className="pd-title">{title || t('Untitled')}</h3>
                      {alternativeTitles.length > 0 && (
                        <p className="pd-line pd-alt">{alternativeTitles.join(' · ')}</p>
                      )}
                      {activeCategory === 'musica' && artist && <p className="pd-line pd-strong">{artist}</p>}
                      {rating > 0 && <p className="pd-line"><RatingText value={rating} categoryId={activeCategory} /></p>}
                      {(() => {
                        const parts: string[] = []
                        if (releaseDate) parts.push(String(new Date(releaseDate).getFullYear()))
                        else if (releaseYear) parts.push(releaseYear)
                        if (activeCategory === 'musica' && musicType) parts.push(musicType)
                        if (activeCategory === 'peliculas' && duration) parts.push(`${duration} min`)
                        return parts.length > 0 ? <p className="pd-line">{parts.join(' · ')}</p> : null
                      })()}
                      {isVideojuegos && playTime && <p className="pd-line">{t('{playTime}h played', { playTime: playTime })}</p>}
                      {isVideojuegos && gameStatus && <p className="pd-line pd-status">{optionLabel(GAME_STATUS_OPTIONS, gameStatus)}</p>}
                      {activeCategory === 'peliculas' && consumed && <p className="pd-line pd-status">{t('Watched')}{timesWatched && ` · ${timesWatched}x`}</p>}
                      {(activeCategory === 'anime' || activeCategory === 'donghua') && (
                        <>
                          {watchStatus && <p className="pd-line pd-status">{optionLabel(ANIME_STATUS_OPTIONS, watchStatus)}</p>}
                          {(episodesWatched || totalEpisodes) && <p className="pd-line">{t('Episodes: {episodesWatched}', { episodesWatched: episodesWatched || '0' })}{totalEpisodes && ` / ${totalEpisodes}`}</p>}
                        </>
                      )}
                      {activeCategory === 'series' && (
                        <>
                          {seriesStatus && <p className="pd-line pd-status">{optionLabel(SERIES_STATUS_OPTIONS, seriesStatus)}</p>}
                          {(episodesWatched || totalEpisodes) && <p className="pd-line">{t('Episodes: {episodesWatched}', { episodesWatched: episodesWatched || '0' })}{totalEpisodes && ` / ${totalEpisodes}`}</p>}
                        </>
                      )}
                      {isMangaLike(activeCategory) && (
                        <>
                          {readingStatus && <p className="pd-line pd-status">{optionLabel(MANGA_STATUS_OPTIONS, readingStatus)}</p>}
                          {(chaptersRead || totalChapters) && <p className="pd-line">{t('Chapters: {chaptersRead}', { chaptersRead: chaptersRead || '0' })}{totalChapters && ` / ${totalChapters}`}</p>}
                          {(volumesRead || totalVolumesM) && <p className="pd-line">{t('Volumes: {volumesRead}', { volumesRead: volumesRead || '0' })}{totalVolumesM && ` / ${totalVolumesM}`}</p>}
                        </>
                      )}
                      {activeCategory === 'musica' && consumed && <p className="pd-line pd-status">{t('Listened')}</p>}
                    </div>
                  </div>

                  {/* Category-specific field rows */}
                  {isVideojuegos && (
                    <div className="pd-fields">
                      {devs.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Developers')}</span><span className="pd-val">{devs.join(', ')}</span></div>}
                      {publishers.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Publishers')}</span><span className="pd-val">{publishers.join(', ')}</span></div>}
                      {platforms.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Platforms')}</span><span className="pd-val">{platforms.join(', ')}</span></div>}
                      {genres.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Genres')}</span><span className="pd-val">{genres.join(', ')}</span></div>}
                      {ownership && <div className="pd-field-row"><span className="pd-key">{t('Ownership')}</span><span className="pd-val">{optionLabel(OWNERSHIP_OPTIONS, ownership)}</span></div>}
                      {gameSource && <div className="pd-field-row"><span className="pd-key">{t('Source')}</span><span className="pd-val">{optionLabel(GAME_SOURCE_OPTIONS, gameSource)}</span></div>}
                      {franchise && <div className="pd-field-row"><span className="pd-key">{t('Franchise')}</span><span className="pd-val">{franchise}</span></div>}
                      {(achievementsUnlocked || achievementsTotal) && <div className="pd-field-row"><span className="pd-key">{t('Achievements')}</span><span className="pd-val">{achievementsUnlocked || '0'} / {achievementsTotal || '?'}</span></div>}
                      {ageRating && <div className="pd-field-row"><span className="pd-key">{t('Age rating')}</span><span className="pd-val">{optionLabel(AGE_RATING_OPTIONS, ageRating)}</span></div>}
                      {hasDlc && dlcList.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('DLC')}</span><span className="pd-val">{dlcList.length}</span></div>}
                      {hasAddons && addonsList.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Addons')}</span><span className="pd-val">{addonsList.length}</span></div>}
                      {isBundle && bundleContents.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Bundle')}</span><span className="pd-val">{t('{bundleContents} games', { bundleContents: bundleContents.length })}</span></div>}
                    </div>
                  )}

                  {activeCategory === 'musica' && (
                    <div className="pd-fields">
                      {musicSource && <div className="pd-field-row"><span className="pd-key">{t('Source')}</span><span className="pd-val">{optionLabel(MUSIC_SOURCE_OPTIONS, musicSource)}</span></div>}
                      {genres.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Genres')}</span><span className="pd-val">{genres.join(', ')}</span></div>}
                      {label && <div className="pd-field-row"><span className="pd-key">{t('Label')}</span><span className="pd-val">{label}</span></div>}
                      {producers.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Producers')}</span><span className="pd-val">{producers.join(', ')}</span></div>}
                      {partOfAlbum && <div className="pd-field-row"><span className="pd-key">{t('Part of')}</span><span className="pd-val">{partOfAlbum}</span></div>}
                      {hasTracks && tracks.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Tracks')}</span><span className="pd-val">{tracks.length}</span></div>}
                      {editions.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Editions')}</span><span className="pd-val">{editions.length}</span></div>}
                      {singleCovers.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Singles')}</span><span className="pd-val">{singleCovers.length}</span></div>}
                    </div>
                  )}

                  {activeCategory === 'peliculas' && (
                    <div className="pd-fields">
                      {directors.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Directors')}</span><span className="pd-val">{directors.join(', ')}</span></div>}
                      {writers.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Writers')}</span><span className="pd-val">{writers.join(', ')}</span></div>}
                      {cast.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Cast')}</span><span className="pd-val">{cast.slice(0, 6).join(', ')}{cast.length > 6 && ` +${cast.length - 6}`}</span></div>}
                      {productionCompanies.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Production')}</span><span className="pd-val">{productionCompanies.join(', ')}</span></div>}
                      {distributors.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Distributed by')}</span><span className="pd-val">{distributors.join(', ')}</span></div>}
                      {genres.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Genres')}</span><span className="pd-val">{genres.join(', ')}</span></div>}
                      {movieSource && <div className="pd-field-row"><span className="pd-key">{t('Source')}</span><span className="pd-val">{optionLabel(MOVIE_SOURCE_OPTIONS, movieSource)}</span></div>}
                      {franchise && <div className="pd-field-row"><span className="pd-key">{t('Franchise')}</span><span className="pd-val">{franchise}</span></div>}
                      {contentRating && <div className="pd-field-row"><span className="pd-key">{t('Content rating')}</span><span className="pd-val">{contentRating}</span></div>}
                      {watchedWhere && <div className="pd-field-row"><span className="pd-key">{t('Watched on')}</span><span className="pd-val">{watchedWhere}</span></div>}
                    </div>
                  )}

                  {activeCategory === 'series' && (
                    <div className="pd-fields">
                      {directors.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Directors')}</span><span className="pd-val">{directors.join(', ')}</span></div>}
                      {showrunners.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Showrunners')}</span><span className="pd-val">{showrunners.join(', ')}</span></div>}
                      {writers.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Writers')}</span><span className="pd-val">{writers.join(', ')}</span></div>}
                      {cast.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Cast')}</span><span className="pd-val">{cast.slice(0, 6).join(', ')}{cast.length > 6 && ` +${cast.length - 6}`}</span></div>}
                      {network && <div className="pd-field-row"><span className="pd-key">{t('Network')}</span><span className="pd-val">{network}</span></div>}
                      {country && <div className="pd-field-row"><span className="pd-key">{t('Country')}</span><span className="pd-val">{country}</span></div>}
                      {language && <div className="pd-field-row"><span className="pd-key">{t('Language')}</span><span className="pd-val">{language}</span></div>}
                      {seriesFormat && <div className="pd-field-row"><span className="pd-key">{t('Format')}</span><span className="pd-val">{optionLabel(SERIES_FORMAT_OPTIONS, seriesFormat)}</span></div>}
                      {genres.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Genres')}</span><span className="pd-val">{genres.join(', ')}</span></div>}
                      {contentRating && <div className="pd-field-row"><span className="pd-key">{t('Content rating')}</span><span className="pd-val">{contentRating}</span></div>}
                      {hasSeasons && seasons.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Seasons')}</span><span className="pd-val">{seasons.length}</span></div>}
                    </div>
                  )}

                  {(activeCategory === 'anime' || activeCategory === 'donghua') && (
                    <div className="pd-fields">
                      {studios.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Studios')}</span><span className="pd-val">{studios.join(', ')}</span></div>}
                      {animeFormat && <div className="pd-field-row"><span className="pd-key">{t('Format')}</span><span className="pd-val">{optionLabel(ANIME_FORMAT_OPTIONS, animeFormat)}</span></div>}
                      {airingStatus && <div className="pd-field-row"><span className="pd-key">{t('Airing')}</span><span className="pd-val">{optionLabel(AIRING_STATUS_OPTIONS, airingStatus)}</span></div>}
                      {(season || seasonYear) && <div className="pd-field-row"><span className="pd-key">{t('Season')}</span><span className="pd-val">{optionLabel(ANIME_SEASON_OPTIONS, season)} {seasonYear}</span></div>}
                      {demographic && <div className="pd-field-row"><span className="pd-key">{t('Demographic')}</span><span className="pd-val">{optionLabel(DEMOGRAPHIC_OPTIONS, demographic)}</span></div>}
                      {animeSource && <div className="pd-field-row"><span className="pd-key">{t('Source')}</span><span className="pd-val">{optionLabel(ANIME_SOURCE_OPTIONS, animeSource)}</span></div>}
                      {ageRating && <div className="pd-field-row"><span className="pd-key">{t('Age rating')}</span><span className="pd-val">{optionLabel(AGE_RATING_OPTIONS, ageRating)}</span></div>}
                      {episodeDuration && <div className="pd-field-row"><span className="pd-key">{t('Ep. duration')}</span><span className="pd-val">{t('{episodeDuration} min', { episodeDuration: episodeDuration })}</span></div>}
                      {(airedFrom || airedTo) && <div className="pd-field-row"><span className="pd-key">{t('Aired')}</span><span className="pd-val">{airedFrom || '?'} → {airedTo || '?'}</span></div>}
                      {genres.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Genres')}</span><span className="pd-val">{genres.join(', ')}</span></div>}
                      {favoriteEpisode && <div className="pd-field-row"><span className="pd-key">{t('Fav episode')}</span><span className="pd-val">#{favoriteEpisode}{favoriteEpisodeNote && ` — ${favoriteEpisodeNote}`}</span></div>}
                      {hasEpisodes && episodes.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Episode list')}</span><span className="pd-val">{episodes.length}</span></div>}
                    </div>
                  )}

                  {isMangaLike(activeCategory) && (
                    <div className="pd-fields">
                      {mangaAuthors.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Authors')}</span><span className="pd-val">{mangaAuthors.join(', ')}</span></div>}
                      {mangaArtists.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Artists')}</span><span className="pd-val">{mangaArtists.join(', ')}</span></div>}
                      {magazine && <div className="pd-field-row"><span className="pd-key">{t('Magazine')}</span><span className="pd-val">{magazine}</span></div>}
                      {pubStatus && <div className="pd-field-row"><span className="pd-key">{t('Publication')}</span><span className="pd-val">{optionLabel(PUBLICATION_STATUS_OPTIONS, pubStatus)}</span></div>}
                      {activeCategory === 'light_novels' && novelFormat && <div className="pd-field-row"><span className="pd-key">{t('Format')}</span><span className="pd-val">{optionLabel(NOVEL_FORMAT_OPTIONS, novelFormat)}</span></div>}
                      {mangaSource && <div className="pd-field-row"><span className="pd-key">{t('Source')}</span><span className="pd-val">{optionLabel(MANGA_SOURCE_OPTIONS, mangaSource)}</span></div>}
                      {(startYear || endYear) && <div className="pd-field-row"><span className="pd-key">{t('Ran')}</span><span className="pd-val">{startYear || '?'} → {endYear || 'present'}</span></div>}
                      {genres.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Genres')}</span><span className="pd-val">{genres.join(', ')}</span></div>}
                      {ageRating && <div className="pd-field-row"><span className="pd-key">{t('Age rating')}</span><span className="pd-val">{optionLabel(AGE_RATING_OPTIONS, ageRating)}</span></div>}
                      {volumeCovers.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Vol. covers')}</span><span className="pd-val">{volumeCovers.length}</span></div>}
                      {hasChapters && chapters.length > 0 && <div className="pd-field-row"><span className="pd-key">{t('Chapter list')}</span><span className="pd-val">{chapters.length}</span></div>}
                    </div>
                  )}

                  {(description || mangaDescription || movieDescription || animeDescription || seriesDescription) && (
                    <div className="pd-section">
                      <span className="pd-section-label">{t('Description')}</span>
                      <p className="pd-desc">{description || mangaDescription || movieDescription || animeDescription || seriesDescription}</p>
                    </div>
                  )}

                  {(gameReview || musicReview || movieReview || animeReview || seriesReview || mangaReview) && (
                    <div className="pd-section">
                      <span className="pd-section-label">{t('Review{value}', { value: hasSpoilers ? t(' — contains spoilers') : '' })}</span>
                      <p className="pd-desc">{gameReview || musicReview || movieReview || animeReview || seriesReview || mangaReview}</p>
                    </div>
                  )}

                  {notes && (
                    <div className="pd-section">
                      <span className="pd-section-label">{t('Notes')}</span>
                      <div className="pd-desc" dangerouslySetInnerHTML={{ __html: renderMiniMarkdown(notes) }} />
                    </div>
                  )}

                  {relatedItems.length > 0 && (
                    <div className="pd-field-row"><span className="pd-key">{t('Related')}</span><span className="pd-val">{plural(relatedItems.length, '{n} item', '{n} items')}</span></div>
                  )}
                  {recommendedItems.length > 0 && (
                    <div className="pd-field-row"><span className="pd-key">{t('Recommendations')}</span><span className="pd-val">{recommendedItems.length}</span></div>
                  )}
                  {rewatches.length > 0 && (
                    <div className="pd-field-row"><span className="pd-key">{t('History log')}</span><span className="pd-val">{plural(rewatches.length, '{n} entry', '{n} entries')}</span></div>
                  )}

                  {tags.length > 0 && (
                    <div className="pd-tags">
                      {tags.map((t) => <span key={t} className="pd-tag">{t}</span>)}
                    </div>
                  )}
                  {editingId && (() => {
                    const groups = categoryCollections.filter((c) => c.itemIds.includes(editingId))
                    return groups.length > 0 ? (
                      <div className="pd-field-row"><span className="pd-key">{t('Groups')}</span><span className="pd-val">{groups.map((g) => g.name).join(', ')}</span></div>
                    ) : null
                  })()}
                </div>
              </div>
            )}
          </aside>
          <div className="edit-form-col">

            <div className="editor-tabs-bar" role="tablist">
              {(['overview','identity','progress','media','history','related','notes'] as const).filter((tab) => !emptyTabs.split(',').includes(tab)).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  className={editorTab === tab ? 'editor-tab active' : 'editor-tab'}
                  onClick={() => setEditorTab(tab)}
                >{t(editorTabLabel(activeCategory, tab))}</button>
              ))}
            </div>

            <div className="form" data-editor-tab={editorTab}>
              <div className="metadata-sources-panel">
                <div className="metadata-sources-header">
                  <span className="metadata-sources-title">{t('↗ Fetch metadata')}</span>
                  <span className="metadata-sources-hint">{t('Auto-fills title, cover, and category-specific fields')}</span>
                </div>
                <div className="metadata-sources-grid">
                  {/* Iterated from the fetcher registry — see
                      src/fetchers/registrations.tsx. Alphabetical by
                      label so ordering stays stable regardless of
                      registration order. */}
                  {getFetchersFor(activeCategory)
                    .slice()
                    .sort((a: FetcherRegistration, b: FetcherRegistration) => a.label.localeCompare(b.label))
                    .map((reg) => {
                      // Without its key the source still opens and explains
                      // where to add it; the card says so up front.
                      const ready = authReady(reg.auth, settings)
                      return (
                        <button
                          key={reg.id}
                          type="button"
                          className={`metadata-source-btn${ready ? '' : ' needs-key'}`}
                          onClick={() => setActiveFetcher(reg.id)}
                        >
                          <SourceLogo id={reg.id} />
                          <span className="ms-text">
                            <span className="ms-name">{reg.label}</span>
                            <span className="ms-desc">{ready ? resolveHint(reg, activeCategory) : t('Add its key in Settings → Integrations')}</span>
                          </span>
                        </button>
                      )
                    })}
                </div>
              </div>

              <div className="form-section-header" data-belongs-to="overview">
                <span className="form-section-title">{t('Basic info')}</span>
              </div>
              <div className="field-group">
                <label>{t('Title')}</label>
                <input
                  placeholder={t('Title — or paste an IGDB / TMDb / AniList / VNDB / MangaDex / OpenLibrary / Steam URL')}
                  value={title}
                  onChange={(e) => {
                    const v = e.target.value
                    // Paste-a-URL: recognize a fetcher URL and open its picker.
                    const available = getFetchersFor(activeCategory).map((r) => r.id)
                    const match = detectQuickAddUrl(v, available)
                    if (match) {
                      setTitle(match.query)
                      setActiveFetcher(match.fetcherId)
                      setToast(t('Opening {source} search…', { source: match.source }))
                    } else {
                      setTitle(v)
                    }
                  }}
                />
              </div>

              <div className="form-section-header" data-belongs-to="media">
                <span className="form-section-title">{t('Media')}</span>
                <span className="form-section-hint">
                  {isVideojuegos ? t('Cover · banner · logo')
                    : (activeCategory === 'peliculas' || activeCategory === 'series') ? t('Cover · backdrop')
                    : (isAnime || isMangaLike(activeCategory)) ? t('Cover · banner')
                    : t('Cover')}
                </span>
              </div>
              <div className="field-group image-drop" {...imageDropHandlers(setCover)}>
                <label>{t('Cover')}</label>
                <input
                  placeholder={cover.startsWith('data:') ? t('Image uploaded from your PC') : t('Image URL · drop here to upload')}
                  value={cover.startsWith('data:') ? '' : cover}
                  onChange={(e) => setCover(e.target.value)}
                />
                <div className="upload-row">
                  <button type="button" className="upload-btn" onClick={() => fileInputRef.current?.click()}>{t('Upload from PC')}</button>
                  {isVideojuegos && <button type="button" className="upload-btn" onClick={() => setSgdbOpen('grids')} title={t('Fetch from SteamGridDB')}>{t('↗ SteamGridDB')}</button>}
                  {cover && <button type="button" className="upload-btn clear" onClick={() => setCover('')}>{t('Clear')}</button>}
                </div>
                <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleCoverFile} />
              </div>

              {(activeCategory === 'peliculas' || isSeriesLike) && (
                <div className="field-group image-drop" {...imageDropHandlers(setMovieBanner)}>
                  <label>{t('Backdrop image')}</label>
                  <input
                    placeholder={movieBanner.startsWith('data:') ? t('Image uploaded from your PC') : t('Image URL')}
                    value={movieBanner.startsWith('data:') ? '' : movieBanner}
                    onChange={(e) => setMovieBanner(e.target.value)}
                  />
                  <div className="upload-row">
                    <button type="button" className="upload-btn" onClick={() => movieBannerFileInputRef.current?.click()}>{t('Upload from PC')}</button>
                    {movieBanner && <button type="button" className="upload-btn clear" onClick={() => setMovieBanner('')}>{t('Clear')}</button>}
                  </div>
                  <input type="file" accept="image/*" ref={movieBannerFileInputRef} style={{ display: 'none' }} onChange={handleMovieBannerFile} />
                </div>
              )}

              {(isAnime || isMangaLike(activeCategory)) && (
                <div className="field-group image-drop" {...imageDropHandlers(setBannerImage)}>
                  <label>{t('Banner image')}</label>
                  <input
                    placeholder={bannerImage.startsWith('data:') ? t('Image uploaded from your PC') : t('Image URL')}
                    value={bannerImage.startsWith('data:') ? '' : bannerImage}
                    onChange={(e) => setBannerImage(e.target.value)}
                  />
                  <div className="upload-row">
                    <button type="button" className="upload-btn" onClick={() => bannerFileInputRef.current?.click()}>{t('Upload from PC')}</button>
                    {bannerImage && <button type="button" className="upload-btn clear" onClick={() => setBannerImage('')}>{t('Clear')}</button>}
                  </div>
                  <input type="file" accept="image/*" ref={bannerFileInputRef} style={{ display: 'none' }} onChange={handleBannerFile} />
                </div>
              )}

              {isVideojuegos && (
                <>
                  <div className="field-group image-drop" {...imageDropHandlers(setBannerImage)}>
                    <label>{t('Banner image')}</label>
                    <input
                      placeholder={bannerImage.startsWith('data:') ? t('Image uploaded from your PC') : t('Image URL')}
                      value={bannerImage.startsWith('data:') ? '' : bannerImage}
                      onChange={(e) => setBannerImage(e.target.value)}
                    />
                    <div className="upload-row">
                      <button type="button" className="upload-btn" onClick={() => bannerFileInputRef.current?.click()}>{t('Upload from PC')}</button>
                      <button type="button" className="upload-btn" onClick={() => setSgdbOpen('heroes')} title={t('Fetch from SteamGridDB')}>{t('↗ SteamGridDB')}</button>
                      {bannerImage && <button type="button" className="upload-btn clear" onClick={() => setBannerImage('')}>{t('Clear')}</button>}
                    </div>
                    <input type="file" accept="image/*" ref={bannerFileInputRef} style={{ display: 'none' }} onChange={handleBannerFile} />
                  </div>
                  <div className="field-group image-drop" {...imageDropHandlers(setLogoImage)}>
                    <label>{t('Logo image')}</label>
                    <input
                      placeholder={logoImage.startsWith('data:') ? t('Image uploaded from your PC') : t('Image URL')}
                      value={logoImage.startsWith('data:') ? '' : logoImage}
                      onChange={(e) => setLogoImage(e.target.value)}
                    />
                    <div className="upload-row">
                      <button type="button" className="upload-btn" onClick={() => logoFileInputRef.current?.click()}>{t('Upload from PC')}</button>
                      <button type="button" className="upload-btn" onClick={() => setSgdbOpen('logos')} title={t('Fetch from SteamGridDB')}>{t('↗ SteamGridDB')}</button>
                      {logoImage && <button type="button" className="upload-btn clear" onClick={() => setLogoImage('')}>{t('Clear')}</button>}
                    </div>
                    <input type="file" accept="image/*" ref={logoFileInputRef} style={{ display: 'none' }} onChange={handleLogoFile} />
                  </div>
                </>
              )}

              {isVideojuegos && (
                <GameEditorSection
                  achievementAccounts={settings}
                  title={title}
                  editingId={editingId}
                  items={items}
                  activeCategory={activeCategory}
                  relatedCrossLibraryOptions={relatedCrossLibraryOptions}
                  devs={devs} setDevs={setDevs}
                  publishers={publishers} setPublishers={setPublishers}
                  achievementsUnlocked={achievementsUnlocked} setAchievementsUnlocked={setAchievementsUnlocked}
                  achievementsTotal={achievementsTotal} setAchievementsTotal={setAchievementsTotal}
                  releaseDate={releaseDate} setReleaseDate={setReleaseDate}
                  description={description} setDescription={setDescription}
                  platforms={platforms} setPlatforms={setPlatforms}
                  ownership={ownership} setOwnership={setOwnership}
                  gameStatus={gameStatus} setGameStatus={setGameStatus}
                  playTime={playTime} handlePlayTimeChange={handlePlayTimeChange}
                  hasDlc={hasDlc} setHasDlc={setHasDlc} dlcList={dlcList} setDlcList={setDlcList}
                  hasAddons={hasAddons} setHasAddons={setHasAddons} addonsList={addonsList} setAddonsList={setAddonsList}
                  isBundle={isBundle} setIsBundle={setIsBundle} bundleContents={bundleContents} setBundleContents={setBundleContents} setBundleSgdbFor={setBundleSgdbFor}
                  editions={editions} setEditions={setEditions}
                  cover={cover} setCover={setCover} altCovers={altCovers} setAltCovers={setAltCovers}
                  pcgwPage={pcgwPage} setPcgwPage={setPcgwPage}
                  exePath={exePath} setExePath={setExePath}
                  saveFiles={saveFiles} setSaveFiles={setSaveFiles}
                  achievementsList={achievementsList} setAchievementsList={setAchievementsList}
                  screenshots={screenshots} setScreenshots={setScreenshots}
                  rating={rating} setRating={setRating}
                  finishedAt={finishedAt} setFinishedAt={setFinishedAt}
                  alternativeTitles={alternativeTitles} setAlternativeTitles={setAlternativeTitles}
                  genres={genres} setGenres={setGenres}
                  gameSource={gameSource} setGameSource={setGameSource}
                  ageRating={ageRating} setAgeRating={setAgeRating}
                  originalWorkId={originalWorkId} setOriginalWorkId={setOriginalWorkId}
                  franchise={franchise} setFranchise={setFranchise}
                  gameReview={gameReview} setGameReview={setGameReview}
                  hasSpoilers={hasSpoilers} setHasSpoilers={setHasSpoilers}
                  rewatches={rewatches} setRewatches={setRewatches}
                  relatedItems={relatedItems} setRelatedItems={setRelatedItems}
                  recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
                  playthroughs={playthroughs} setPlaythroughs={setPlaythroughs}
                  storeLinks={storeLinks} setStoreLinks={setStoreLinks}
                  purchases={purchases} setPurchases={setPurchases}
                  deckCompat={deckCompat} setDeckCompat={setDeckCompat}
                  protonRating={protonRating} setProtonRating={setProtonRating}
                  wishlist={wishlist} setWishlist={setWishlist}
                  priceWatch={priceWatch} setPriceWatch={setPriceWatch}
                  priceSettings={{ itadApiKey: settings.itadApiKey, priceCountry: settings.priceCountry }}
                  speedruns={speedruns} setSpeedruns={setSpeedruns}
                  physicalCopies={physicalCopies} setPhysicalCopies={setPhysicalCopies}
                  speedrunUser={settings.speedrunUser}
                />
              )}

              {activeCategory === 'peliculas' && (
                <MovieEditorSection
                  editingId={editingId}
                  items={items}
                  relatedCrossLibraryOptions={relatedCrossLibraryOptions}
                  directors={directors} setDirectors={setDirectors}
                  writers={writers} setWriters={setWriters}
                  cast={cast} setCast={setCast}
                  productionCompanies={productionCompanies} setProductionCompanies={setProductionCompanies}
                  distributors={distributors} setDistributors={setDistributors}
                  movieDescription={movieDescription} setMovieDescription={setMovieDescription}
                  genres={genres} setGenres={setGenres}
                  releaseDate={releaseDate} setReleaseDate={setReleaseDate}
                  releaseYear={releaseYear} setReleaseYear={setReleaseYear}
                  duration={duration} setDuration={setDuration}
                  franchise={franchise} setFranchise={setFranchise}
                  consumed={consumed} setConsumed={setConsumed}
                  timesWatched={timesWatched} setTimesWatched={setTimesWatched}
                  watchedWhere={watchedWhere} setWatchedWhere={setWatchedWhere}
                  rating={rating} setRating={setRating}
                  finishedAt={finishedAt} setFinishedAt={setFinishedAt}
                  alternativeTitles={alternativeTitles} setAlternativeTitles={setAlternativeTitles}
                  movieSource={movieSource} setMovieSource={setMovieSource}
                  contentRating={contentRating} setContentRating={setContentRating}
                  movieReview={movieReview} setMovieReview={setMovieReview}
                  hasSpoilers={hasSpoilers} setHasSpoilers={setHasSpoilers}
                  rewatches={rewatches} setRewatches={setRewatches}
                  relatedItems={relatedItems} setRelatedItems={setRelatedItems}
                  recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
                  yearHandler={yearHandler}
                  intHandler={intHandler}
                />
              )}

              {activeCategory === 'peliculas' && (
                <MovieViewingsEditor
                  viewings={viewings}
                  onChange={setViewings}
                />
              )}

              {isSeriesLike && (
                <SeriesEditorSection
                  editingId={editingId}
                  items={items}
                  relatedCrossLibraryOptions={relatedCrossLibraryOptions}
                  seriesDescription={seriesDescription} setSeriesDescription={setSeriesDescription}
                  directors={directors} setDirectors={setDirectors}
                  showrunners={showrunners} setShowrunners={setShowrunners}
                  writers={writers} setWriters={setWriters}
                  cast={cast} setCast={setCast}
                  genres={genres} setGenres={setGenres}
                  seriesStatus={seriesStatus} setSeriesStatus={setSeriesStatus}
                  seriesFormat={seriesFormat} setSeriesFormat={setSeriesFormat}
                  network={network} setNetwork={setNetwork}
                  watchedWhere={watchedWhere} setWatchedWhere={setWatchedWhere}
                  country={country} setCountry={setCountry}
                  language={language} setLanguage={setLanguage}
                  contentRating={contentRating} setContentRating={setContentRating}
                  unitCount={unitCount} handleUnitCountChange={handleUnitCountChange}
                  totalEpisodes={totalEpisodes} setTotalEpisodes={setTotalEpisodes}
                  episodesWatched={episodesWatched} setEpisodesWatched={setEpisodesWatched}
                  episodeDuration={episodeDuration} setEpisodeDuration={setEpisodeDuration}
                  startYear={startYear} setStartYear={setStartYear}
                  endYear={endYear} setEndYear={setEndYear}
                  airedFrom={airedFrom} setAiredFrom={setAiredFrom}
                  airedTo={airedTo} setAiredTo={setAiredTo}
                  startDate={startDate} setStartDate={setStartDate}
                  finishedAt={finishedAt} setFinishedAt={setFinishedAt}
                  franchise={franchise} setFranchise={setFranchise}
                  rating={rating} setRating={setRating}
                  seriesReview={seriesReview} setSeriesReview={setSeriesReview}
                  hasSpoilers={hasSpoilers} setHasSpoilers={setHasSpoilers}
                  rewatches={rewatches} setRewatches={setRewatches}
                  relatedItems={relatedItems} setRelatedItems={setRelatedItems}
                  recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
                  hasSeasons={hasSeasons} setHasSeasons={setHasSeasons}
                  seasons={seasons} setSeasons={setSeasons}
                  yearHandler={yearHandler}
                  intHandler={intHandler}
                />
              )}

          {isAnime && (
            <AnimeEditorSection
              editingId={editingId}
              activeCategory={activeCategory}
              items={items}
              relatedCrossLibraryOptions={relatedCrossLibraryOptions}
              studios={studios} setStudios={setStudios}
              animeDescription={animeDescription} setAnimeDescription={setAnimeDescription}
              genres={genres} setGenres={setGenres}
              animeFormat={animeFormat} setAnimeFormat={setAnimeFormat}
              season={season} setSeason={setSeason}
              seasonYear={seasonYear} setSeasonYear={setSeasonYear}
              demographic={demographic} setDemographic={setDemographic}
              watchStatus={watchStatus} setWatchStatus={setWatchStatus}
              airingStatus={airingStatus} setAiringStatus={setAiringStatus}
              airingDay={airingDay} setAiringDay={setAiringDay}
              episodesWatched={episodesWatched} setEpisodesWatched={setEpisodesWatched}
              totalEpisodes={totalEpisodes} setTotalEpisodes={setTotalEpisodes}
              startDate={startDate} setStartDate={setStartDate}
              finishedAt={finishedAt} setFinishedAt={setFinishedAt}
              rating={rating} setRating={setRating}
              alternativeTitles={alternativeTitles} setAlternativeTitles={setAlternativeTitles}
              animeSource={animeSource} setAnimeSource={setAnimeSource}
              ageRating={ageRating} setAgeRating={setAgeRating}
              episodeDuration={episodeDuration} setEpisodeDuration={setEpisodeDuration}
              airedFrom={airedFrom} setAiredFrom={setAiredFrom}
              airedTo={airedTo} setAiredTo={setAiredTo}
              favoriteEpisode={favoriteEpisode} setFavoriteEpisode={setFavoriteEpisode}
              favoriteEpisodeNote={favoriteEpisodeNote} setFavoriteEpisodeNote={setFavoriteEpisodeNote}
              droppedAtEpisode={droppedAtEpisode} setDroppedAtEpisode={setDroppedAtEpisode}
              droppedReason={droppedReason} setDroppedReason={setDroppedReason}
              animeReview={animeReview} setAnimeReview={setAnimeReview}
              hasSpoilers={hasSpoilers} setHasSpoilers={setHasSpoilers}
              franchise={franchise} setFranchise={setFranchise}
              rewatches={rewatches} setRewatches={setRewatches}
              relatedItems={relatedItems} setRelatedItems={setRelatedItems}
              recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
              hasEpisodes={hasEpisodes} setHasEpisodes={setHasEpisodes}
              episodes={episodes} setEpisodes={setEpisodes}
              yearHandler={yearHandler}
              intHandler={intHandler}
            />
          )}

          {isManga && (
            <MangaEditorSection
              editingId={editingId}
              items={items}
              relatedCrossLibraryOptions={relatedCrossLibraryOptions}
              mangaAuthors={mangaAuthors} setMangaAuthors={setMangaAuthors}
              mangaArtists={mangaArtists} setMangaArtists={setMangaArtists}
              mangaDescription={mangaDescription} setMangaDescription={setMangaDescription}
              genres={genres} setGenres={setGenres}
              pubStatus={pubStatus} setPubStatus={setPubStatus}
              readingStatus={readingStatus} setReadingStatus={setReadingStatus}
              chaptersRead={chaptersRead} setChaptersRead={setChaptersRead}
              totalChapters={totalChapters} setTotalChapters={setTotalChapters}
              volumesRead={volumesRead} setVolumesRead={setVolumesRead}
              totalVolumesM={totalVolumesM} setTotalVolumesM={setTotalVolumesM}
              releaseDate={releaseDate} setReleaseDate={setReleaseDate}
              startDate={startDate} setStartDate={setStartDate}
              finishedAt={finishedAt} setFinishedAt={setFinishedAt}
              rating={rating} setRating={setRating}
              alternativeTitles={alternativeTitles} setAlternativeTitles={setAlternativeTitles}
              mangaSource={mangaSource} setMangaSource={setMangaSource}
              novelFormat={novelFormat} setNovelFormat={setNovelFormat}
              ageRating={ageRating} setAgeRating={setAgeRating}
              magazine={magazine} setMagazine={setMagazine}
              mediaOwnership={mediaOwnership} setMediaOwnership={setMediaOwnership}
              physicalVolumes={physicalVolumes} setPhysicalVolumes={setPhysicalVolumes}
              licenses={licenses} setLicenses={setLicenses}
              licenseItem={{ title, categoryId: activeCategory, alternativeTitles, releaseYear, mangaupdatesId: items.find((i) => i.id === editingId)?.mangaupdatesId }}
              mangadexId={mangadexId} setMangadexId={setMangadexId}
              metronId={metronId} setMetronId={setMetronId}
              mangaReview={mangaReview} setMangaReview={setMangaReview}
              hasSpoilers={hasSpoilers} setHasSpoilers={setHasSpoilers}
              rewatches={rewatches} setRewatches={setRewatches}
              franchise={franchise} setFranchise={setFranchise}
              relatedItems={relatedItems} setRelatedItems={setRelatedItems}
              recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
              hasChapters={hasChapters} setHasChapters={setHasChapters}
              chapters={chapters} setChapters={setChapters}
              volumeCovers={volumeCovers} setVolumeCovers={setVolumeCovers}
              intHandler={intHandler}
            />
          )}

          {isManga && (
            <div className="field-group manga-bookmark">
              <label>{t('Bookmark')}</label>
              <p className="hint">{t('Where you left off — a chapter cursor plus a short note so you can pick right back up next time.')}</p>
              <div className="manga-bookmark-row">
                <input
                  placeholder={t('Chapter (e.g. 47, 47.5, Vol 8 Ch 2)')}
                  value={bookmarkChapter}
                  onChange={(e) => setBookmarkChapter(e.target.value)}
                />
                <input
                  placeholder={t('Note — last panel of the arc, cliffhanger, page number…')}
                  value={bookmarkNote}
                  onChange={(e) => setBookmarkNote(e.target.value)}
                />
              </div>
            </div>
          )}

          {activeCategory === 'visual_novels' && (
            <VisualNovelEditorSection
              editingId={editingId}
              items={items}
              relatedCrossLibraryOptions={relatedCrossLibraryOptions}
              visualNovelStatus={visualNovelStatus} setVisualNovelStatus={setVisualNovelStatus}
              vnDescription={vnDescription} setVnDescription={setVnDescription}
              devs={devs} setDevs={setDevs}
              publishers={publishers} setPublishers={setPublishers}
              vnPublishers={vnPublishers} setVnPublishers={setVnPublishers}
              vnEngine={vnEngine} setVnEngine={setVnEngine}
              vnLength={vnLength} setVnLength={setVnLength}
              vnLengthHours={vnLengthHours} setVnLengthHours={setVnLengthHours}
              vnCommunityRating={vnCommunityRating} setVnCommunityRating={setVnCommunityRating}
              vnDevStatus={vnDevStatus} setVnDevStatus={setVnDevStatus}
              vnOriginalLanguage={vnOriginalLanguage} setVnOriginalLanguage={setVnOriginalLanguage}
              vnLanguages={vnLanguages} setVnLanguages={setVnLanguages}
              vnAliases={vnAliases} setVnAliases={setVnAliases}
              platforms={platforms} setPlatforms={setPlatforms}
              existingPlatforms={Array.from(new Set(items.flatMap((i) => i.platforms ?? [])))}
              releaseDate={releaseDate} setReleaseDate={setReleaseDate}
              releaseYear={releaseYear} setReleaseYear={setReleaseYear}
              playTime={playTime} setPlayTime={setPlayTime}
              startDate={startDate} setStartDate={setStartDate}
              finishedAt={finishedAt} setFinishedAt={setFinishedAt}
              rating={rating} setRating={setRating}
              nsfw={nsfw} setNsfw={setNsfw}
              vnStaff={vnStaff} setVnStaff={setVnStaff}
              vnCharacters={vnCharacters} setVnCharacters={setVnCharacters}
              vnCovers={vnCovers} setVnCovers={setVnCovers}
              vnEditions={vnEditions} setVnEditions={setVnEditions}
              vnScreenshots={vnScreenshots} setVnScreenshots={setVnScreenshots}
              cover={cover} setCover={setCover}
              vnReview={vnReview} setVnReview={setVnReview}
              hasSpoilers={hasSpoilers} setHasSpoilers={setHasSpoilers}
              rewatches={rewatches} setRewatches={setRewatches}
              vndbId={vndbId} setVndbId={setVndbId}
              relatedItems={relatedItems} setRelatedItems={setRelatedItems}
              recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
            />
          )}

          {activeCategory === 'visual_novels' && (
            <VnEndingsEditor
              endings={vnEndings}
              onChange={setVnEndings}
            />
          )}

          {activeCategory === 'libros' && (
            <BookEditorSection
              editingId={editingId}
              items={items}
              relatedCrossLibraryOptions={relatedCrossLibraryOptions}
              bookStatus={bookStatus} setBookStatus={setBookStatus}
              mangaAuthors={mangaAuthors} setMangaAuthors={setMangaAuthors}
              bookFormat={bookFormat} setBookFormat={setBookFormat}
              pubStatus={pubStatus} setPubStatus={setPubStatus}
              publisher={publisher} setPublisher={setPublisher}
              isbn={isbn} setIsbn={setIsbn}
              saga={saga} setSaga={setSaga}
              sagaIndex={sagaIndex} setSagaIndex={setSagaIndex}
              bookSource={bookSource} setBookSource={setBookSource}
              translator={translator} setTranslator={setTranslator}
              description={description} setDescription={setDescription}
              pagesRead={pagesRead} setPagesRead={setPagesRead}
              totalPages={totalPages} setTotalPages={setTotalPages}
              startDate={startDate} setStartDate={setStartDate}
              rating={rating} setRating={setRating}
              finishedAt={finishedAt} setFinishedAt={setFinishedAt}
              bookReview={bookReview} setBookReview={setBookReview}
              hasSpoilers={hasSpoilers} setHasSpoilers={setHasSpoilers}
              chapterNotes={chapterNotes} setChapterNotes={setChapterNotes}
              readingSessions={readingSessions} setReadingSessions={setReadingSessions}
              rewatches={rewatches} setRewatches={setRewatches}
              franchise={franchise} setFranchise={setFranchise}
              relatedItems={relatedItems} setRelatedItems={setRelatedItems}
              recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
            />
          )}

          {isCollectibleCategory(activeCategory) && (
            <CollectibleEditorSection
              library={activeCategory}
              editingId={editingId}
              items={items}
              relatedCrossLibraryOptions={relatedCrossLibraryOptions}
              collectible={collectible} setCollectible={setCollectible}
              description={description} setDescription={setDescription}
              releaseDate={releaseDate} setReleaseDate={setReleaseDate}
              releaseYear={releaseYear} setReleaseYear={setReleaseYear}
              genres={genres} setGenres={setGenres}
              publishers={publishers} setPublishers={setPublishers}
              rating={rating} setRating={setRating}
              franchise={franchise} setFranchise={setFranchise}
              relatedItems={relatedItems} setRelatedItems={setRelatedItems}
              recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
            />
          )}

          {activeCategory === 'libros' && (
            <BookHighlightsEditor
              highlights={bookHighlights}
              onChange={setBookHighlights}
            />
          )}

              {activeCategory === 'musica' && (
                <MusicEditorSection
                  title={title}
                  editingId={editingId}
                  items={items}
                  relatedCrossLibraryOptions={relatedCrossLibraryOptions}
                  artist={artist} setArtist={setArtist}
                  alternativeTitles={alternativeTitles} setAlternativeTitles={setAlternativeTitles}
                  musicType={musicType} setMusicType={setMusicType}
                  musicSource={musicSource} setMusicSource={setMusicSource}
                  vinylCondition={vinylCondition} setVinylCondition={setVinylCondition}
                  mediaOwnership={mediaOwnership} setMediaOwnership={setMediaOwnership}
                  discCount={discCount} setDiscCount={setDiscCount}
                  producers={producers} setProducers={setProducers}
                  releaseDate={releaseDate} setReleaseDate={setReleaseDate}
                  releaseYear={releaseYear} setReleaseYear={setReleaseYear}
                  genres={genres} setGenres={setGenres}
                  label={label} setLabel={setLabel}
                  consumed={consumed} setConsumed={setConsumed}
                  hasTracks={hasTracks} setHasTracks={setHasTracks}
                  tracks={tracks} setTracks={setTracks}
                  rating={rating} setRating={setRating}
                  finishedAt={finishedAt} setFinishedAt={setFinishedAt}
                  singleCovers={singleCovers} setSingleCovers={setSingleCovers}
                  editions={editions} setEditions={setEditions}
                  partOfAlbumId={partOfAlbumId} setPartOfAlbumId={setPartOfAlbumId}
                  partOfAlbum={partOfAlbum} setPartOfAlbum={setPartOfAlbum}
                  musicReview={musicReview} setMusicReview={setMusicReview}
                  hasSpoilers={hasSpoilers} setHasSpoilers={setHasSpoilers}
                  rewatches={rewatches} setRewatches={setRewatches}
                  relatedItems={relatedItems} setRelatedItems={setRelatedItems}
                  recommendedItems={recommendedItems} setRecommendedItems={setRecommendedItems}
                  yearHandler={yearHandler}
                />
              )}

              {activeCategory === 'musica' && (
                <div className="field-group listening-note">
                  <label>{t('Listening note')}</label>
                  <p className="hint">{t('A quick anecdote — where you were the first time you heard it, what mood it belongs to, a friend who put you on. Different from Review; this one is for the memory.')}</p>
                  <textarea
                    rows={3}
                    value={listeningNote}
                    onChange={(e) => setListeningNote(e.target.value)}
                    placeholder={t('First time I heard this was at Sam\'s beach house 2022…')}
                  />
                </div>
              )}

              <div className="form-section-header" data-belongs-to="notes">
                <span className="form-section-title">{t('Notes, tags & groups')}</span>
              </div>
              <div className="field-group">
                <label>{activeCategory === 'peliculas' ? t('Review') : t('Notes (supports **bold**, *italic*, and "- " lists)')}</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
                {notes.trim() && <div className="notes-preview" dangerouslySetInnerHTML={{ __html: renderMiniMarkdown(notes) }} />}
              </div>

              {editingId && (
                <div className="field-group">
                  <label>{t('Groups')}</label>
                  <div className="pills">
                    {categoryCollections.length === 0 && <span className="hint">{t('No groups here yet.')}</span>}
                    {categoryCollections.map((c) => (
                      <button key={c.id} type="button" className={c.itemIds.includes(editingId) ? 'pill active' : 'pill'} onClick={() => handleToggleItemInCollection(c.id, editingId)}>
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <TagEditor
                tags={tags}
                onAdd={(t) => setTags((prev) => prev.includes(t) ? prev : [...prev, t])}
                onRemove={(i) => setTags((prev) => prev.filter((_, idx) => idx !== i))}
              />

              {suggestedTags.length > 0 && (
                <div className="tag-suggestions">
                  <div className="tag-suggestions-header">
                    <span>{t('Suggested from the last fetch')}</span>
                    <button
                      type="button"
                      className="tag-suggestions-dismiss-all"
                      onClick={() => setSuggestedTags([])}
                      title={t('Dismiss all suggestions')}
                    >{t('Dismiss all')}</button>
                  </div>
                  <div className="tag-suggestions-chips">
                    {suggestedTags.map((tag) => (
                      <span key={tag} className="tag-suggestion-chip">
                        <button
                          type="button"
                          className="tag-suggestion-accept"
                          onClick={() => {
                            setTags((prev) => prev.includes(tag) ? prev : [...prev, tag])
                            setSuggestedTags((prev) => prev.filter((x) => x !== tag))
                          }}
                          title={t('Accept "{tag}" as a tag', { tag: tag })}
                        >+ {tag}</button>
                        <button
                          type="button"
                          className="tag-suggestion-dismiss"
                          onClick={() => setSuggestedTags((prev) => prev.filter((x) => x !== tag))}
                          title={t('Dismiss')}
                        >✕</button>
                      </span>
                    ))}
                    <button
                      type="button"
                      className="tag-suggestion-accept-all"
                      onClick={() => {
                        setTags((prev) => {
                          const set = new Set(prev)
                          for (const t of suggestedTags) set.add(t)
                          return Array.from(set)
                        })
                        setSuggestedTags([])
                      }}
                      title={t('Accept every suggestion')}
                    >{t('Accept all')}</button>
                  </div>
                </div>
              )}

              <LibraryCustomFieldsSection
                defs={settings.libraryCustomFields?.[activeCategory] ?? []}
                values={libraryCustomValues}
                onChange={setLibraryCustomValues}
              />

              <div className="field-group">
                <label>{t('Custom fields — your own key/value pairs')}</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {customFields.map((f, i) => (
                    <div key={f.id} style={{ display: 'flex', gap: 6 }}>
                      <input
                        value={f.key}
                        onChange={(e) => setCustomFields((prev) => prev.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))}
                        placeholder={t('Key (e.g. My score)')}
                        style={{ flex: '0 0 30%' }}
                      />
                      <input
                        value={f.value}
                        onChange={(e) => setCustomFields((prev) => prev.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                        placeholder={t('Value')}
                        style={{ flex: 1 }}
                      />
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => setCustomFields((prev) => prev.filter((_, j) => j !== i))}
                        title={t('Remove')}
                      >✕</button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="secondary-btn"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => setCustomFields((prev) => [...prev, { id: crypto.randomUUID(), key: '', value: '' }])}
                  >{t('+ Add field')}</button>
                </div>
              </div>
              <div className="field-group">
                <label>{t('Adapted from another library item')}</label>
                <p className="hint" style={{ margin: '2px 0 6px' }}>{t('Link this item to the original work it\'s based on — anime → manga, movie → book, series → comic, game → novel, etc. The reverse edge ("Adapted as") shows on the source item automatically.')}</p>
                <BasedOnPicker
                  currentItemId={editingId ?? undefined}
                  value={basedOnItemId}
                  onChange={setBasedOnItemId}
                  allItems={items}
                />
              </div>
            </div>
          </div>
          </div>

          {!isMobile && (
          <div className="panel-footer">
            {editingId && <button className="danger" onClick={handleDeleteFromPanel}>{t('Delete')}</button>}
            <button type="button" className="ghost" onClick={clearFields}>{t('Clear fields')}</button>
            {editingId && (
              <div className="bulk-drop">
                <button type="button" className="ghost" onClick={() => setMoveMenuOpen((v) => !v)}>{t('Move to library ▾')}</button>
                {moveMenuOpen && (
                  <div className="bulk-menu">
                    {otherLibraries.map((c) => (
                      <button key={c.id} type="button" onClick={() => { setMoveMenuOpen(false); moveTo(c) }}>{c.label}</button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="panel-footer-right">
              <button className="ghost" onClick={() => closePanel()}>{t('Cancel')}</button>
              <button className="primary" onClick={handleSave}>{editingId ? t('Save changes') : t('Add')}</button>
            </div>
          </div>
          )}
        </>
    </aside>
    </div>
    </EditorCustomStatusContext.Provider>
    </EditorLibraryContext.Provider>
  )
}
