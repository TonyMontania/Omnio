// Editor slice of the collection libraries (board games, figures, cards).
// What you own and what you paid is shared; each library adds its own
// block. The collection fields live in one `collectible` object.

import type { Item, RelatedItem } from '../types'
import { OWN_STATUS_OPTIONS, CARD_GAME_OPTIONS, CARD_CONDITION_OPTIONS } from '../types'
import type { CollectibleCategoryId } from '../types/items'
import type { CardCondition, CardGame, CollectibleFields, OwnStatus } from '../types/collectibles'
import StatusSelect from '../components/editors/StatusSelect'
import TagEditor from '../components/editors/TagEditor'
import RatingPicker from '../components/editors/RatingPicker'
import RelatedListEditor from '../components/editors/RelatedListEditor'
import RecommendationsEditor from '../components/editors/RecommendationsEditor'
import BoardGamePlaysEditor from './BoardGamePlaysEditor'
import { t } from '../i18n'
import { formatDay } from '../utils/format'

type Setter<T> = (updater: T | ((prev: T) => T)) => void

export interface CollectibleEditorSectionProps {
  library: CollectibleCategoryId
  editingId: string | null
  items: Item[]
  relatedCrossLibraryOptions: Item[]
  collectible: CollectibleFields;   setCollectible: Setter<CollectibleFields>
  description: string;              setDescription: (v: string) => void
  releaseDate: string;              setReleaseDate: (v: string) => void
  releaseYear: string;              setReleaseYear: (v: string) => void
  genres: string[];                 setGenres: Setter<string[]>
  publishers: string[];             setPublishers: Setter<string[]>
  rating: number;                   setRating: (v: number) => void
  franchise: string;                setFranchise: (v: string) => void
  relatedItems: RelatedItem[];      setRelatedItems: Setter<RelatedItem[]>
  recommendedItems: string[];       setRecommendedItems: Setter<string[]>
}

const digits = (v: string) => v.replace(/[^\d]/g, '')
const decimal = (v: string) => v.replace(/[^\d.,]/g, '').replace(',', '.')

/** A list field of `collectible` edited with a TagEditor. */
function ListField({ label, placeholder, values, onChange }: { label: string; placeholder: string; values: string[] | undefined; onChange: (next: string[]) => void }) {
  const list = values ?? []
  return (
    <TagEditor
      label={label}
      tags={list}
      onAdd={(v) => onChange(list.includes(v) ? list : [...list, v])}
      onRemove={(i) => onChange(list.filter((_, idx) => idx !== i))}
      placeholder={placeholder}
    />
  )
}

