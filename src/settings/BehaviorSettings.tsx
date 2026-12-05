import CustomStatusesEditor from './CustomStatusesEditor'
import DesktopShellSettings from './DesktopShellSettings'
import { hasDesktopShell } from '../app/desktop'
import type { Dispatch, SetStateAction } from 'react'
import { STARTUP_VIEWS, type Settings, type StartupCategoryMode, type StartupView } from '../app/settings'
import { CATEGORIES } from '../categories'
import { t } from '../i18n'
import { CategoryIcon } from '../icons'
import { sortOptionsFor, type Layout, type SortBy } from '../app/library'
import type { LibraryDefaults } from '../app/libraryDefaults'
import { RATING_SCALES, type RatingScale } from '../app/ratingScale'

const VIEW_LABELS: Record<StartupView, string> = { calendar: 'Calendar', stats: 'Stats', playlists: 'Playlists', arcade: 'Arcade', gacha: 'Gacha' }

const LAYOUTS: { value: Layout; label: string }[] = [
  { value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }, { value: 'compact', label: 'Compact' },
  { value: 'kanban', label: 'Kanban' }, { value: 'timeline', label: 'Timeline' }, { value: 'diary', label: 'Diary' },
]

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  setToast: (message: string) => void
}

export default function BehaviorSettings({ settings, setSettings, setToast }: Props) {
  return (
    <>
      <div className="field-group">
        <label>{t('Confirm before deleting')}</label>
        <div className="yesno">
          <button type="button" className={settings.confirmDelete ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, confirmDelete: true }))}>{t('Yes')}</button>
          <button type="button" className={!settings.confirmDelete ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, confirmDelete: false }))}>{t('No')}</button>
        </div>
      </div>
      <div className="field-group">
        <label>{t('Auto-mark as finished when you rate')}</label>
        <div className="yesno">
          <button type="button" className={(settings.autoStatusOnRate !== false) ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, autoStatusOnRate: true }))}>{t('Yes')}</button>
          <button type="button" className={(settings.autoStatusOnRate === false) ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, autoStatusOnRate: false }))}>{t('No')}</button>
        </div>
        <p className="hint">{t('Giving an item a rating (or setting a finished date) bumps its status to the "finished" bucket if it was still in backlog / in-progress. Games specifically go to')}{' '}<b>{t('Played')}</b> — <b>{t('Completed')}</b>{' '}{t('stays reserved for your "I 100%\'d it / got every achievement" flag. Every other library goes to Completed / Watched / Read / Listened. Off = every status change is manual.')}</p>
      </div>
      <div className="field-group">
        <label>{t('Stamp today\'s date when auto-completing')}</label>
        <div className="yesno">
          <button type="button" className={(settings.autoFinishedAtOnComplete !== false) ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, autoFinishedAtOnComplete: true }))}>{t('Yes')}</button>
          <button type="button" className={(settings.autoFinishedAtOnComplete === false) ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, autoFinishedAtOnComplete: false }))}>{t('No')}</button>
        </div>
        <p className="hint">{t('Only affects items that had no finished date when the auto-completion fires — an existing date is never overwritten.')}</p>
      </div>
      <div className="field-group">
        <label>{t('Blur adult covers')}</label>
        <div className="yesno">
          <button type="button" className={settings.blurAdultCovers ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, blurAdultCovers: true }))}>{t('Yes')}</button>
          <button type="button" className={!settings.blurAdultCovers ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, blurAdultCovers: false }))}>{t('No')}</button>
        </div>
        <p className="hint">{t('Covers and banners of titles marked 18+, rated Adults Only, or with an adults-only rating like NC-17 stay blurred until you hover them.')}</p>
      </div>
      <div className="field-group">
        <label>{t('Hide spoilers')}</label>
        <div className="yesno">
          <button type="button" className={settings.hideSpoilers ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, hideSpoilers: true }))}>{t('Yes')}</button>
          <button type="button" className={!settings.hideSpoilers ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, hideSpoilers: false }))}>{t('No')}</button>
        </div>
        <p className="hint">{t("Blurs the titles of episodes and chapters you haven't watched or read yet. Click one to show it.")}</p>
      </div>
      <div className="field-group">
        <label>{t('Fill in titles added with Quick add')}</label>
        <div className="yesno">
          <button type="button" className={settings.autoFillOnAdd !== false ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, autoFillOnAdd: true }))}>{t('Yes')}</button>
          <button type="button" className={settings.autoFillOnAdd === false ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, autoFillOnAdd: false }))}>{t('No')}</button>
        </div>
        <p className="hint">{t('Omnio looks the title up and, when a result has exactly that title, fills in the cover, description and the other fields you left empty. Anime and manga come from AniList and books from Open Library; movies, series and games need your TMDb or IGDB key in Integrations.')}</p>
      </div>
      {hasDesktopShell() && <DesktopShellSettings settings={settings} setSettings={setSettings} />}
      <div className="field-group">
        <label>{t('Desktop notifications for new episodes and chapters')}</label>
        <div className="yesno">
          <button type="button" className={settings.notifyNewEpisodes ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, notifyNewEpisodes: true }))}>{t('Yes')}</button>
          <button type="button" className={!settings.notifyNewEpisodes ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, notifyNewEpisodes: false }))}>{t('No')}</button>
        </div>
        <button type="button" className="secondary-btn compact" style={{ alignSelf: 'flex-start' }} onClick={async () => {
          const shown = await window.ipcRenderer.invoke('notify:desktop', 'Omnio', 'Notifications are working.')
          if (!shown) setToast(t('Your system blocked the notification. Check its notification settings for Omnio.'))
        }}>{t('Send a test notification')}</button>
        <p className="hint">{t('While Omnio is open, it lets you know when a new episode of an anime, donghua or series you\'re')}{' '}<b>watching</b>{' '}{t('comes out. Air times come from AniList, and from TMDb for series (needs your TMDb key in Integrations).')}{' '}{t("Manga, manhwa and manhua you're reading get one when MangaUpdates lists a new chapter.")}</p>
      </div>
      <div className="field-group">
        <label>{t('Remember sort per library')}</label>
        <div className="yesno">
          <button type="button" className={settings.rememberCategorySort ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, rememberCategorySort: true }))}>{t('Yes')}</button>
          <button type="button" className={!settings.rememberCategorySort ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, rememberCategorySort: false, categorySortModes: {} }))}>{t('No')}</button>
        </div>
        <p className="hint">{t('When on, each library keeps whichever sort you left it in ("Rating" in Games, "Alphabetical" in Music…). When off, every library opens sorted by "Most recent".')}</p>
      </div>
      <div className="field-group">
        <label>{t('Sort, view and rating scale per library')}</label>
        <p className="hint">{t('What each library opens with. "Default" sorts by most recent and keeps the view you were using.')}{' '}{t('The scale only changes how ratings look and are entered; they are kept the same underneath, so switching back and forth loses nothing.')}{settings.rememberCategorySort ? <>{' '}{t('A sort you pick by hand in a library is remembered over this one.')}</> : null}</p>
        <div className="library-defaults">
          {CATEGORIES.map((c) => {
            const own = settings.libraryDefaults?.[c.id] ?? {}
            const set = (patch: LibraryDefaults) => setSettings((s) => {
              const next = { ...(s.libraryDefaults?.[c.id] ?? {}), ...patch }
              const all = { ...(s.libraryDefaults ?? {}) }
              if (!next.sort && !next.layout && !next.rating) delete all[c.id]
              else all[c.id] = { ...(next.sort && { sort: next.sort }), ...(next.layout && { layout: next.layout }), ...(next.rating && { rating: next.rating }) }
              // A remembered sort would hide the one just chosen.
              const modes = { ...(s.categorySortModes ?? {}) }
              if ('sort' in patch) delete modes[c.id]
              return { ...s, libraryDefaults: all, categorySortModes: modes }
            })
            return (
              <div key={c.id} className="library-defaults-row">
                <span className="library-toggle-icon"><CategoryIcon id={c.id} /></span>
                <span className="library-defaults-name">{c.label}</span>
                <select value={own.sort ?? ''} onChange={(e) => set({ sort: (e.target.value || undefined) as SortBy | undefined })} aria-label={t('Sort for {library}', { library: c.label })}>
                  <option value="">{t('Default sort')}</option>
                  {sortOptionsFor(c.id, false).map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                </select>
                <select value={own.layout ?? ''} onChange={(e) => set({ layout: (e.target.value || undefined) as Layout | undefined })} aria-label={t('View for {library}', { library: c.label })}>
                  <option value="">{t('Default view')}</option>
                  {LAYOUTS.map((l) => <option key={l.value} value={l.value}>{t(l.label)}</option>)}
                </select>
                <select value={own.rating ?? ''} onChange={(e) => set({ rating: (e.target.value || undefined) as RatingScale | undefined })} aria-label={t('Rating scale for {library}', { library: c.label })}>
                  <option value="">{t('5 stars with halves')}</option>
                  {RATING_SCALES.filter((r) => r.value !== 'half').map((r) => <option key={r.value} value={r.value}>{t(r.label)}</option>)}
                </select>
              </div>
            )
          })}
        </div>
      </div>
      <div className="field-group">
        <label>{t('Your own statuses')}</label>
        <p className="hint">{t('Add statuses like "Replaying" or "Waiting for the sequel". Each one counts as one of the library\x27s statuses, so stats, Kanban and progress keep working, and it shows up in the editor, on cards, on detail pages and as a tab above the library.')}</p>
        <CustomStatusesEditor settings={settings} setSettings={setSettings} />
      </div>
      <div className="field-group">
        <label>{t('On startup, open')}</label>
        <select
          value={settings.startupCategory === 'library' || settings.startupCategory === 'view' ? `${settings.startupCategory}:${settings.startupTarget ?? ''}` : settings.startupCategory}
          onChange={(e) => {
            const [mode, target] = e.target.value.split(':') as [StartupCategoryMode, string | undefined]
            setSettings((s) => ({ ...s, startupCategory: mode, startupTarget: target }))
          }}
        >
          <option value="home">{t('Home dashboard')}</option>
          <option value="last">{t('Last used category')}</option>
          <option value="first">{t('First category')}</option>
          <optgroup label={t('A library')}>
            {CATEGORIES.map((c) => <option key={c.id} value={`library:${c.id}`}>{c.label}</option>)}
          </optgroup>
          <optgroup label={t('A view')}>
            {STARTUP_VIEWS.filter((v) => (v !== 'arcade' || settings.arcadeEnabled !== false) && (v !== 'gacha' || settings.gachaEnabled !== false))
              .map((v) => <option key={v} value={`view:${v}`}>{t(VIEW_LABELS[v])}</option>)}
          </optgroup>
        </select>
      </div>
      <div className="field-group">
        <label>{t('Item templates')}</label>
        <p className="hint">{t('When you save a template from the Add panel ("Save as template"), new items in that category prefill status / tags / (games: platforms · ownership · source). Clear one below.')}</p>
        {(() => {
          const entries = Object.entries(settings.itemTemplates ?? {})
            .filter(([id]) => CATEGORIES.some((c) => c.id === id))
          if (entries.length === 0) {
            return <p className="hint" style={{ marginTop: 6, opacity: 0.7 }}>{t('No templates saved yet.')}</p>
          }
          return (
            <div className="library-toggle-list stacked" style={{ marginTop: 6 }}>
              {entries.map(([id, tpl]) => {
                const cat = CATEGORIES.find((c) => c.id === id)
                if (!cat || !tpl) return null
                const parts: string[] = []
                if (tpl.gameStatus) parts.push(tpl.gameStatus.replace(/_/g, ' '))
                if (tpl.watchStatus) parts.push(tpl.watchStatus.replace(/_/g, ' '))
                if (tpl.seriesStatus) parts.push(tpl.seriesStatus.replace(/_/g, ' '))
                if (tpl.mangaStatus) parts.push(tpl.mangaStatus.replace(/_/g, ' '))
                if (tpl.bookStatus) parts.push(tpl.bookStatus.replace(/_/g, ' '))
                if (tpl.visualNovelStatus) parts.push(tpl.visualNovelStatus.replace(/_/g, ' '))
                if (tpl.consumed !== undefined) parts.push(tpl.consumed ? 'consumed' : 'unconsumed')
                if (tpl.ownership) parts.push(tpl.ownership)
                if (tpl.gameSource) parts.push(tpl.gameSource)
                if (tpl.platforms && tpl.platforms.length > 0) parts.push(`platforms: ${tpl.platforms.join(', ')}`)
                if (tpl.tags && tpl.tags.length > 0) parts.push(`tags: ${tpl.tags.join(', ')}`)
                return (
                  <div key={id} className="library-toggle-row" style={{ justifyContent: 'space-between' }}>
                    <span className="library-toggle-icon"><CategoryIcon id={id} /></span>
                    <span style={{ flex: 1 }}>
                      <b>{cat.label}</b>
                      {parts.length > 0 && <span style={{ marginLeft: 8, color: 'var(--text-dim)', fontSize: 12 }}>{parts.join(' · ')}</span>}
                    </span>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setSettings((s) => {
                        const rest = { ...(s.itemTemplates ?? {}) }
                        delete rest[id]
                        return { ...s, itemTemplates: rest }
                      })}
                    >{t('Clear')}</button>
                  </div>
                )
              })}
            </div>
          )
        })()}
      </div>
    </>
  )
}
