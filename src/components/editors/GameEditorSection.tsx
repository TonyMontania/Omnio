// Games-specific slice of the item editor form. Same extraction pattern
// as MusicEditorSection — all state stays on App.tsx, this component
// takes value + setter for every field it renders. See that file's
// header comment for the design rationale.

import { XIcon } from '../../icons'
import StatusSelect from './StatusSelect'
import type { AgeRating, AlbumEdition, AltCover, DeckCompat, DlcEntry, BundleGame, GameSource, GameStatus, Item, Ownership, Platform, Playthrough, ProtonRating, Purchase, RelatedItem, RewatchEntry, SaveFile, StoreLink, Achievement, Screenshot } from '../../types'
import { OWNERSHIP_OPTIONS, GAME_STATUS_OPTIONS, GAME_SOURCE_OPTIONS, AGE_RATING_OPTIONS } from '../../types'
import TagEditor from './TagEditor'
import PlatformEditor from './PlatformEditor'
import RatingPicker from './RatingPicker'
import RewatchListEditor from './RewatchListEditor'
import RelatedListEditor from './RelatedListEditor'
import RecommendationsEditor from './RecommendationsEditor'
import GameSubItems from './GameSubItems'
import BundleGamesEditor from './BundleGamesEditor'
import GameCoversEditor from './GameCoversEditor'
import PcgwSavePaths from './PcgwSavePaths'
import SaveFilesEditor from './SaveFilesEditor'
import AchievementListEditor from './AchievementListEditor'
import { pickFilesNatively } from '../../utils/nativeDrop'
import { isTauriHost } from '../../utils/ipc-shim'

// Play time from a running executable needs the desktop app.
const canTrackPlaytime = isTauriHost() && !/Android/i.test(navigator.userAgent)
import { steamAppIdFromLinks } from '../../utils/steamAchievements'
import type { AchievementAccounts } from '../../utils/achievementSync'
import ScreenshotsGallery from './ScreenshotsGallery'
import AnimeItemPicker from './AnimeItemPicker'
import PlaythroughsEditor from './PlaythroughsEditor'
import GameStoreEditor from './GameStoreEditor'
import type { PhysicalCopy, PriceWatch, SpeedrunRecord } from '../../types/entities'
import PhysicalCopiesEditor from './PhysicalCopiesEditor'
import SpeedrunsEditor from './SpeedrunsEditor'
import type { PriceSettings } from '../../utils/priceWatch'
import { t } from '../../i18n'

type Setter<T> = (updater: T | ((prev: T) => T)) => void

