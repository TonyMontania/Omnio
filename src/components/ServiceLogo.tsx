// Inline brand marks for every third-party service Omnio integrates
// with. Rendered as tight 18x18 square badges so they sit next to a
// button label without changing its height.
//
// Real official logos: `src/assets/service-logos/*.svg` — pulled from
// simpleicons.org at build time (single-colour glyphs, MIT-licensed),
// rendered white on a brand-coloured square so the whole row reads
// as its own visual language. See the `WITH_ASSET` map below.
//
// Niche services simpleicons doesn't ship (StoryGraph, Backloggd,
// Serializd, RateYourMusic, Kindle) fall through to hand-drawn inline SVGs
// in the `CUSTOM` switch so no button ends up unbadged.

import type { CSSProperties } from 'react'

// Real logos bundled from simpleicons.org. Vite treats an .svg
// import as a URL — we drop that into an <img> and force the glyph
// white so it can sit on the brand-tinted background.
import mal from '../assets/service-logos/myanimelist.svg'
import anilist from '../assets/service-logos/anilist.svg'
import kitsu from '../assets/service-logos/kitsu.svg'
import steam from '../assets/service-logos/steam.svg'
import gog from '../assets/service-logos/gogdotcom.svg'
import epic from '../assets/service-logos/epicgames.svg'
import letterboxd from '../assets/service-logos/letterboxd.svg'
import imdb from '../assets/service-logos/imdb.svg'
import tmdb from '../assets/service-logos/themoviedatabase.svg'
import trakt from '../assets/service-logos/trakt.svg'
import spotify from '../assets/service-logos/spotify.svg'
import lastfm from '../assets/service-logos/lastdotfm.svg'
import discogs from '../assets/service-logos/discogs.svg'
import musicbrainz from '../assets/service-logos/musicbrainz.svg'
import itch from '../assets/service-logos/itchdotio.svg'
import notion from '../assets/service-logos/notion.svg'
import amazon from '../assets/service-logos/amazon.svg'
import humble from '../assets/service-logos/humblebundle.svg'
import playstation from '../assets/service-logos/playstation.svg'
import xbox from '../assets/service-logos/xbox.svg'
import nintendo from '../assets/service-logos/nintendoswitch.svg'
import ubi from '../assets/service-logos/ubisoft.svg'
import ea from '../assets/service-logos/ea.svg'
import battlenet from '../assets/service-logos/battledotnet.svg'
import rockstar from '../assets/service-logos/rockstargames.svg'
import goodreadsSvg from '../assets/service-logos/goodreads.svg'
import { t } from '../i18n'

export type ServiceName =
  | 'mal' | 'anilist' | 'kitsu'
  | 'steam' | 'gog' | 'epic' | 'humble' | 'ubi' | 'ea'
  | 'battlenet' | 'rockstar' | 'nintendo' | 'playstation' | 'xbox'
  | 'letterboxd' | 'imdb' | 'tmdb' | 'trakt' | 'serializd'
  | 'goodreads' | 'storygraph' | 'kindle'
  | 'spotify' | 'lastfm' | 'discogs' | 'rym' | 'musicbrainz'
  | 'backloggd' | 'igdb' | 'sgdb' | 'pcgw'
  | 'anidb' | 'vndb' | 'mangadex' | 'comicvine'
  | 'notion' | 'csv'
  | 'itch'
  | 'yamtrack' | 'tonkatsu'
  | 'plex' | 'jellyfin' | 'kodi'
  | 'mihon' | 'komga' | 'kavita' | 'metron'
  | 'listenbrainz' | 'bandsintown' | 'itunes' | 'acoustid' | 'apple'
  | 'hardcover' | 'googlebooks' | 'calibre' | 'koreader' | 'kobo'
  | 'bgg' | 'bgstats'

// Real-logo entries: URL to the bundled SVG + the brand's primary
// colour (used as the badge background). The SVG is rendered white
// via a filter so any glyph — dark or coloured on the original —
// renders as a crisp mark on the brand-tinted square.
const WITH_ASSET: Partial<Record<ServiceName, { src: string; bg: string; noInvert?: boolean }>> = {
  mal:         { src: mal,        bg: '#2e51a2' },
  anilist:     { src: anilist,    bg: '#02a9ff' },
  kitsu:       { src: kitsu,      bg: '#f75239' },
  steam:       { src: steam,      bg: '#1b2838' },
  gog:         { src: gog,        bg: '#86328a' },
  epic:        { src: epic,       bg: '#0a0a0a' },
  letterboxd:  { src: letterboxd, bg: '#14181c' },
  imdb:        { src: imdb,       bg: '#f5c518' },
  tmdb:        { src: tmdb,       bg: '#01b4e4' },
  trakt:       { src: trakt,      bg: '#ed1c24' },
  spotify:     { src: spotify,    bg: '#1db954' },
  lastfm:      { src: lastfm,     bg: '#d51007' },
  discogs:     { src: discogs,    bg: '#0a0a0a' },
  musicbrainz: { src: musicbrainz, bg: '#ba478f' },
  itch:        { src: itch,       bg: '#fa5c5c' },
  notion:      { src: notion,     bg: '#ffffff' },
  kindle:      { src: amazon,     bg: '#232f3e' },
  humble:      { src: humble,     bg: '#cd212a' },
  playstation: { src: playstation, bg: '#003791' },
  xbox:        { src: xbox,       bg: '#107c10' },
  nintendo:    { src: nintendo,   bg: '#e60012' },
  ubi:         { src: ubi,        bg: '#000000' },
  ea:          { src: ea,         bg: '#ff4747' },
  battlenet:   { src: battlenet,  bg: '#00aeff' },
  rockstar:    { src: rockstar,   bg: '#fca90d' },
  goodreads:   { src: goodreadsSvg, bg: '#553b08' },
}

