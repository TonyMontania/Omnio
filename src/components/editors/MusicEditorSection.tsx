// Music-specific slice of the item editor form.
//
// Extracted from App.tsx to keep that file below the 7k-line mark. All
// state still lives on App — this component is presentational: it takes
// every value + setter it needs as props and mutates via callbacks. That
// means the state ordering, save flow, undo history, tab-visibility
// observer and preview sync all stay identical to pre-refactor. The
// diff on App.tsx is exactly "one big JSX block → one <MusicEditorSection />".
//
// If a future refactor moves the item form into a useReducer, this
// component becomes trivial to migrate: swap the prop bag for
// `state.music` + `dispatch` and drop the individual setters.

import { withMainArtist } from '../../utils/trackArtist'
import type { AlbumEdition, Item, RelatedItem, MediaOwnership, MusicSource, MusicType, RewatchEntry, SingleCover, Track, VinylCondition } from '../../types'
import { isAlbumLikeMusic, MUSIC_TYPE_OPTIONS, MUSIC_SOURCE_OPTIONS, VINYL_CONDITION_OPTIONS, MEDIA_OWNERSHIP_OPTIONS } from '../../types'
import TagEditor from './TagEditor'
import { albumArtists } from '../../utils/artists'
import TrackListEditor from './TrackListEditor'
import RatingPicker from './RatingPicker'
import SingleCoverEditor from './SingleCoverEditor'
import EditionsEditor from './EditionsEditor'
import RewatchListEditor from './RewatchListEditor'
import RelatedListEditor from './RelatedListEditor'
import RecommendationsEditor from './RecommendationsEditor'
import { t } from '../../i18n'

type Setter<T> = (updater: T | ((prev: T) => T)) => void

export interface MusicEditorSectionProps {
  // Item context (readonly — set elsewhere in the form)
  title: string
  editingId: string | null
  items: Item[]
  relatedCrossLibraryOptions: Item[]
  // Basic music fields
  artist: string;                       setArtist: (v: string) => void
  alternativeTitles: string[];          setAlternativeTitles: Setter<string[]>
  musicType: MusicType | '';            setMusicType: (v: MusicType | '') => void
  musicSource: MusicSource | '';        setMusicSource: (v: MusicSource | '') => void
  vinylCondition: VinylCondition | ''; setVinylCondition: (v: VinylCondition | '') => void
  mediaOwnership: MediaOwnership | ''; setMediaOwnership: (v: MediaOwnership | '') => void
  discCount: string;                    setDiscCount: (v: string) => void
  producers: string[];                  setProducers: Setter<string[]>
  releaseDate: string;                  setReleaseDate: (v: string) => void
  releaseYear: string;                  setReleaseYear: (v: string) => void
  genres: string[];                     setGenres: Setter<string[]>
  label: string;                        setLabel: (v: string) => void
  consumed: boolean;                    setConsumed: (v: boolean) => void
  hasTracks: boolean;                   setHasTracks: (v: boolean) => void
  tracks: Track[];                      setTracks: Setter<Track[]>
  rating: number;                       setRating: (v: number) => void
  finishedAt: string;                   setFinishedAt: (v: string) => void
  singleCovers: SingleCover[];          setSingleCovers: Setter<SingleCover[]>
  editions: AlbumEdition[];             setEditions: Setter<AlbumEdition[]>
  partOfAlbumId: string;                setPartOfAlbumId: (v: string) => void
  partOfAlbum: string;                  setPartOfAlbum: (v: string) => void
  musicReview: string;                  setMusicReview: (v: string) => void
  hasSpoilers: boolean;                 setHasSpoilers: (v: boolean) => void
  rewatches: RewatchEntry[];            setRewatches: Setter<RewatchEntry[]>
  relatedItems: RelatedItem[];          setRelatedItems: Setter<RelatedItem[]>
  recommendedItems: string[];           setRecommendedItems: Setter<string[]>
  // Shared helper reused across category forms — kept in App for consistency.
  yearHandler: (setter: (v: string) => void) => (v: string) => void
}