export interface GameEditorSectionProps {
  /** The player's Steam / RetroAchievements accounts (from Settings). */
  achievementAccounts?: AchievementAccounts
  title: string
  editingId: string | null
  items: Item[]
  activeCategory: string
  relatedCrossLibraryOptions: Item[]
  devs: string[];                       setDevs: Setter<string[]>
  publishers: string[];                 setPublishers: Setter<string[]>
  achievementsUnlocked: string;         setAchievementsUnlocked: (v: string) => void
  achievementsTotal: string;            setAchievementsTotal: (v: string) => void
  releaseDate: string;                  setReleaseDate: (v: string) => void
  description: string;                  setDescription: (v: string) => void
  platforms: Platform[];                setPlatforms: Setter<Platform[]>
  ownership: Ownership | '';            setOwnership: (v: Ownership | '') => void
  gameStatus: GameStatus;               setGameStatus: (v: GameStatus) => void
  playTime: string;                     handlePlayTimeChange: (v: string) => void
  hasDlc: boolean;                      setHasDlc: (v: boolean) => void
  dlcList: DlcEntry[];                  setDlcList: Setter<DlcEntry[]>
  hasAddons: boolean;                   setHasAddons: (v: boolean) => void
  addonsList: DlcEntry[];               setAddonsList: Setter<DlcEntry[]>
  isBundle: boolean;                    setIsBundle: (v: boolean) => void
  bundleContents: BundleGame[];         setBundleContents: Setter<BundleGame[]>
  editions: AlbumEdition[];             setEditions: Setter<AlbumEdition[]>
  cover: string;                        setCover: (v: string) => void
  altCovers: AltCover[];                setAltCovers: Setter<AltCover[]>
  setBundleSgdbFor: (v: { entryId: string; title: string; list?: 'bundle' | 'dlc' | 'editions' | 'altCovers' } | null) => void
  pcgwPage: string | undefined;         setPcgwPage: (v: string | undefined) => void
  exePath: string;                      setExePath: (v: string) => void
  saveFiles: SaveFile[];                setSaveFiles: Setter<SaveFile[]>
  achievementsList: Achievement[];      setAchievementsList: Setter<Achievement[]>
  screenshots: Screenshot[];            setScreenshots: Setter<Screenshot[]>
  rating: number;                       setRating: (v: number) => void
  finishedAt: string;                   setFinishedAt: (v: string) => void
  alternativeTitles: string[];          setAlternativeTitles: Setter<string[]>
  genres: string[];                     setGenres: Setter<string[]>
  gameSource: GameSource | '';          setGameSource: (v: GameSource | '') => void
  ageRating: AgeRating | '';            setAgeRating: (v: AgeRating | '') => void
  originalWorkId: string;               setOriginalWorkId: (v: string) => void
  franchise: string;                    setFranchise: (v: string) => void
  gameReview: string;                   setGameReview: (v: string) => void
  hasSpoilers: boolean;                 setHasSpoilers: (v: boolean) => void
  rewatches: RewatchEntry[];            setRewatches: Setter<RewatchEntry[]>
  relatedItems: RelatedItem[];          setRelatedItems: Setter<RelatedItem[]>
  recommendedItems: string[];           setRecommendedItems: Setter<string[]>
  playthroughs: Playthrough[];          setPlaythroughs: Setter<Playthrough[]>
  storeLinks: StoreLink[];              setStoreLinks: Setter<StoreLink[]>
  purchases: Purchase[];                setPurchases: Setter<Purchase[]>
  deckCompat?: DeckCompat;              setDeckCompat: (v: DeckCompat | undefined) => void
  protonRating?: ProtonRating;          setProtonRating: (v: ProtonRating | undefined) => void
  wishlist: boolean;                    setWishlist: (v: boolean) => void
  priceWatch?: PriceWatch;              setPriceWatch: (v: PriceWatch | undefined) => void
  priceSettings: PriceSettings
  speedruns: SpeedrunRecord[];          setSpeedruns: (v: SpeedrunRecord[]) => void
  physicalCopies: PhysicalCopy[];       setPhysicalCopies: (v: PhysicalCopy[]) => void
  speedrunUser?: string
}

