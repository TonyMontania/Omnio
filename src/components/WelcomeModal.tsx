import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { CATEGORIES } from '../categories'
import { t } from '../i18n'
import { CategoryIcon } from '../icons'
import { type CategoryId } from '../types/items'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  welcomeStep: 'libraries' | 'keys' | 'tips'
  setWelcomeStep: (step: 'libraries' | 'keys' | 'tips') => void
  welcomePicks: Record<string, boolean>
  setWelcomePicks: Dispatch<SetStateAction<Record<string, boolean>>>
  setActiveCategory: (id: CategoryId) => void
}

// First-launch welcome: pick libraries, add API keys, a few tips.
export default function WelcomeModal({ settings, setSettings, welcomeStep, setWelcomeStep, welcomePicks, setWelcomePicks, setActiveCategory }: Props) {
  return (
    <div className="modal-overlay">
      <div className="modal-box welcome-modal">
        <p className="modal-brand">{t('Welcome to Omnio')}</p>
        {welcomeStep === 'libraries' ? (
          <>
            <p className="modal-message">
              {t('Which libraries do you want to enable? You can turn them on or off later in')}{' '}<b>{t('Settings → Libraries')}</b>.
            </p>
            <div className="library-toggle-list welcome-libs">
              {CATEGORIES.map((cat) => {
                const checked = welcomePicks[cat.id] ?? true
                return (
                  <label key={cat.id} className="library-toggle-row">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setWelcomePicks((p) => ({ ...p, [cat.id]: !checked }))}
                    />
                    <span className="library-toggle-icon"><CategoryIcon id={cat.id} /></span>
                    <span>{cat.label}</span>
                  </label>
                )
              })}
            </div>
            <div className="modal-actions" style={{ gap: 8 }}>
              <span style={{ marginRight: 'auto', fontSize: 12, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>1 / 3</span>
              <button className="danger-solid" onClick={() => {
                const picked = CATEGORIES.filter((c) => welcomePicks[c.id] ?? true).map((c) => c.id)
                setSettings((s) => ({ ...s, enabledCategories: picked.length > 0 ? picked : CATEGORIES.map((c) => c.id) }))
                const firstEnabled = picked[0]
                if (firstEnabled) setActiveCategory(firstEnabled)
                setWelcomeStep('keys')
              }}>{t('Continue →')}</button>
            </div>
          </>
        ) : welcomeStep === 'keys' ? (
          <>
            <p className="modal-message">
              {t('API keys for metadata sources — optional but they unlock the ↗ Fetch buttons in the editors. All free, keyless sources (AniList, MAL, Kitsu, MangaDex, MusicBrainz, OpenLibrary) work out of the box.')}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('SteamGridDB (game covers/banners/logos)')}</span>
                <input type="password" placeholder={t('Free key at steamgriddb.com/profile/preferences/api')} value={settings.sgdbApiKey ?? ''} onChange={(e) => setSettings((s) => ({ ...s, sgdbApiKey: e.target.value }))} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('TMDb (movies + series)')}</span>
                <input type="password" placeholder={t('Free v3 key at themoviedb.org/settings/api')} value={settings.tmdbApiKey ?? ''} onChange={(e) => setSettings((s) => ({ ...s, tmdbApiKey: e.target.value }))} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('IGDB (games full metadata) — Twitch Client ID + Secret')}</span>
                <input type="text" placeholder={t('Client ID (dev.twitch.tv/console/apps)')} value={settings.igdbClientId ?? ''} onChange={(e) => setSettings((s) => ({ ...s, igdbClientId: e.target.value }))} />
                <input type="password" placeholder={t('Client Secret')} value={settings.igdbClientSecret ?? ''} onChange={(e) => setSettings((s) => ({ ...s, igdbClientSecret: e.target.value }))} />
              </label>
            </div>
            <div className="modal-actions" style={{ gap: 8, marginTop: 16 }}>
              <span style={{ marginRight: 'auto', fontSize: 12, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>2 / 3</span>
              <button className="secondary-btn" onClick={() => setWelcomeStep('libraries')}>{t('← Back')}</button>
              <button className="secondary-btn" onClick={() => setWelcomeStep('tips')}>{t('Skip →')}</button>
              <button className="danger-solid" onClick={() => setWelcomeStep('tips')}>{t('Continue →')}</button>
            </div>
          </>
        ) : (
          <>
            <p className="modal-message">
              {t('You\'re all set. A few tips to get started:')}
            </p>
            <ul className="welcome-tips">
              <li>{t('Pick a library from the Home dashboard.')}</li>
              <li>{t('Click')}{' '}<b>{t('+ Add')}</b>{' '}{t('or use')}{' '}<b>{t('↗ Fetch metadata')}</b>{' '}{t('in the editor to fill fields from AniList / TMDb / IGDB / etc.')}</li>
              <li>{t('Personalize theme, density, card fields and card zoom in')}{' '}<b>{t('Settings')}</b>.</li>
              <li>{t('Press')}{' '}<b>?</b>{' '}{t('anytime for the shortcuts cheatsheet ·')}{' '}<b>{t('Ctrl+K')}</b>{' '}{t('for global search ·')}{' '}<b>{t('F5')}</b>{' '}{t('to refresh.')}</li>
              <li>{t('Right-click any card for quick actions (open, edit, duplicate, move, delete).')}</li>
            </ul>
            <div className="modal-actions" style={{ gap: 8 }}>
              <span style={{ marginRight: 'auto', fontSize: 12, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>3 / 3</span>
              <button className="secondary-btn" onClick={() => setWelcomeStep('keys')}>{t('← Back')}</button>
              <button className="danger-solid" onClick={() => setSettings((s) => ({ ...s, welcomeShown: true }))}>{t('Get started')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
