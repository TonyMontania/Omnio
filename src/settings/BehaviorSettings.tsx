import CustomStatusesEditor from './CustomStatusesEditor'
import DesktopShellSettings from './DesktopShellSettings'
import PinLockSettings from './PinLockSettings'
import { SettingsGroup, SettingsRow, YesNo } from './SettingsLayout'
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
  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }))

  return (
    <>
      <SettingsGroup title={t('Adding and finishing')}>
        <SettingsRow
          label={t('Fill in titles added with Quick add')}
          hint={t('Omnio looks the title up and, when a result has exactly that title, fills in the cover, description and the other fields you left empty. Anime and manga come from AniList and books from Open Library; movies, series and games need your TMDb or IGDB key in Integrations.')}
          control={<YesNo value={settings.autoFillOnAdd !== false} onChange={(v) => set({ autoFillOnAdd: v })} />}
        />
        <SettingsRow
          label={t('Auto-mark as finished when you rate')}
          hint={t('Rating a title, or giving it a finished date, moves it to finished if it was still pending or in progress. Games go to Played; Completed stays for when you get everything. Off = you change every status yourself.')}
          control={<YesNo value={settings.autoStatusOnRate !== false} onChange={(v) => set({ autoStatusOnRate: v })} />}
        />
        <SettingsRow
          label={t('Stamp today\'s date when auto-completing')}
          hint={t('Only affects items that had no finished date when the auto-completion fires — an existing date is never overwritten.')}
          control={<YesNo value={settings.autoFinishedAtOnComplete !== false} onChange={(v) => set({ autoFinishedAtOnComplete: v })} />}
        />
        <SettingsRow
          label={t('Confirm before deleting')}
          control={<YesNo value={!!settings.confirmDelete} onChange={(v) => set({ confirmDelete: v })} />}
        />
        <SettingsRow
          label={t('Item templates')}
          hint={t('When you save a template from the Add panel ("Save as template"), new items in that category prefill status / tags / (games: platforms · ownership · source). Clear one below.')}
        >
          <TemplateList settings={settings} setSettings={setSettings} />
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t('Libraries')}>
        <SettingsRow
          label={t('On startup, open')}
          control={
            <select
              aria-label={t('On startup, open')}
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
          }
        />
        <SettingsRow
          label={t('Remember sort per library')}
          hint={t('When on, each library keeps whichever sort you left it in ("Rating" in Games, "Alphabetical" in Music…). When off, every library opens sorted by "Most recent".')}
          control={<YesNo value={!!settings.rememberCategorySort} onChange={(v) => setSettings((s) => ({ ...s, rememberCategorySort: v, ...(v ? {} : { categorySortModes: {} }) }))} />}
        />
        <SettingsRow
          label={t('Sort, view and rating scale per library')}
          hint={<>{t('What each library opens with. "Default" sorts by most recent and keeps the view you were using.')}{' '}{t('The scale only changes how ratings look and are entered; they are kept the same underneath, so switching back and forth loses nothing.')}{settings.rememberCategorySort ? <>{' '}{t('A sort you pick by hand in a library is remembered over this one.')}</> : null}</>}
        >
          <LibraryDefaultsTable settings={settings} setSettings={setSettings} />
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup
        title={t('Your own statuses')}
        description={t('Add statuses like "Replaying" or "Waiting for the sequel". Each one counts as one of the library\x27s statuses, so stats, Kanban and progress keep working, and it shows up in the editor, on cards, on detail pages and as a tab above the library.')}
      >
        <div className="settings-row">
          <div className="settings-row-body"><CustomStatusesEditor settings={settings} setSettings={setSettings} /></div>
        </div>
      </SettingsGroup>

      <SettingsGroup title={t('Spoilers and adult content')}>
        <SettingsRow
          label={t('Hide spoilers')}
          hint={t("Blurs the titles of episodes and chapters you haven't watched or read yet. Click one to show it.")}
          control={<YesNo value={!!settings.hideSpoilers} onChange={(v) => set({ hideSpoilers: v })} />}
        />
        <SettingsRow
          label={t('Blur adult covers')}
          hint={t('Covers and banners of titles marked 18+, rated Adults Only, or with an adults-only rating like NC-17 stay blurred until you hover them.')}
          control={<YesNo value={!!settings.blurAdultCovers} onChange={(v) => set({ blurAdultCovers: v })} />}
        />
      </SettingsGroup>

      <SettingsGroup title={t('Game controller')}>
        <SettingsRow
          label={t('Use a game controller')}
          hint={t('With a controller connected, the d-pad or left stick moves around, A selects, B goes back, X opens a title\'s menu, LB and RB switch library, Y opens search, Start goes Home and the right stick scrolls.')}
          control={<YesNo value={settings.gamepad !== false} onChange={(v) => set({ gamepad: v })} />}
        />
      </SettingsGroup>

      <PinLockSettings settings={settings} setSettings={setSettings} setToast={setToast} />

      <SettingsGroup title={t('Notifications')}>
        <SettingsRow
          label={t('Desktop notifications for new episodes and chapters')}
          hint={<>{t("While Omnio is open, it lets you know when a new episode of an anime, donghua or series you're watching comes out. Air times come from AniList, and for series from TMDb when you have a key, or TVmaze without one.")}{' '}{t("Manga, manhwa and manhua you're reading get one when MangaUpdates lists a new chapter.")}</>}
          control={<YesNo value={!!settings.notifyNewEpisodes} onChange={(v) => set({ notifyNewEpisodes: v })} />}
        >
          <div>
            <button type="button" className="secondary-btn compact" onClick={async () => {
              const shown = await window.ipcRenderer.invoke('notify:desktop', 'Omnio', 'Notifications are working.')
              if (!shown) setToast(t('Your system blocked the notification. Check its notification settings for Omnio.'))
            }}>{t('Send a test notification')}</button>
          </div>
        </SettingsRow>
        <SettingsRow
          label={t('Price drops on your wishlist')}
          hint={t('Once a day while Omnio is open, the games on your wishlist get their best current price, and you get a desktop notification when one is cheaper than the last time.')}
          control={<YesNo value={settings.notifyPriceDrops !== false} onChange={(v) => set({ notifyPriceDrops: v })} />}
        />
      </SettingsGroup>

      {hasDesktopShell() && (
        <SettingsGroup title={t('Desktop app')}>
          <DesktopShellSettings settings={settings} setSettings={setSettings} />
        </SettingsGroup>
      )}
    </>
  )
}

function LibraryDefaultsTable({ settings, setSettings }: { settings: Settings; setSettings: Dispatch<SetStateAction<Settings>> }) {
  return (
    <div className="library-defaults">
      <div className="library-defaults-row library-defaults-head" aria-hidden="true">
        <span />
        <span>{t('Library')}</span>
        <span>{t('Sort')}</span>
        <span>{t('View')}</span>
        <span>{t('Rating scale')}</span>
      </div>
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
  )
}

function TemplateList({ settings, setSettings }: { settings: Settings; setSettings: Dispatch<SetStateAction<Settings>> }) {
  const entries = Object.entries(settings.itemTemplates ?? {}).filter(([id]) => CATEGORIES.some((c) => c.id === id))
  if (entries.length === 0) return <p className="settings-row-note">{t('No templates saved yet.')}</p>
  return (
    <div className="library-toggle-list stacked">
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
}