export default function GameEditorSection(props: GameEditorSectionProps) {
  const {
    title, editingId, items, activeCategory, relatedCrossLibraryOptions, achievementAccounts,
    devs, setDevs,
    publishers, setPublishers,
    achievementsUnlocked, setAchievementsUnlocked,
    achievementsTotal, setAchievementsTotal,
    releaseDate, setReleaseDate,
    description, setDescription,
    platforms, setPlatforms,
    ownership, setOwnership,
    gameStatus, setGameStatus,
    playTime, handlePlayTimeChange,
    hasDlc, setHasDlc, dlcList, setDlcList,
    hasAddons, setHasAddons, addonsList, setAddonsList,
    isBundle, setIsBundle, bundleContents, setBundleContents, setBundleSgdbFor,
    editions, setEditions,
    cover, setCover, altCovers, setAltCovers,
    pcgwPage, setPcgwPage,
    exePath, setExePath,
    saveFiles, setSaveFiles,
    achievementsList, setAchievementsList,
    screenshots, setScreenshots,
    rating, setRating,
    finishedAt, setFinishedAt,
    alternativeTitles, setAlternativeTitles,
    genres, setGenres,
    gameSource, setGameSource,
    ageRating, setAgeRating,
    originalWorkId, setOriginalWorkId,
    franchise, setFranchise,
    gameReview, setGameReview,
    hasSpoilers, setHasSpoilers,
    rewatches, setRewatches,
    relatedItems, setRelatedItems,
    recommendedItems, setRecommendedItems,
    playthroughs, setPlaythroughs,
    storeLinks, setStoreLinks,
    purchases, setPurchases,
    deckCompat, setDeckCompat,
    protonRating, setProtonRating,
    wishlist, setWishlist, priceWatch, setPriceWatch, priceSettings,
    speedruns, setSpeedruns, speedrunUser, physicalCopies, setPhysicalCopies,
  } = props

  return (
    <>
      <div className="form-section-header" data-belongs-to="identity">
        <span className="form-section-title">{t('Identity')}</span>
        <span className="form-section-hint">{t('Devs, publishers, platforms, release date')}</span>
      </div>
      <TagEditor
        label={t('Developers')}
        placeholder={t('Add developer')}
        tags={devs}
        onAdd={(v) => setDevs((prev) => prev.includes(v) ? prev : [...prev, v])}
        onRemove={(i) => setDevs((prev) => prev.filter((_, idx) => idx !== i))}
      />
      <TagEditor
        label={t('Publishers')}
        placeholder={t('Add publisher')}
        tags={publishers}
        onAdd={(v) => setPublishers((prev) => prev.includes(v) ? prev : [...prev, v])}
        onRemove={(i) => setPublishers((prev) => prev.filter((_, idx) => idx !== i))}
      />
      <div className="field-group">
        <label>{t('Release date')}</label>
        <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
      </div>
      <div className="field-group">
        <label>{t('Description')}</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      </div>
      <div className="field-group">
        <label>{t('Platforms')}</label>
        <PlatformEditor value={platforms} onChange={setPlatforms} existing={Array.from(new Set(items.filter((i) => i.categoryId === 'videojuegos').flatMap((i) => i.platforms || [])))} />
      </div>
      <div className="field-row">
        <div className="field-group">
          <label>{t('Copy type')}</label>
          <select value={ownership} onChange={(e) => setOwnership(e.target.value as Ownership | '')}>
            <option value="">{t('Unspecified')}</option>
            {OWNERSHIP_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>
      <TagEditor
        label={t('Alternative titles')}
        placeholder={t('Add title (regional, original…)')}
        tags={alternativeTitles}
        onAdd={(t) => setAlternativeTitles((prev) => prev.includes(t) ? prev : [...prev, t])}
        onRemove={(i) => setAlternativeTitles((prev) => prev.filter((_, idx) => idx !== i))}
      />
      <TagEditor
        label={t('Genres')}
        placeholder={t('Add genre')}
        tags={genres}
        onAdd={(g) => setGenres((prev) => prev.includes(g) ? prev : [...prev, g])}
        onRemove={(i) => setGenres((prev) => prev.filter((_, idx) => idx !== i))}
      />
      <div className="field-row">
        <div className="field-group">
          <label>{t('Source')}</label>
          <select value={gameSource} onChange={(e) => setGameSource(e.target.value as GameSource | '')}>
            <option value="">{t('Unspecified')}</option>
            {GAME_SOURCE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label>{t('Age rating')}</label>
          <select value={ageRating} onChange={(e) => setAgeRating(e.target.value as AgeRating | '')}>
            <option value="">{t('Unspecified')}</option>
            {AGE_RATING_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
      </div>

      {gameSource && gameSource !== 'original' && gameSource !== 'other' && (() => {
        const linked = items.find((i) => i.id === originalWorkId)
        return (
          <div className="field-group">
            <label>{t('Original work')}</label>
            {linked ? (
              <div className="tag-pill-list">
                <span className="tag-pill">
                  {linked.title}
                  <button type="button" onClick={() => setOriginalWorkId('')} aria-label={t('Unlink')}><XIcon size={12} /></button>
                </span>
              </div>
            ) : (
              <AnimeItemPicker
                options={items.filter((i) => i.categoryId === 'videojuegos' && i.id !== editingId)}
                excludeIds={[]}
                onPick={(id) => setOriginalWorkId(id)}
                placeholder={t('Search another game to link as the original…')}
              />
            )}
            <p className="hint">{t('Points at the game this one derives from — e.g. Freedom Cry is a standalone expansion of AC IV: Black Flag. Both cards will show the link.')}</p>
          </div>
        )
      })()}
      <div className="field-group">
        <label>{t('Franchise')}</label>
        <input value={franchise} onChange={(e) => setFranchise(e.target.value)} placeholder={t('e.g. The Legend of Zelda')} />
      </div>

      <div className="form-section-header" data-belongs-to="identity">
        <span className="form-section-title">{t('Ownership')}</span>
        <span className="form-section-hint">{t('Store links · purchases · physical copies · Deck & Proton compat')}</span>
      </div>
      <GameStoreEditor
        storeLinks={storeLinks}
        onStoreLinksChange={setStoreLinks}
        purchases={purchases}
        onPurchasesChange={setPurchases}
        deckCompat={deckCompat}
        onDeckCompatChange={setDeckCompat}
        protonRating={protonRating}
        onProtonRatingChange={setProtonRating}
        title={props.title}
        wishlist={wishlist}
        onWishlistChange={setWishlist}
        priceWatch={priceWatch}
        onPriceWatchChange={setPriceWatch}
        priceSettings={priceSettings}
      />
      <PhysicalCopiesEditor copies={physicalCopies} onChange={setPhysicalCopies} platforms={platforms} />

      <div className="form-section-header" data-belongs-to="progress">
        <span className="form-section-title">{t('Play & achievements')}</span>
        <span className="form-section-hint">{t('Status · time played · achievements · save files')}</span>
      </div>
      <div className="field-group">
        <label>{t('Status')}</label>
        <StatusSelect options={GAME_STATUS_OPTIONS} value={gameStatus} onChange={(v) => setGameStatus(v)} />
      </div>
      <div className="field-group">
        <label>{t('Time played (hours.minutes)')}</label>
        <input placeholder={t('e.g. 22.49')} value={playTime} onChange={(e) => handlePlayTimeChange(e.target.value)} inputMode="decimal" />
      </div>
      {canTrackPlaytime && (
        <div className="field-group">
          <label>{t('Count play time from the game\'s executable')}</label>
          <div className="exe-link-row">
            <input readOnly value={exePath} placeholder={t('No executable linked')} title={exePath || undefined} />
            <button type="button" className="secondary-btn" onClick={async () => {
              const paths = await pickFilesNatively(t('Choose the game\'s executable'))
              if (paths && paths[0]) setExePath(paths[0])
            }}>{t('Choose…')}</button>
            {exePath && <button type="button" className="secondary-btn" onClick={() => setExePath('')}>{t('Unlink')}</button>}
          </div>
          <p className="hint">{t('While this program is running, Omnio adds the time to Time played. Omnio doesn\'t open the game; play it however you like.')}</p>
        </div>
      )}
      <div className="field-row">
        <div className="field-group">
          <label>{t('Achievements unlocked')}</label>
          <input placeholder="0" value={achievementsUnlocked} onChange={(e) => setAchievementsUnlocked(e.target.value.replace(/\D/g, ''))} inputMode="numeric" />
        </div>
        <div className="field-group">
          <label>{t('Achievements total')}</label>
          <input placeholder="0" value={achievementsTotal} onChange={(e) => setAchievementsTotal(e.target.value.replace(/\D/g, ''))} inputMode="numeric" />
        </div>
      </div>
      <AchievementListEditor entries={achievementsList} onChange={(next) => {
        setAchievementsList(next)
        // The quick counter follows the list once there is one.
        if (next.length > 0) setAchievementsUnlocked(String(next.filter((a) => a.unlockedAt).length))
      }} steamAppId={steamAppIdFromLinks(storeLinks)} storeLinks={storeLinks} accounts={achievementAccounts} gameTitle={title} onTotalChange={(n) => setAchievementsTotal(String(n))} />
      <PcgwSavePaths
        gameTitle={title}
        pcgwPage={pcgwPage}
        onPageMatched={setPcgwPage}
      />
      <SaveFilesEditor
        gameTitle={title}
        categoryId={activeCategory}
        saveFiles={saveFiles}
        onChange={setSaveFiles}
      />
      <PlaythroughsEditor
        playthroughs={playthroughs}
        onChange={setPlaythroughs}
      />
      <SpeedrunsEditor gameTitle={title} runs={speedruns} onChange={setSpeedruns} user={speedrunUser} />

      <div className="form-section-header" data-belongs-to="media">
        <span className="form-section-title">{t('Covers')}</span>
        <span className="form-section-hint">{t('The starred one is shown in the library; keep as many others as you like')}</span>
      </div>
      <GameCoversEditor
        title={title}
        cover={cover}
        setCover={setCover}
        altCovers={altCovers}
        setAltCovers={setAltCovers}
        onRequestSgdb={() => setBundleSgdbFor({ entryId: '', title, list: 'altCovers' })}
      />

      <div className="form-section-header" data-belongs-to="media">
        <span className="form-section-title">{t('Editions')}</span>
        <span className="form-section-hint">{t('Standard, Deluxe, Game of the Year… each with its own cover')}</span>
      </div>
      <BundleGamesEditor
        entries={editions}
        onChange={setEditions}
        showStatus={false}
        assetKind="editions"
        placeholder={t('Edition name (e.g. Deluxe Edition)')}
        onRequestSgdb={(entryId, name) => setBundleSgdbFor({ entryId, title: `${title} ${name}`.trim(), list: 'editions' })}
      />

      <div className="form-section-header" data-belongs-to="media">
        <span className="form-section-title">{t('Screenshots')}</span>
        <span className="form-section-hint">{t('Personal screenshot gallery for this game')}</span>
      </div>
      <ScreenshotsGallery
        gameTitle={title}
        categoryId={activeCategory}
        screenshots={screenshots}
        onChange={setScreenshots}
        steamAppId={steamAppIdFromLinks(storeLinks)}
      />

      <div className="form-section-header" data-belongs-to="overview">
        <span className="form-section-title">{t('Rating & completion')}</span>
      </div>
      <div className="field-group">
        <label>{t('Rating')}</label>
        <RatingPicker value={rating} onChange={setRating} />
      </div>
      <div className="field-group">
        <label>{t('Completion date')}</label>
        <input type="date" value={finishedAt} onChange={(e) => setFinishedAt(e.target.value)} />
      </div>

      <div className="form-section-header" data-belongs-to="notes">
        <span className="form-section-title">{t('Review')}</span>
        <span className="form-section-hint">{t('Your take on this game · with optional spoiler toggle')}</span>
      </div>
      <div className="field-group">
        <label>{t('Review')}</label>
        <textarea value={gameReview} onChange={(e) => setGameReview(e.target.value)} rows={3} placeholder={t('Your review (supports **bold**, *italic*, and "- " lists)')} />
        {gameReview.trim() && (
          <div className="yesno">
            <button type="button" className={hasSpoilers ? 'pill active' : 'pill'} onClick={() => setHasSpoilers(true)}>{t('Contains spoilers')}</button>
            <button type="button" className={!hasSpoilers ? 'pill active' : 'pill'} onClick={() => setHasSpoilers(false)}>{t('No spoilers')}</button>
          </div>
        )}
      </div>
      <div className="form-section-header" data-belongs-to="history">
        <span className="form-section-title">{t('Play history')}</span>
        <span className="form-section-hint">{t('Every replay / campaign log')}</span>
      </div>
      <div className="field-group">
        <label>{t('Play history')}</label>
        <RewatchListEditor
          rewatches={rewatches}
          onAdd={(r) => setRewatches((prev) => [...prev, { ...r, id: crypto.randomUUID() }])}
          onRemove={(id) => setRewatches((prev) => prev.filter((r) => r.id !== id))}
          onUpdate={(id, patch) => setRewatches((prev) => prev.map((r) => r.id === id ? { ...r, ...patch } : r))}
          onRatingChange={(id, r) => setRewatches((prev) => prev.map((x) => x.id === id ? { ...x, rating: r || undefined } : x))}
          labels={{ rewatch: t('Replayed'), started: t('Started playing'), finished: t('Finished playing'), dropped: t('Dropped'), note: t('Note') }}
        />
      </div>
      <div className="form-section-header" data-belongs-to="related">
        <span className="form-section-title">{t('Related & recommendations')}</span>
        <span className="form-section-hint">{t('DLC, expansions, bundles, sequels, hand-picked recs')}</span>
      </div>
      <BundleGamesEditor
        question={t('Has DLC or expansions?')}
        placeholder={t('DLC/expansion name')}
        assetKind="dlc"
        enabled={hasDlc}
        onToggle={(v) => { setHasDlc(v); if (!v) setDlcList([]) }}
        entries={dlcList}
        onChange={setDlcList}
        onRequestSgdb={(entryId, title) => setBundleSgdbFor({ entryId, title, list: 'dlc' })}
      />
      <GameSubItems
        question={t('Has addons or packs?')}
        placeholder={t('Addon/pack name')}
        enabled={hasAddons}
        onToggle={(v) => { setHasAddons(v); if (!v) setAddonsList([]) }}
        entries={addonsList}
        onAdd={(name) => setAddonsList((prev) => [...prev, { id: crypto.randomUUID(), name, status: 'backlog' }])}
        onRemove={(id) => setAddonsList((prev) => prev.filter((d) => d.id !== id))}
        onStatusChange={(id, s) => setAddonsList((prev) => prev.map((d) => (d.id === id ? { ...d, status: s } : d)))}
        showStatus={false}
      />
      <BundleGamesEditor
        enabled={isBundle}
        onToggle={(v) => { setIsBundle(v); if (!v) setBundleContents([]) }}
        entries={bundleContents}
        onChange={setBundleContents}
        onRequestSgdb={(entryId, title) => setBundleSgdbFor({ entryId, title })}
      />
      <div className="field-group">
        <label>{t('Related games')}</label>
        <RelatedListEditor
          related={relatedItems}
          options={items.filter((i) => i.categoryId === 'videojuegos' && i.id !== editingId)}
          crossLibrary
          allItems={relatedCrossLibraryOptions}
          onAdd={(id) => setRelatedItems((prev) => [...prev, { itemId: id, relation: 'sequel' }])}
          onRemove={(id) => setRelatedItems((prev) => prev.filter((r) => r.itemId !== id))}
          onChangeRelation={(id, r) => setRelatedItems((prev) => prev.map((x) => x.itemId === id ? { ...x, relation: r } : x))}
          pickerPlaceholder={t('Add related item… (any library)')}
        />
      </div>
      <div className="field-group">
        <label>{t('Recommendations')}</label>
        <RecommendationsEditor
          ids={recommendedItems}
          options={items.filter((i) => i.categoryId === 'videojuegos' && i.id !== editingId)}
          onAdd={(id) => setRecommendedItems((prev) => [...prev, id])}
          onRemove={(id) => setRecommendedItems((prev) => prev.filter((x) => x !== id))}
          pickerPlaceholder={t('Add recommended game…')}
        />
      </div>
    </>
  )
}