interface Props {
  service: ServiceName
  size?: number
  style?: CSSProperties
}

export default function ServiceLogo({ service, size = 18, style }: Props) {
  const asset = WITH_ASSET[service]
  if (asset) {
    // Most simpleicons SVGs are single-colour black glyphs — invert
    // them to white so they read on the brand-tinted background.
    // `noInvert` keeps a logo's own colours. Notion also stays
    // un-inverted because its mark is dark-on-white by design.
    const invert = !asset.noInvert && service !== 'notion'
    return (
      <span
        style={{
          width: size,
          height: size,
          borderRadius: 4,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: asset.bg,
          flexShrink: 0,
          ...style,
        }}
        aria-hidden
      >
        <img
          src={asset.src}
          width={size * 0.68}
          height={size * 0.68}
          alt=""
          style={{ filter: invert ? 'brightness(0) invert(1)' : undefined, display: 'block' }}
        />
      </span>
    )
  }

  // Fallback marks for services simpleicons doesn't ship.
  const sz = { width: size, height: size, ...style } satisfies CSSProperties
  switch (service) {
    case 'serializd':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#7c4dff" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="15" fill="#fff">{t('S')}</text></svg>
    case 'goodreads':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#553b08" /><text x="16" y="22" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="900" fontSize="16" fill="#fff">g</text></svg>
    case 'storygraph':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#f4b06a" /><path d="M6 22 L11 15 L15 19 L20 10 L26 22" fill="none" stroke="#3d2b1f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    case 'rym':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#132831" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="11" fill="#f2c400">{t('RYM')}</text></svg>
    case 'backloggd':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#1e2a3a" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#f6c04f">b</text></svg>
    case 'igdb':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#9147ff" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#fff">{t('IGDB')}</text></svg>
    case 'sgdb':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#0e1725" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#f8b118">{t('SGDB')}</text></svg>
    case 'pcgw':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#000" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#fff">{t('PCGW')}</text></svg>
    case 'anidb':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#2f5cba" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="11" fill="#fff">{t('DB')}</text></svg>
    case 'vndb':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#348017" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#fff">{t('VNDB')}</text></svg>
    case 'mangadex':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#ff6740" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#fff">{t('M')}</text></svg>
    case 'comicvine':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#0072b0" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#fff">{t('C')}</text></svg>
    case 'yamtrack':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#4f46e5" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#fff">Y</text></svg>
    case 'tonkatsu':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#c2410c" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#fff">T</text></svg>
    case 'plex':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#1f1f1f" /><path d="M12 7 L21 16 L12 25" fill="none" stroke="#e5a00d" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    case 'jellyfin':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#101a2c" /><path d="M16 7 L26 24 L6 24 Z" fill="none" stroke="#aa5cc3" strokeWidth="2.6" strokeLinejoin="round" /><path d="M16 14 L20.5 21.5 L11.5 21.5 Z" fill="#00a4dc" /></svg>
    case 'kodi':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#17b2e7" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#fff">K</text></svg>
    case 'mihon':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#2e3a59" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#b9c8ff">M</text></svg>
    case 'komga':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#005ed3" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#fff">K</text></svg>
    case 'kavita':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#4ac694" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#0b2a1e">K</text></svg>
    case 'metron':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#b91c1c" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#fff">M</text></svg>
    case 'hardcover':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#4338ca" /><path d="M10 8v16M22 8v16M10 16h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
    case 'googlebooks':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#fff" /><path d="M8 9h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H8z" fill="#4285f4" /><path d="M24 9h-5a1 1 0 0 0-1 1v14a2 2 0 0 1 2-2h4z" fill="#34a853" /></svg>
    case 'calibre':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#3a3a3a" /><rect x="8" y="8" width="4" height="16" fill="#d9a441" /><rect x="14" y="10" width="4" height="14" fill="#5c9bd6" /><rect x="20" y="7" width="4" height="17" fill="#c75450" /></svg>
    case 'koreader':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#222" /><text x="16" y="21" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="12" fill="#fff">KO</text></svg>
    case 'kobo':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#bf0000" /><text x="16" y="21" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#fff">kobo</text></svg>
    case 'bgg':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#3f3a60" /><path d="M7 25l3-17 15-3-3 9 3 1-6 10z" fill="#ff5100" /></svg>
    case 'bgstats':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#2a6ab3" /><rect x="8" y="17" width="4" height="7" fill="#fff" /><rect x="14" y="12" width="4" height="12" fill="#fff" /><rect x="20" y="8" width="4" height="16" fill="#fff" /></svg>
    case 'listenbrainz':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#353070" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="12" fill="#eb743b">LB</text></svg>
    case 'bandsintown':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#00cec8" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" fill="#fff">B</text></svg>
    case 'itunes':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#fa2d55" /><path d="M13 22V10l9-2v12" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" /><circle cx="11" cy="22" r="2.6" fill="#fff" /><circle cx="20" cy="20" r="2.6" fill="#fff" /></svg>
    case 'acoustid':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#1d5c8f" /><path d="M7 16h3l2-6 3 12 3-9 2 3h5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
    case 'apple':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#111" /><path d="M13 22V10l9-2v12" fill="none" stroke="#fa2d55" strokeWidth="2.2" strokeLinejoin="round" /><circle cx="11" cy="22" r="2.6" fill="#fa2d55" /><circle cx="20" cy="20" r="2.6" fill="#fa2d55" /></svg>
    case 'csv':
      return <svg viewBox="0 0 32 32" style={sz}><rect width="32" height="32" rx="5" fill="#1e7d3a" /><text x="16" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#fff">{t('CSV')}</text></svg>
    default:
      return null
  }
}
