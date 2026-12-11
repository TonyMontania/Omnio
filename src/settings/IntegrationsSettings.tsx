import { APP_VERSION } from '../app/updates'
import type { ChangeEvent, Dispatch, ReactNode, SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { type UpdateInfo } from '../app/updates'
import { type ApiGuideId } from '../components/ApiRegistrationGuide'
import { t } from '../i18n'
import { invoke } from '../utils/ipc'
import { Choice, ReadyBadge, SecretInput, SettingsGroup, SettingsRow, YesNo } from './SettingsLayout'
import { OMNIO_DISCORD_APP_ID } from '../hooks/useDiscordPresence'
import { presenceActivity } from '../utils/discordPresence'
import { isTauriHost } from '../utils/ipc-shim'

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

/** Sources that work with nothing to set up. */
const KEYLESS = ['AniList', 'Bangumi', 'Kitsu', 'MangaDex', 'MangaUpdates', 'MusicBrainz', 'MyAnimeList', 'Open Library', 'Pokémon TCG', 'Scryfall', 'Shikimori', 'TVmaze', 'VGMdb', 'VNDB', 'YGOPRODeck']

const filled = (...values: (string | undefined)[]) => values.every((v) => !!v?.trim())

export default function IntegrationsSettings({ settings, setSettings, setToast, setApiGuide, updateInfo, updateCheckState, updateCheckError, runUpdateCheck, startAssistedDownload }: Props) {
  const field = <K extends keyof Settings>(key: K) => ({
    value: (settings[key] as string | undefined) ?? '',
    onChange: (v: string) => setSettings((s) => ({ ...s, [key]: v })),
  })

  // A service row: what it adds, whether it's ready, the guide button and its fields.
  const service = (name: string, hint: ReactNode, ready: boolean, guide: ApiGuideId | null, body: ReactNode, note?: ReactNode) => (
    <SettingsRow
      label={name}
      hint={hint}
      control={<>
        <ReadyBadge ready={ready} />
        {guide && <button type="button" className="api-key-help" onClick={() => setApiGuide(guide)}>{t('How to get one')}</button>}
      </>}
    >
      {body}
      {note && <p className="settings-row-note">{note}</p>}
    </SettingsRow>
  )

  const keysSet = [
    filled(settings.igdbClientId, settings.igdbClientSecret), filled(settings.sgdbApiKey), filled(settings.steamApiKey, settings.steamProfile),
    filled(settings.raUsername, settings.raApiKey), filled(settings.tmdbApiKey), filled(settings.omdbApiKey), filled(settings.anidbClient),
    filled(settings.comicvineApiKey), filled(settings.lastFmApiKey), filled(settings.setlistFmApiKey), filled(settings.ticketmasterApiKey), filled(settings.discogsUser, settings.discogsToken), filled(settings.acoustidKey), filled(settings.hardcoverToken), filled(settings.bggToken), filled(settings.itadApiKey), filled(settings.psnNpsso), filled(settings.xboxApiKey),
    filled(settings.speedrunUser),
  ]

  return (
    <>
      <SettingsGroup
        title={t('Metadata sources')}
        description={<>{t('Most sources work right away. The ones below need a free key of your own, which is saved with your settings and only sent to its own service.')}{' '}{t('{n} of {total} are set up.', { n: keysSet.filter(Boolean).length, total: keysSet.length })}</>}
      >
        <SettingsRow label={t('Ready without a key')}>
          <div className="settings-chip-list">
            {KEYLESS.map((s) => <span key={s} className="pill static">{s}</span>)}
          </div>
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t('Games')}>
        {service('IGDB', t('Full game details: description, developers, platforms, release date, age rating and series.'), filled(settings.igdbClientId, settings.igdbClientSecret), 'igdb',
          <div className="settings-row-pair">
            <input type="text" placeholder={t('Client ID')} aria-label={t('Client ID')} {...inputProps(field('igdbClientId'))} />
            <SecretInput placeholder={t('Client Secret')} {...field('igdbClientSecret')} />
          </div>,
          <>{t('Free Twitch app at')}{' '}<code>dev.twitch.tv/console/apps</code>{' '}{t('(Application Integration, any localhost redirect).')}</>)}
        {service('SteamGridDB', t('Covers, banners and logos for games.'), filled(settings.sgdbApiKey), 'sgdb',
          <SecretInput placeholder={t('Paste your SteamGridDB key…')} {...field('sgdbApiKey')} />,
          <>{t('Free key at')}{' '}<code>steamgriddb.com/profile/preferences/api</code>.</>)}
        {service('IsThereAnyDeal', t("Wishlist prices from more stores, in your country's currency. Without a key, prices come from CheapShark in US dollars."), filled(settings.itadApiKey), null,
          <div className="settings-row-pair">
            <SecretInput placeholder={t('Paste your IsThereAnyDeal API key…')} {...field('itadApiKey')} />
            <input type="text" maxLength={2} placeholder={t('Country (US, AR, ES…)')} aria-label={t('Country for prices')} {...inputProps(field('priceCountry'))} />
          </div>,
          <>{t('Free key at')}{' '}<code>isthereanydeal.com/apps/my/</code>{' '}{t('(register an app; only the API key is needed).')}</>)}
        {service('Steam', t('Brings over which achievements you unlocked and exactly when.'), filled(settings.steamApiKey, settings.steamProfile), null,
          <div className="settings-row-pair">
            <SecretInput placeholder={t('Steam Web API key…')} {...field('steamApiKey')} />
            <input type="text" placeholder={t('Your Steam profile (URL, ID or custom name)')} aria-label={t('Your Steam profile (URL, ID or custom name)')} {...inputProps(field('steamProfile'))} />
          </div>,
          <>{t('Free key at')}{' '}<code>steamcommunity.com/dev/apikey</code>{'. '}{t('Your profile\'s "Game details" have to be public.')}</>)}
        {service('RetroAchievements', t('Imports a retro game\'s achievements with your unlocks.'), filled(settings.raUsername, settings.raApiKey), null,
          <div className="settings-row-pair">
            <input type="text" placeholder={t('RetroAchievements username')} aria-label={t('RetroAchievements username')} {...inputProps(field('raUsername'))} />
            <SecretInput placeholder={t('Web API key…')} {...field('raApiKey')} />
          </div>,
          <>{t('The key is under')}{' '}<code>retroachievements.org/settings</code>{' '}{t('(Keys → Web API Key).')}</>)}
        {service('PlayStation', t("Brings over your trophies and when you earned them. Sony has no public API: this uses the PlayStation app's, which is unofficial and may stop working."), filled(settings.psnNpsso), null,
          <SecretInput placeholder={t('Paste your NPSSO token…')} {...field('psnNpsso')} />,
          <>{t('Sign in at playstation.com, then open')}{' '}<code>ca.account.sony.com/api/v1/ssocookie</code>{' '}{t('and copy the npsso value. It expires after about two months; paste a new one then.')}</>)}
        {service('Xbox', t('Brings over your Xbox achievements and when you unlocked them, through OpenXBL.'), filled(settings.xboxApiKey), null,
          <SecretInput placeholder={t('Paste your OpenXBL API key…')} {...field('xboxApiKey')} />,
          <>{t('Sign in with your Xbox account at')}{' '}<code>xbl.io</code>{' '}{t('and create a free API key on your profile page.')}</>)}
        {service('speedrun.com', t('Brings over your personal bests: time, place and category, with a link to each run.'), filled(settings.speedrunUser), null,
          <input type="text" placeholder={t('Your speedrun.com username')} aria-label={t('Your speedrun.com username')} {...inputProps(field('speedrunUser'))} />,
          <>{t('No key needed; only the username is sent.')}</>)}
        <SettingsRow
          label={t('Refresh unlocks when opening a game')}
          hint={t('When a game linked to Steam, RetroAchievements, PlayStation or Xbox opens, Omnio checks for new unlocks in the background (at most every few hours per game).')}
          control={<YesNo value={settings.achievementAutoSync !== false} onChange={(v) => setSettings((s) => ({ ...s, achievementAutoSync: v }))} />}
        />
        <SettingsRow
          label={t('Bring in Steam screenshots when opening a game')}
          hint={t("When a game with a Steam store link opens, the screenshots Steam took of it (F12) that aren't in its gallery yet are copied in. Each game's gallery also has a button to do it by hand.")}
          control={<YesNo value={!!settings.steamScreenshotsAuto} onChange={(v) => setSettings((s) => ({ ...s, steamScreenshotsAuto: v }))} />}
        />
      </SettingsGroup>

      <SettingsGroup title={t('Movies and series')}>
        {service('TMDb', t('Details, cast, seasons, posters and air dates for movies and series.'), filled(settings.tmdbApiKey), 'tmdb',
          <SecretInput placeholder={t('Paste your TMDb v3 API key…')} {...field('tmdbApiKey')} />,
          <>{t('Free v3 key at')}{' '}<code>themoviedb.org/settings/api</code>.</>)}
        {service('OMDb', t('IMDb, Rotten Tomatoes and Metacritic scores, refreshed once a month while Omnio is open.'), filled(settings.omdbApiKey), null,
          <SecretInput placeholder={t('Paste your OMDb API key…')} {...field('omdbApiKey')} />,
          <>{t('Free key at')}{' '}<code>omdbapi.com/apikey.aspx</code>{' '}{t('(the email brings an activation link).')}</>)}
      </SettingsGroup>

      <SettingsGroup title={t('Anime and comics')}>
        {service('AniDB', t('Deep anime details: staff per episode, weighted tags and links to other sites. Works alongside AniList, MyAnimeList and Kitsu.'), filled(settings.anidbClient), 'anidb',
          <input type="text" placeholder={t('e.g. omnio')} aria-label={t('AniDB client name')} {...inputProps(field('anidbClient'))} />,
          <>{t('AniDB asks for a client name instead of a key; register one at')}{' '}<code>anidb.net/software/add</code>.</>)}
        {service('ComicVine', t('Western comics: Marvel, DC, Image and indies.'), filled(settings.comicvineApiKey), 'comicvine',
          <SecretInput placeholder={t('Paste your ComicVine key…')} {...field('comicvineApiKey')} />,
          <>{t('Free key at')}{' '}<code>comicvine.gamespot.com/api/</code>.</>)}
        {service('Metron', t('Free comic database: series details, the week\'s releases for the series you follow, and story arcs in reading order.'), filled(settings.metronUser, settings.metronPassword), null,
          <div className="settings-row-pair">
            <input type="text" placeholder={t('Metron username')} aria-label={t('Metron username')} autoComplete="off" {...inputProps(field('metronUser'))} />
            <SecretInput placeholder={t('Metron password')} {...field('metronPassword')} />
          </div>,
          <>{t('Metron uses your account instead of a key; sign up for free at')}{' '}<code>metron.cloud</code>.</>)}
      </SettingsGroup>

      <SettingsGroup title={t('Music')}>
        {service('Last.fm', t('Feeds the "Sync from Last.fm" importer — maps your top-scrobbled albums onto the Music library and pre-fills playcounts.'), filled(settings.lastFmApiKey), null,
          <div className="settings-row-pair">
            <SecretInput placeholder={t('API key…')} {...field('lastFmApiKey')} />
            <input type="text" placeholder={t('Your Last.fm username')} aria-label={t('Your Last.fm username')} {...inputProps(field('lastFmUsername'))} />
          </div>,
          <>{t('Free key at')}{' '}<code>last.fm/api/account/create</code>.</>)}
        {service('Google Books', t('More book editions, especially in Spanish. Works without a key while Google\'s shared quota lasts.'), filled(settings.googleBooksApiKey), null,
          <SecretInput placeholder={t('Paste your Google Books API key (optional)…')} {...field('googleBooksApiKey')} />,
          <>{t('Free key in the Google Cloud console: enable the Books API and create an API key at')}{' '}<code>console.cloud.google.com/apis/credentials</code>.</>)}
        {service('Hardcover', t('Book details with series, translator and genres, and your Hardcover library to import.'), filled(settings.hardcoverToken), null,
          <SecretInput placeholder={t('Paste your Hardcover token…')} {...field('hardcoverToken')} />,
          <>{t('Create a read-only token at')}{' '}<code>hardcover.app/account/api</code>{' '}{t('(read catalog, read library and read me are enough).')}</>)}
        {service('BoardGameGeek', t('Board game details, and your BoardGameGeek collection and plays to import.'), filled(settings.bggToken), null,
          <SecretInput placeholder={t('Paste your BoardGameGeek token…')} {...field('bggToken')} />,
          <>{t('Register an application at')}{' '}<code>boardgamegeek.com/applications</code>{' '}{t('(free for non-commercial use), then create a token for it.')}</>)}
        {service('AcoustID', t('Recognizes the albums in your music folder by how their songs sound, for folders with unclear names.'), filled(settings.acoustidKey), null,
          <SecretInput placeholder={t('Paste your AcoustID application key…')} {...field('acoustidKey')} />,
          <>{t('Register a free application at')}{' '}<code>acoustid.org/new-application</code>{' '}{t('and paste its API key.')}</>)}
        {service('Discogs', t('What your records are worth: the lowest price each one is for sale at, and Discogs\' estimate for your whole collection.'), filled(settings.discogsUser, settings.discogsToken), null,
          <div className="settings-row-pair">
            <input type="text" placeholder={t('Discogs username')} aria-label={t('Discogs username')} autoComplete="off" {...inputProps(field('discogsUser'))} />
            <SecretInput placeholder={t('Personal Access Token')} {...field('discogsToken')} />
          </div>,
          <>{t('Generate a token at')}{' '}<code>discogs.com/settings/developers</code>.</>)}
        {service('Ticketmaster', t('Upcoming concerts of the artists in your Music library, in your country or anywhere.'), filled(settings.ticketmasterApiKey), null,
          <SecretInput placeholder={t('Paste your Ticketmaster Consumer Key…')} {...field('ticketmasterApiKey')} />,
          <>{t('Free key at')}{' '}<code>developer.ticketmaster.com</code>{' '}{t('(the Consumer Key of the app it creates).')}</>)}
        {service('setlist.fm', t('An artist\'s concert log can find a show by its date and bring the songs played.'), filled(settings.setlistFmApiKey), null,
          <SecretInput placeholder={t('Paste your setlist.fm API key…')} {...field('setlistFmApiKey')} />,
          <>{t('Free key at')}{' '}<code>api.setlist.fm</code>{' '}{t('(log in and apply for a key; non-commercial use).')}</>)}
      </SettingsGroup>

      {isTauriHost() && (
        <SettingsGroup title={t('Discord')}>
          <SettingsRow
            label={t('Show on your Discord profile')}
            hint={t('While Omnio is open, your Discord profile can show the game you\'re playing (when it\'s linked to its .exe), or also the title you have open and the library you\'re in. Titles marked 18+ are never shown. It talks only to the Discord app on this computer.')}
            control={<Choice
              value={settings.discordPresence ?? 'off'}
              options={[{ value: 'off', label: t('Off') }, { value: 'playing', label: t('Games I play') }, { value: 'all', label: t('Everything') }]}
              onChange={(v) => setSettings((s) => ({ ...s, discordPresence: v }))}
            />}
          >
            <div className="settings-row-pair">
              <input
                type="text"
                inputMode="numeric"
                placeholder={OMNIO_DISCORD_APP_ID ? t('Discord application ID (optional)') : t('Discord application ID')}
                aria-label={t('Discord application ID')}
                {...inputProps(field('discordAppId'))}
              />
              <button type="button" className="secondary-btn compact" onClick={() => {
                const id = settings.discordAppId?.trim() || OMNIO_DISCORD_APP_ID
                const activity = presenceActivity({ mode: 'all', library: null, openedAt: Date.now() })
                window.ipcRenderer.invoke('discord:set-activity', id, activity)
                  .then(() => setToast(t('Discord shows Omnio on your profile now.')))
                  .catch((e: unknown) => setToast(t('Discord couldn\'t be reached: {error}', { error: String(e) })))
              }}>{t('Test')}</button>
            </div>
            <p className="settings-row-note">{OMNIO_DISCORD_APP_ID
              ? t('Leave it empty to show up as Omnio.')
              : <>{t('Create an application at')}{' '}<code>discord.com/developers/applications</code>{' '}{t('named Omnio and paste its Application ID here. Add an image named "omnio" under Rich Presence › Art Assets to show the logo.')}</>}</p>
          </SettingsRow>
        </SettingsGroup>
      )}

      <SettingsGroup title={t('Network')}>
        <SettingsRow
          label={t('HTTP proxy (optional)')}
          hint={t('Routes every outbound request from Omnio (metadata fetchers, cover downloads, in-app updater) through the given HTTP(S) proxy. Useful for Docker / NAS deployments behind a corporate firewall or a Pi-hole. Leave empty for a direct connection. Takes effect on blur; also re-applied on every startup.')}
        >
          <input
            type="text"
            placeholder="http://user:pass@host:port"
            aria-label={t('HTTP proxy (optional)')}
            value={settings.httpProxy ?? ''}
            onChange={(e) => setSettings((s) => ({ ...s, httpProxy: e.target.value }))}
            onBlur={() => window.ipcRenderer.invoke('proxy:apply', settings.httpProxy ?? '').then((r) => {
              setToast(r?.ok ? (settings.httpProxy ? t('Proxy applied') : t('Proxy cleared')) : t('Proxy failed: {error}', { error: r?.error ?? 'unknown' }))
            })}
          />
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t('Updates')}>
        <SettingsRow
          label={t('Omnio {version}', { version: `v${APP_VERSION}` })}
          hint={
            updateCheckState === 'error'
              ? <span className="desktop-shortcut-warn">{t('Couldn\'t reach GitHub: {updateCheckError}', { updateCheckError: updateCheckError })}</span>
              : updateInfo
                ? t('Omnio {latest} released. You\'re on {current}. Downloads work for portable, NSIS, DMG, AppImage — pick your build on the release page.', { latest: updateInfo.latest, current: updateInfo.current })
                : updateCheckState === 'up-to-date'
                  ? t('You\'re on the latest — v{APP_VERSION}.', { APP_VERSION: APP_VERSION })
                  : undefined
          }
          control={<>
            <button type="button" className="secondary-btn" onClick={() => runUpdateCheck(false)} disabled={updateCheckState === 'checking'}>
              {updateCheckState === 'checking' ? t('Checking…') : t('Check for updates')}
            </button>
            {updateInfo?.matchedAssetUrl && (
              <button type="button" className="secondary-btn" onClick={startAssistedDownload}>
                {t('Update to {latest}', { latest: updateInfo.latest })}
              </button>
            )}
            {updateInfo && (
              <button type="button" className="ghost-btn" onClick={() => { if (updateInfo.htmlUrl) invoke('updates:open-url', updateInfo.htmlUrl) }}>
                {t('Open release page')}
              </button>
            )}
          </>}
        />
      </SettingsGroup>
    </>
  )
}

function inputProps({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return { value, onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value), spellCheck: false }
}