export default function MusicEditorSection(props: MusicEditorSectionProps) {
  const {
    title, editingId, items, relatedCrossLibraryOptions,
    artist, setArtist,
    alternativeTitles, setAlternativeTitles,
    musicType, setMusicType,
    musicSource, setMusicSource,
    vinylCondition, setVinylCondition,
    mediaOwnership, setMediaOwnership,
    discCount, setDiscCount,
    producers, setProducers,
    releaseDate, setReleaseDate,
    releaseYear, setReleaseYear,
    genres, setGenres,
    label, setLabel,
    consumed, setConsumed,
    hasTracks, setHasTracks,
    tracks, setTracks,
    rating, setRating,
    finishedAt, setFinishedAt,
    singleCovers, setSingleCovers,
    editions, setEditions,
    partOfAlbumId, setPartOfAlbumId,
    partOfAlbum, setPartOfAlbum,
    musicReview, setMusicReview,
    hasSpoilers, setHasSpoilers,
    rewatches, setRewatches,
    relatedItems, setRelatedItems,
    recommendedItems, setRecommendedItems,
    yearHandler,
  } = props

  return (
    <>
      <div className="form-section-header" data-belongs-to="identity">
        <span className="form-section-title">{t('Music details')}</span>
        <span className="form-section-hint">{t('Artist, tracklist, editions, singles')}</span>
      </div>
      {/* One chip per artist, saved as "A, B, C" like before. Only commas
          separate, so "Simon & Garfunkel" stays one artist. */}
      <TagEditor
        label={t('Artist')}
        placeholder={t('Add artist (several with commas)')}
        tags={albumArtists(artist)}
        onAdd={(v) => setArtist([...new Set([...albumArtists(artist), ...albumArtists(v)])].join(', '))}
        onRemove={(i) => setArtist(albumArtists(artist).filter((_, idx) => idx !== i).join(', '))}
      />
      <TagEditor
        label={t('Alternative titles')}
        placeholder={t('Add title (romaji, English…)')}
        tags={alternativeTitles}
        onAdd={(t) => setAlternativeTitles((prev) => prev.includes(t) ? prev : [...prev, t])}
        onRemove={(i) => setAlternativeTitles((prev) => prev.filter((_, idx) => idx !== i))}
      />
      <div className="field-row">
        <div className="field-group">
          <label>{t('Type')}</label>
          <select value={musicType} onChange={(e) => setMusicType(e.target.value as MusicType | '')}>
            <option value="">{t('Unspecified')}</option>
            {MUSIC_TYPE_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label>{t('Source')}</label>
          <select value={musicSource} onChange={(e) => setMusicSource(e.target.value as MusicSource | '')}>
            <option value="">{t('Unspecified')}</option>
            {MUSIC_SOURCE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>
      <div className="field-row">
        <div className="field-group">
          <label>{t('Format')}</label>
          <select value={mediaOwnership} onChange={(e) => setMediaOwnership(e.target.value as MediaOwnership | '')}>
            <option value="">{t('— unspecified')}</option>
            {MEDIA_OWNERSHIP_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>
      <div className="field-group">
        <label>{t('Vinyl condition')}{' '}<span style={{ fontSize: 11, color: 'var(--text-dim)', marginLeft: 6 }}>{t('Goldmine grading scale — leave blank if you don\'t own a physical copy')}</span></label>
        <select value={vinylCondition} onChange={(e) => setVinylCondition(e.target.value as VinylCondition | '')}>
          <option value="">{t('— not owned')}</option>
          {VINYL_CONDITION_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      <TagEditor
        label={t('Producers')}
        placeholder={t('Add producer')}
        tags={producers}
        onAdd={(p) => setProducers((prev) => prev.includes(p) ? prev : [...prev, p])}
        onRemove={(i) => setProducers((prev) => prev.filter((_, idx) => idx !== i))}
      />

      {isAlbumLikeMusic(musicType || undefined) ? (
        <>
          <div className="field-group">
            <label>{t('Released')}</label>
            <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
          </div>
          <TagEditor
            label={t('Genres')}
            placeholder={t('Add genre')}
            tags={genres}
            onAdd={(g) => setGenres((prev) => prev.includes(g) ? prev : [...prev, g])}
            onRemove={(i) => setGenres((prev) => prev.filter((_, idx) => idx !== i))}
          />
          <div className="field-group">
            <label>{t('Label')}</label>
            <input value={label} onChange={(e) => setLabel(e.target.value)} />
          </div>
          <div className="form-section-header" data-belongs-to="progress">
            <span className="form-section-title">{t('Songs')}</span>
            <span className="form-section-hint">{t('Listened toggle · tracklist · per-track rating')}</span>
          </div>
          <div className="field-group">
            <label>{t('Listened?')}</label>
            <div className="yesno">
              <button type="button" className={consumed ? 'pill active' : 'pill'} onClick={() => {
                setConsumed(true)
                // Album flipped to Listened → cascade the flag onto every
                // track so the tracklist reflects the same state without
                // per-row clicks. Flipping back to "No" leaves the tracks
                // alone (user might want to log individual listens later).
                setTracks((prev) => prev.map((t) => (t.listened ? t : { ...t, listened: true })))
              }}>{t('Listened')}</button>
              <button type="button" className={!consumed ? 'pill active' : 'pill'} onClick={() => setConsumed(false)}>{t('No')}</button>
            </div>
          </div>
          <div className="field-group">
            <label>{t('Add tracks?')}</label>
            <div className="yesno">
              <button type="button" className={hasTracks ? 'pill active' : 'pill'} onClick={() => setHasTracks(true)}>{t('Yes')}</button>
              <button type="button" className={!hasTracks ? 'pill active' : 'pill'} onClick={() => { setHasTracks(false); setTracks([]) }}>{t('No')}</button>
            </div>
            {hasTracks && (
              // Digital releases can be multi-disc too; 2 or more splits the
              // song list into one section per disc.
              <div className="field-group compact">
                <label>{t('Discs')}</label>
                <input
                  value={discCount}
                  onChange={(e) => setDiscCount(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  placeholder="1"
                  inputMode="numeric"
                  style={{ maxWidth: 90 }}
                />
              </div>
            )}
            {hasTracks && (
              <TrackListEditor
                tracks={tracks}
                mainArtist={artist}
                albumTitle={title}
                discCount={discCount}
                onAdd={(t) => setTracks((prev) => [...prev, { ...t, id: crypto.randomUUID() }])}
                onRemove={(id) => setTracks((prev) => prev.filter((t) => t.id !== id))}
                onToggleFavorite={(id) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, favorite: !t.favorite } : t)))}
                onRatingChange={(id, r) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, rating: r || undefined } : t)))}
                onArtistChange={(id, a) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, artist: a || undefined } : t)))}
                onFillAllArtist={() => setTracks((prev) => prev.map((t) => ({ ...t, artist: withMainArtist(t.artist, artist) })))}
                onToggleListened={(id) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, listened: !t.listened } : t)))}
                onLyricsChange={(id, lyrics) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, lyrics } : t)))}
                onNumberChange={(id, number) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, number } : t)))}
                onNameChange={(id, name) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, name } : t)))}
                onDurationChange={(id, duration) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, duration } : t)))}
                onDiscChange={(id, disc) => setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, disc: disc || undefined } : t)))}
              />
            )}
          </div>
          <div className="form-section-header" data-belongs-to="overview">
            <span className="form-section-title">{t('Rating & day listened')}</span>
          </div>
          <div className="field-group">
            <label>{t('Rating')}</label>
            <RatingPicker value={rating} onChange={setRating} />
          </div>
          <div className="field-group">
            <label>{t('Day listened')}</label>
            <input type="date" value={finishedAt} onChange={(e) => setFinishedAt(e.target.value)} />
          </div>
          <div className="field-group">
            <label>{t('Single covers')}</label>
            <p className="hint">{t('Artwork for singles released with their own cover (often before the album).')}</p>
            <SingleCoverEditor
              singles={singleCovers}
              onAdd={(s) => setSingleCovers((prev) => [...prev, { ...s, id: crypto.randomUUID() }])}
              onRemove={(id) => setSingleCovers((prev) => prev.filter((s) => s.id !== id))}
            />
          </div>
          <div className="field-group">
            <label>{t('Editions')}</label>
            <p className="hint">{t('Deluxe, Japan, Anniversary… each with its own cover and extra tracks.')}</p>
            <EditionsEditor editions={editions} mainArtist={artist} onChange={setEditions} />
          </div>
        </>
      ) : (
        <>
          <div className="field-row">
            <div className="field-group">
              <label>{t('Release date')}</label>
              <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
            </div>
            <div className="field-group">
              <label>{t('Release year')}</label>
              <input value={releaseYear} onChange={(e) => yearHandler(setReleaseYear)(e.target.value)} inputMode="numeric" maxLength={4} />
            </div>
          </div>
          <div className="field-row">
            <div className="field-group">
              <label>{t('Part of album')}</label>
              <select
                value={partOfAlbumId}
                onChange={(e) => {
                  const id = e.target.value
                  setPartOfAlbumId(id)
                  // Copy the picked album's title into the free-text
                  // fallback so exports / imports / detail cards
                  // without live resolution still show a label.
                  if (id) {
                    const picked = items.find((i) => i.id === id)
                    if (picked) setPartOfAlbum(picked.title)
                  }
                }}
              >
                <option value="">{t('— none —')}</option>
                {items
                  .filter((i) => i.categoryId === 'musica' && i.id !== editingId && isAlbumLikeMusic(i.musicType) && (!artist.trim() || (i.artist ?? '').toLowerCase() === artist.trim().toLowerCase()))
                  .sort((a, b) => a.title.localeCompare(b.title))
                  .map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
              </select>
              <p className="hint">{t('Link this single / EP / OST to the album it was later collected into. Options are filtered to album-like Music entries by the same artist.')}</p>
            </div>
            <div className="field-group">
              <label>{t('…or free-text')}</label>
              <input
                value={partOfAlbum}
                onChange={(e) => setPartOfAlbum(e.target.value)}
                placeholder={t('Album title (used when it isn\'t in your library)')}
              />
            </div>
          </div>
          <div className="form-section-header" data-belongs-to="progress">
            <span className="form-section-title">{t('Songs')}</span>
            <span className="form-section-hint">{t('Listened toggle · tracklist · per-track rating')}</span>
          </div>
          <div className="field-group">
            <label>{t('Listened?')}</label>
            <div className="yesno">
              <button type="button" className={consumed ? 'pill active' : 'pill'} onClick={() => {
                setConsumed(true)
                // Album flipped to Listened → cascade the flag onto every
                // track so the tracklist reflects the same state without
                // per-row clicks. Flipping back to "No" leaves the tracks
                // alone (user might want to log individual listens later).
                setTracks((prev) => prev.map((t) => (t.listened ? t : { ...t, listened: true })))
              }}>{t('Listened')}</button>
              <button type="button" className={!consumed ? 'pill active' : 'pill'} onClick={() => setConsumed(false)}>{t('No')}</button>
            </div>
          </div>
          <div className="form-section-header" data-belongs-to="overview">
            <span className="form-section-title">{t('Rating & day listened')}</span>
          </div>
          <div className="field-group">
            <label>{t('Rating')}</label>
            <RatingPicker value={rating} onChange={setRating} />
          </div>
          <div className="field-group">
            <label>{t('Completion date')}</label>
            <input type="date" value={finishedAt} onChange={(e) => setFinishedAt(e.target.value)} />
          </div>
        </>
      )}
      <div className="form-section-header" data-belongs-to="notes">
        <span className="form-section-title">{t('Review')}</span>
        <span className="form-section-hint">{t('Your take · with optional spoiler toggle')}</span>
      </div>
      <div className="field-group">
        <label>{t('Review')}</label>
        <textarea value={musicReview} onChange={(e) => setMusicReview(e.target.value)} rows={3} placeholder={t('Your review (supports **bold**, *italic*, and "- " lists)')} />
        {musicReview.trim() && (
          <div className="yesno">
            <button type="button" className={hasSpoilers ? 'pill active' : 'pill'} onClick={() => setHasSpoilers(true)}>{t('Contains spoilers')}</button>
            <button type="button" className={!hasSpoilers ? 'pill active' : 'pill'} onClick={() => setHasSpoilers(false)}>{t('No spoilers')}</button>
          </div>
        )}
      </div>
      <div className="form-section-header" data-belongs-to="history">
        <span className="form-section-title">{t('Listen history')}</span>
      </div>
      <div className="field-group">
        <label>{t('Listen history')}</label>
        <RewatchListEditor
          rewatches={rewatches}
          onAdd={(r) => setRewatches((prev) => [...prev, { ...r, id: crypto.randomUUID() }])}
          onRemove={(id) => setRewatches((prev) => prev.filter((r) => r.id !== id))}
          onUpdate={(id, patch) => setRewatches((prev) => prev.map((r) => r.id === id ? { ...r, ...patch } : r))}
          onRatingChange={(id, r) => setRewatches((prev) => prev.map((x) => x.id === id ? { ...x, rating: r || undefined } : x))}
          labels={{ rewatch: t('Relistened'), started: t('First heard'), finished: t('Completed listen'), dropped: t('Skipped through'), note: t('Note') }}
        />
      </div>
      <div className="form-section-header" data-belongs-to="related">
        <span className="form-section-title">{t('Related & recommendations')}</span>
      </div>
      <div className="field-group">
        <label>{t('Related albums')}</label>
        <RelatedListEditor
          related={relatedItems}
              crossLibrary
              allItems={relatedCrossLibraryOptions}
          options={items.filter((i) => i.categoryId === 'musica' && i.id !== editingId)}
          onAdd={(id) => setRelatedItems((prev) => [...prev, { itemId: id, relation: 'sequel' }])}
          onRemove={(id) => setRelatedItems((prev) => prev.filter((r) => r.itemId !== id))}
          onChangeRelation={(id, r) => setRelatedItems((prev) => prev.map((x) => x.itemId === id ? { ...x, relation: r } : x))}
          pickerPlaceholder={t('Add related album…')}
        />
      </div>
      <div className="field-group">
        <label>{t('Recommendations')}</label>
        <RecommendationsEditor
          ids={recommendedItems}
          options={items.filter((i) => i.categoryId === 'musica' && i.id !== editingId)}
          onAdd={(id) => setRecommendedItems((prev) => [...prev, id])}
          onRemove={(id) => setRecommendedItems((prev) => prev.filter((x) => x !== id))}
          pickerPlaceholder={t('Add recommended album…')}
        />
      </div>
    </>
  )
}
