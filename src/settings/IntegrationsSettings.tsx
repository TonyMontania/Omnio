import { APP_VERSION } from '../app/updates'
import type { Dispatch, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { type UpdateInfo } from '../app/updates'
import { type ApiGuideId } from '../components/ApiRegistrationGuide'
import { t } from '../i18n'
import { invoke } from '../utils/ipc'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  setToast: (message: string) => void
  setApiGuide: (guide: ApiGuideId) => void
  updateInfo: UpdateInfo | null
  updateCheckState: 'idle' | 'checking' | 'up-to-date' | 'error'
  updateCheckError: string | null
  runUpdateCheck: (silent: boolean) => Promise<void>
  startAssistedDownload: () => Promise<void>
}

export default function IntegrationsSettings({ settings, setSettings, setToast, setApiGuide, updateInfo, updateCheckState, updateCheckError, runUpdateCheck, startAssistedDownload }: Props) {
  return (
    <>
      <div className="settings-section-title">{t('Network')}</div>
      <div className="field-group">
        <label>{t('HTTP proxy (optional)')}</label>
        <input
          type="text"
          placeholder="http://user:pass@host:port"
          value={settings.httpProxy ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, httpProxy: e.target.value }))}
          onBlur={() => window.ipcRenderer.invoke('proxy:apply', settings.httpProxy ?? '').then((r) => {
            setToast(r?.ok ? (settings.httpProxy ? t('Proxy applied') : t('Proxy cleared')) : t('Proxy failed: {error}', { error: r?.error ?? 'unknown' }))
          })}
        />
        <p className="hint">
          {t('Routes every outbound request from Omnio (metadata fetchers, cover downloads, in-app updater) through the given HTTP(S) proxy. Useful for Docker / NAS deployments behind a corporate firewall or a Pi-hole. Leave empty for a direct connection. Takes effect on blur; also re-applied on every startup.')}
        </p>
      </div>
      <div className="settings-section-title">{t('Integrations · API keys')}</div>
      {/* Sorted alphabetically by service name so users can scan the list. */}
      <div className="field-group">
        <label className="api-key-label">
          <span>{t('AniDB client name (Anime · Donghua)')}</span>
          <button type="button" className="api-key-help" onClick={() => setApiGuide('anidb')} title={t('How to fill the AniDB form')}>{t('? How to fill')}</button>
        </label>
        <input
          type="text"
          placeholder={t('e.g. omnio')}
          value={settings.anidbClient ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, anidbClient: e.target.value }))}
        />
        <p className="hint">
          {t('AniDB\'s HTTP API requires a client name registered at')}{' '}<code>anidb.net/software/add</code>{t('. Enter the name here to enable the AniDB deep-fetch button in the anime / donghua editors. Deep metadata (creators per episode, weighted tags, cross-refs) — coexists with AniList / MAL / Kitsu. Rate-limited to one request per two seconds per AniDB\'s terms.')}
        </p>
      </div>
      <div className="field-group">
        <label className="api-key-label">
          <span>{t('ComicVine (Western Comics)')}</span>
          <button type="button" className="api-key-help" onClick={() => setApiGuide('comicvine')} title={t('Where to get the ComicVine key')}>{t('? How to fill')}</button>
        </label>
        <input
          type="password"
          placeholder={t('Paste your ComicVine key…')}
          value={settings.comicvineApiKey ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, comicvineApiKey: e.target.value }))}
        />
        <p className="hint">{t('Free key at')}{' '}<code>comicvine.gamespot.com/api/</code>{' '}{t('— Marvel, DC, Image, indies.')}</p>
      </div>
      <div className="field-group">
        <label className="api-key-label">
          <span>{t('IGDB (Games — full metadata) — Twitch Client ID + Secret')}</span>
          <button type="button" className="api-key-help" onClick={() => setApiGuide('igdb')} title={t('How to register a Twitch app for IGDB')}>{t('? How to fill')}</button>
        </label>
        <input
          type="text"
          placeholder={t('Client ID')}
          value={settings.igdbClientId ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, igdbClientId: e.target.value }))}
        />
        <input
          type="password"
          placeholder={t('Client Secret')}
          value={settings.igdbClientSecret ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, igdbClientSecret: e.target.value }))}
          style={{ marginTop: 6 }}
        />
        <p className="hint">{t('Free Twitch app at')}{' '}<code>dev.twitch.tv/console/apps</code>{' '}{t('(Application Integration, any localhost redirect).')}</p>
      </div>
      <div className="field-group">
        <label className="api-key-label">
          <span>{t('SteamGridDB (Games — covers / banners / logos)')}</span>
          <button type="button" className="api-key-help" onClick={() => setApiGuide('sgdb')} title={t('Where to get the SteamGridDB key')}>{t('? How to fill')}</button>
        </label>
        <input
          type="password"
          placeholder={t('Paste your SteamGridDB key…')}
          value={settings.sgdbApiKey ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, sgdbApiKey: e.target.value }))}
        />
        <p className="hint">{t('Free key at')}{' '}<code>steamgriddb.com/profile/preferences/api</code>.</p>
      </div>
      <div className="field-group">
        <label>{t('Steam account (achievement unlocks)')}</label>
        <input
          type="password"
          placeholder={t('Steam Web API key…')}
          value={settings.steamApiKey ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, steamApiKey: e.target.value }))}
        />
        <input
          placeholder={t('Your Steam profile (URL, ID or custom name)')}
          value={settings.steamProfile ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, steamProfile: e.target.value }))}
          style={{ marginTop: 6 }}
        />
        <p className="hint">{t('Brings over which achievements you unlocked and exactly when. Free key at')}{' '}<code>steamcommunity.com/dev/apikey</code>{'. '}{t('Your profile\'s "Game details" have to be public.')}</p>
      </div>
      <div className="field-group">
        <label>{t('RetroAchievements account')}</label>
        <input
          placeholder={t('RetroAchievements username')}
          value={settings.raUsername ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, raUsername: e.target.value }))}
        />
        <input
          type="password"
          placeholder={t('Web API key…')}
          value={settings.raApiKey ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, raApiKey: e.target.value }))}
          style={{ marginTop: 6 }}
        />
        <p className="hint">{t('Imports a retro game\'s achievements with your unlocks. The key is under')}{' '}<code>retroachievements.org/settings</code>{' '}{t('(Keys → Web API Key).')}</p>
      </div>
      <div className="field-group">
        <label>{t('Refresh unlocks when opening a game')}</label>
        <div className="yesno">
          <button type="button" className={settings.achievementAutoSync !== false ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, achievementAutoSync: true }))}>{t('Yes')}</button>
          <button type="button" className={settings.achievementAutoSync === false ? 'pill active' : 'pill'} onClick={() => setSettings((s) => ({ ...s, achievementAutoSync: false }))}>{t('No')}</button>
        </div>
        <p className="hint">{t('When a game linked to Steam or RetroAchievements opens, Omnio checks for new unlocks in the background (at most every few hours per game).')}</p>
      </div>
      <div className="field-group">
        <label className="api-key-label">
          <span>{t('TMDb (Movies + Series)')}</span>
          <button type="button" className="api-key-help" onClick={() => setApiGuide('tmdb')} title={t('How to fill the TMDb v3 API form')}>{t('? How to fill')}</button>
        </label>
        <input
          type="password"
          placeholder={t('Paste your TMDb v3 API key…')}
          value={settings.tmdbApiKey ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, tmdbApiKey: e.target.value }))}
        />
        <p className="hint">{t('Free v3 key at')}{' '}<code>themoviedb.org/settings/api</code>.</p>
      </div>
      <div className="field-group">
        <label>{t('OMDb (IMDb, Rotten Tomatoes and Metacritic scores)')}</label>
        <input
          type="password"
          placeholder={t('Paste your OMDb API key…')}
          value={settings.omdbApiKey ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, omdbApiKey: e.target.value }))}
        />
        <p className="hint">{t('Free key at')}{' '}<code>omdbapi.com/apikey.aspx</code>{' '}{t('(the email brings an activation link). While Omnio is open, movies and series get their scores a few at a time and refresh them once a month.')}</p>
      </div>
      <div className="field-group">
        <label>{t('Last.fm (Music)')}</label>
        <input
          type="password"
          placeholder={t('Free API key from last.fm/api/account/create…')}
          value={settings.lastFmApiKey ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, lastFmApiKey: e.target.value }))}
        />
        <input
          type="text"
          placeholder={t('Your Last.fm username')}
          value={settings.lastFmUsername ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, lastFmUsername: e.target.value }))}
          style={{ marginTop: 6 }}
        />
        <p className="hint">{t('Feeds the "Sync from Last.fm" importer — maps your top-scrobbled albums onto the Music library and pre-fills playcounts.')}</p>
      </div>

      <div className="field-group">
        <label>{t('setlist.fm (Concerts)')}</label>
        <input
          type="password"
          placeholder={t('Paste your setlist.fm API key…')}
          value={settings.setlistFmApiKey ?? ''}
          onChange={(e) => setSettings((s) => ({ ...s, setlistFmApiKey: e.target.value }))}
        />
        <p className="hint">{t('Free key at')}{' '}<code>api.setlist.fm</code>{' '}{t("(log in and apply for a key; non-commercial use). An artist's concert log can then find a show by its date and bring the songs played.")}</p>
      </div>

      <p className="hint" style={{ marginTop: -6 }}>{t('AniList, Kitsu, MangaDex, MusicBrainz and MyAnimeList need no key — they work out of the box.')}</p>

      <div className="settings-section-title">{t('Updates')}</div>
      <div className="field-group">
        <label>{t('Check for updates')}</label>
        <div className="settings-actions">
          <button type="button" className="secondary-btn" onClick={() => runUpdateCheck(false)} disabled={updateCheckState === 'checking'}>
            {updateCheckState === 'checking' ? t('Checking…') : t('Check for updates')}
          </button>
          {updateInfo?.matchedAssetUrl && (
            <button type="button" className="secondary-btn" onClick={startAssistedDownload}>
              {t('⬇ Update to {latest}', { latest: updateInfo.latest })}
            </button>
          )}
          {updateInfo && (
            <button type="button" className="secondary-btn" onClick={() => { if (updateInfo.htmlUrl) invoke('updates:open-url', updateInfo.htmlUrl) }}>
              {t('↗ Open release page')}
            </button>
          )}
        </div>
        {updateCheckState === 'up-to-date' && !updateInfo && (
          <p className="hint">{t('You\'re on the latest — v{APP_VERSION}.', { APP_VERSION: APP_VERSION })}</p>
        )}
        {updateCheckState === 'error' && (
          <p className="hint" style={{ color: 'var(--danger)' }}>{t('Couldn\'t reach GitHub: {updateCheckError}', { updateCheckError: updateCheckError })}</p>
        )}
        {updateInfo && (
          <p className="hint">{t('Omnio {latest} released. You\'re on {current}. Downloads work for portable, NSIS, DMG, AppImage — pick your build on the release page.', { latest: updateInfo.latest, current: updateInfo.current })}</p>
        )}
      </div>
    </>
  )
}