export default function CollectibleEditorSection(props: CollectibleEditorSectionProps) {
  const {
    library, editingId, items, relatedCrossLibraryOptions,
    collectible: c, setCollectible, description, setDescription,
    releaseDate, setReleaseDate, releaseYear, setReleaseYear,
    genres, setGenres, publishers, setPublishers, rating, setRating,
    franchise, setFranchise, relatedItems, setRelatedItems,
    recommendedItems, setRecommendedItems,
  } = props
  const set = <K extends keyof CollectibleFields>(key: K, value: CollectibleFields[K]) =>
    setCollectible((prev) => ({ ...prev, [key]: value }))
  const sameLibrary = items.filter((i) => i.categoryId === library && i.id !== editingId)

  return (
    <>
      <div className="form-section-header" data-belongs-to="overview">
        <span className="form-section-title">{t('In your collection')}</span>
      </div>
      <div className="field-group">
        <label>{t('Status')}</label>
        <StatusSelect options={OWN_STATUS_OPTIONS} value={c.ownStatus ?? 'owned'} onChange={(v: OwnStatus) => set('ownStatus', v)} />
      </div>
      <div className="field-group">
        <label>{t('Rating')}</label>
        <RatingPicker value={rating} onChange={setRating} />
      </div>

      {library === 'board_games' && (
        <>
          <div className="form-section-header" data-belongs-to="identity">
            <span className="form-section-title">{t('About the game')}</span>
            <span className="form-section-hint">{t('Designers, players, length, weight')}</span>
          </div>
          <ListField label={t('Designers')} placeholder={t('Add designer')} values={c.bgDesigners} onChange={(v) => set('bgDesigners', v)} />
          <TagEditor
            label={t('Publishers')}
            tags={publishers}
            onAdd={(p) => setPublishers((prev) => prev.includes(p) ? prev : [...prev, p])}
            onRemove={(i) => setPublishers((prev) => prev.filter((_, idx) => idx !== i))}
            placeholder={t('Add publisher')}
          />
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Players')}</label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input value={c.bgPlayersMin ?? ''} onChange={(e) => set('bgPlayersMin', digits(e.target.value))} inputMode="numeric" placeholder={t('Min')} aria-label={t('Fewest players')} />
                <span className="hint">–</span>
                <input value={c.bgPlayersMax ?? ''} onChange={(e) => set('bgPlayersMax', digits(e.target.value))} inputMode="numeric" placeholder={t('Max')} aria-label={t('Most players')} />
              </div>
            </div>
            <div className="field-group">
              <label>{t('Play time (min)')}</label>
              <input value={c.bgPlayTime ?? ''} onChange={(e) => set('bgPlayTime', digits(e.target.value))} inputMode="numeric" placeholder={t('e.g. 60')} />
            </div>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Minimum age')}</label>
              <input value={c.bgMinAge ?? ''} onChange={(e) => set('bgMinAge', digits(e.target.value))} inputMode="numeric" placeholder={t('e.g. 10')} />
            </div>
            <div className="field-group">
              <label>{t('Weight (1–5)')}</label>
              <input value={c.bgWeight ?? ''} onChange={(e) => set('bgWeight', decimal(e.target.value))} inputMode="decimal" placeholder={t('e.g. 2.4')} />
            </div>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Year published')}</label>
              <input value={releaseYear} onChange={(e) => setReleaseYear(digits(e.target.value).slice(0, 4))} inputMode="numeric" placeholder={t('e.g. 2017')} />
            </div>
            <div className="field-group">
              <label>{t('BoardGameGeek id')}</label>
              <input value={c.bggId ?? ''} onChange={(e) => set('bggId', digits(e.target.value))} inputMode="numeric" placeholder={t('e.g. 174430')} />
            </div>
          </div>
          <TagEditor
            label={t('Categories')}
            tags={genres}
            onAdd={(g) => setGenres((prev) => prev.includes(g) ? prev : [...prev, g])}
            onRemove={(i) => setGenres((prev) => prev.filter((_, idx) => idx !== i))}
            placeholder={t('Add category')}
          />
          <ListField label={t('Mechanics')} placeholder={t('Add mechanic')} values={c.bgMechanics} onChange={(v) => set('bgMechanics', v)} />
          <div className="field-group">
            <label>{t('Description')}</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={6} />
          </div>

          <div className="form-section-header" data-belongs-to="progress">
            <span className="form-section-title">{t('Logged plays')}</span>
            <span className="form-section-hint">{t('Each game night: who played, who won, how long')}</span>
          </div>
          <div className="field-group">
            <label>{t('Logged plays')}</label>
            <BoardGamePlaysEditor plays={c.bgPlays ?? []} onChange={(v) => set('bgPlays', v)} />
          </div>
        </>
      )}

      {library === 'tcg_cards' && (
        <>
          <div className="form-section-header" data-belongs-to="identity">
            <span className="form-section-title">{t('About the card')}</span>
            <span className="form-section-hint">{t('Game, set, number, rarity')}</span>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Card game')}</label>
              <select value={c.cardGame ?? ''} onChange={(e) => set('cardGame', (e.target.value || undefined) as CardGame | undefined)}>
                <option value="">—</option>
                {CARD_GAME_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="field-group">
              <label>{t('Set')}</label>
              <input value={c.cardSet ?? ''} onChange={(e) => set('cardSet', e.target.value)} placeholder={t('e.g. Base Set')} />
            </div>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Set code')}</label>
              <input value={c.cardSetCode ?? ''} onChange={(e) => set('cardSetCode', e.target.value.toUpperCase())} placeholder={t('e.g. MH3')} />
            </div>
            <div className="field-group">
              <label>{t('Number')}</label>
              <input value={c.cardNumber ?? ''} onChange={(e) => set('cardNumber', e.target.value)} placeholder={t('e.g. 4/102')} />
            </div>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Rarity')}</label>
              <input value={c.cardRarity ?? ''} onChange={(e) => set('cardRarity', e.target.value)} placeholder={t('e.g. Rare Holo')} />
            </div>
            <div className="field-group">
              <label>{t('Type')}</label>
              <input value={c.cardType ?? ''} onChange={(e) => set('cardType', e.target.value)} placeholder={t('Optional')} />
            </div>
          </div>
          <div className="field-group">
            <label>{t('Illustrator')}</label>
            <input value={c.cardArtist ?? ''} onChange={(e) => set('cardArtist', e.target.value)} placeholder={t('Optional')} />
          </div>
          <div className="field-group">
            <label>{t('Description')}</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} placeholder={t('Card text')} />
          </div>

          <div className="form-section-header" data-belongs-to="progress">
            <span className="form-section-title">{t('Your copies')}</span>
            <span className="form-section-hint">{t('How many, which finish, what shape they are in, what they are worth')}</span>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Copies')}</label>
              <input value={c.cardQuantity ?? ''} onChange={(e) => set('cardQuantity', digits(e.target.value))} inputMode="numeric" placeholder="1" />
            </div>
            <div className="field-group">
              <label>{t('Foil')}</label>
              <div className="field-inline">
                <button type="button" className={c.cardFoil ? 'pill active' : 'pill'} aria-pressed={!!c.cardFoil} onClick={() => set('cardFoil', c.cardFoil ? undefined : true)}>
                  {c.cardFoil ? t('Yes') : t('No')}
                </button>
              </div>
            </div>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Condition')}</label>
              <select value={c.cardCondition ?? ''} onChange={(e) => set('cardCondition', (e.target.value || undefined) as CardCondition | undefined)}>
                <option value="">—</option>
                {CARD_CONDITION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="field-group">
              <label>{t('Language')}</label>
              <input value={c.cardLanguage ?? ''} onChange={(e) => set('cardLanguage', e.target.value)} placeholder={t('e.g. English')} />
            </div>
          </div>
          <div className="field-group">
            <label>{t('Market price')}</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={c.cardPrice ?? ''} onChange={(e) => setCollectible((prev) => ({ ...prev, cardPrice: decimal(e.target.value), cardPriceAt: undefined }))} inputMode="decimal" placeholder={t('One copy')} style={{ flex: 1 }} />
              <input value={c.cardPriceCurrency ?? ''} onChange={(e) => set('cardPriceCurrency', e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))} placeholder="USD" aria-label={t('Currency')} style={{ width: 70 }} />
            </div>
            {c.cardPriceAt && <p className="hint" style={{ marginTop: 4 }}>{t('Checked on {date}', { date: formatDay(c.cardPriceAt) })}</p>}
          </div>
        </>
      )}

      {library === 'figures' && (
        <>
          <div className="form-section-header" data-belongs-to="identity">
            <span className="form-section-title">{t('About the figure')}</span>
            <span className="form-section-hint">{t('Character, maker, line, scale')}</span>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Character')}</label>
              <input value={c.figCharacter ?? ''} onChange={(e) => set('figCharacter', e.target.value)} placeholder={t('e.g. Hatsune Miku')} />
            </div>
            <div className="field-group">
              <label>{t('Comes from')}</label>
              <input value={c.figSeries ?? ''} onChange={(e) => set('figSeries', e.target.value)} placeholder={t('e.g. Vocaloid')} />
            </div>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Maker')}</label>
              <input value={c.figMaker ?? ''} onChange={(e) => set('figMaker', e.target.value)} placeholder={t('e.g. Good Smile Company')} />
            </div>
            <div className="field-group">
              <label>{t('Line')}</label>
              <input value={c.figLine ?? ''} onChange={(e) => set('figLine', e.target.value)} placeholder={t('e.g. Nendoroid, figma, Pop Up Parade')} />
            </div>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Scale')}</label>
              <input value={c.figScale ?? ''} onChange={(e) => set('figScale', e.target.value)} placeholder={t('e.g. 1/7')} list="figure-scales" />
              <datalist id="figure-scales">
                {['1/4', '1/6', '1/7', '1/8', '1/12', t('Non-scale')].map((s) => <option key={s} value={s} />)}
              </datalist>
            </div>
            <div className="field-group">
              <label>{t('Height (mm)')}</label>
              <input value={c.figHeight ?? ''} onChange={(e) => set('figHeight', digits(e.target.value))} inputMode="numeric" placeholder={t('e.g. 230')} />
            </div>
          </div>
          <div className="field-grid two">
            <div className="field-group">
              <label>{t('Sculptor')}</label>
              <input value={c.figSculptor ?? ''} onChange={(e) => set('figSculptor', e.target.value)} placeholder={t('Optional')} />
            </div>
            <div className="field-group">
              <label>{t('Barcode (JAN / EAN)')}</label>
              <input value={c.figJan ?? ''} onChange={(e) => set('figJan', digits(e.target.value))} inputMode="numeric" placeholder={t('Optional')} />
            </div>
          </div>
          <div className="field-group">
            <label>{t('Still in its box')}</label>
            <div className="field-inline">
              <button type="button" className={c.figBoxed ? 'pill active' : 'pill'} aria-pressed={!!c.figBoxed} onClick={() => set('figBoxed', c.figBoxed ? undefined : true)}>
                {c.figBoxed ? t('Yes') : t('No')}
              </button>
            </div>
          </div>
          <div className="field-group">
            <label>{t('Description')}</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} />
          </div>
        </>
      )}

      <div className="form-section-header" data-belongs-to={library === 'board_games' ? 'history' : 'progress'}>
        <span className="form-section-title">{t('Purchase')}</span>
        <span className="form-section-hint">{t('Price, shop and when it arrived')}</span>
      </div>
      <div className="field-grid two">
        <div className="field-group">
          <label>{t('Price paid')}</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input value={c.pricePaid ?? ''} onChange={(e) => set('pricePaid', decimal(e.target.value))} inputMode="decimal" placeholder={t('e.g. 45')} style={{ flex: 1 }} />
            <input value={c.priceCurrency ?? ''} onChange={(e) => set('priceCurrency', e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))} placeholder="USD" aria-label={t('Currency')} style={{ width: 70 }} />
          </div>
        </div>
        <div className="field-group">
          <label>{t('Shop')}</label>
          <input value={c.shop ?? ''} onChange={(e) => set('shop', e.target.value)} placeholder={t('Optional')} />
        </div>
      </div>
      <div className="field-grid two">
        <div className="field-group">
          <label>{t('Release date')}</label>
          <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
        </div>
        <div className="field-group">
          <label>{t('Arrived on')}</label>
          <input type="date" value={c.acquiredAt ?? ''} onChange={(e) => set('acquiredAt', e.target.value)} />
        </div>
      </div>

      <div className="form-section-header" data-belongs-to="related">
        <span className="form-section-title">{t('Related & recommendations')}</span>
      </div>
      <div className="field-group">
        <label>{t('Franchise')}</label>
        <input value={franchise} onChange={(e) => setFranchise(e.target.value)} placeholder={t('Optional')} />
      </div>
      <div className="field-group">
        <label>{t('Related items')}</label>
        <RelatedListEditor
          related={relatedItems}
          options={sameLibrary}
          crossLibrary
          allItems={relatedCrossLibraryOptions}
          onAdd={(id) => setRelatedItems((prev) => [...prev, { itemId: id, relation: library === 'board_games' ? 'dlc' : 'same_series' }])}
          onRemove={(id) => setRelatedItems((prev) => prev.filter((r) => r.itemId !== id))}
          onChangeRelation={(id, r) => setRelatedItems((prev) => prev.map((x) => x.itemId === id ? { ...x, relation: r } : x))}
          pickerPlaceholder={t('Add related item… (any library)')}
        />
      </div>
      <div className="field-group">
        <label>{t('Recommendations')}</label>
        <RecommendationsEditor
          ids={recommendedItems}
          options={sameLibrary}
          onAdd={(id) => setRecommendedItems((prev) => [...prev, id])}
          onRemove={(id) => setRecommendedItems((prev) => prev.filter((x) => x !== id))}
          pickerPlaceholder={t('Add a recommendation…')}
        />
      </div>
    </>
  )
}
