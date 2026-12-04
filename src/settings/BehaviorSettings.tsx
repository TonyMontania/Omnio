import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { CATEGORIES } from '../categories'
import { t } from '../i18n'
import { CategoryIcon } from '../icons'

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
        <label>{t('On startup, open')}</label>
        <div className="yesno">
          <button type="button" className={settings.startupCategory === 'home' ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, startupCategory: 'home' }))}>{t('Home dashboard')}</button>
          <button type="button" className={settings.startupCategory === 'last' ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, startupCategory: 'last' }))}>{t('Last used category')}</button>
          <button type="button" className={settings.startupCategory === 'first' ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, startupCategory: 'first' }))}>{t('First category')}</button>
        </div>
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
