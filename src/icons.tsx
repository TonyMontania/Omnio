import type { ReactNode } from 'react'
import type { GameStatus, MangaStatus, AnimeStatus } from './types'

function Icon({ children, size = 16 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

function AnimeIcon() {
  return (
    <Icon>
      <path d="M12 3l1.8 4.4L18 9l-4.2 1.6L12 15l-1.8-4.4L6 9l4.2-1.6L12 3z" />
      <circle cx="18.5" cy="17.5" r="1.6" />
    </Icon>
  )
}

function GamesIcon() {
  return (
    <Icon>
      <rect x="2.5" y="8" width="19" height="9" rx="4.5" />
      <path d="M7 10.5v4M5 12.5h4" />
      <circle cx="16" cy="11.5" r="1" />
      <circle cx="18.5" cy="13.5" r="1" />
    </Icon>
  )
}

function MangaIcon() {
  return (
    <Icon>
      <path d="M4 5.5c2.2-1 5-1 8 0 3-1 5.8-1 8 0v13c-2.2-1-5-1-8 0-3-1-5.8-1-8 0v-13z" />
      <path d="M12 5.5v13" />
    </Icon>
  )
}

function MoviesIcon() {
  return (
    <Icon>
      <path d="M3 9.5l1.4-3.8a1 1 0 011-.7h13.2a1 1 0 011 .7L21 9.5" />
      <rect x="3" y="9.5" width="18" height="10.5" rx="1.5" />
      <path d="M7 9.5l1-4M12 9.5l1-4M17 9.5l1-4" />
    </Icon>
  )
}

function MusicIcon() {
  return (
    <Icon>
      <path d="M9 18V6l10-2v12" />
      <circle cx="7" cy="18" r="2.2" />
      <circle cx="17" cy="16" r="2.2" />
    </Icon>
  )
}

function SeriesIcon() {
  return (
    <Icon>
      <rect x="3" y="5" width="18" height="12" rx="1.5" />
      <path d="M8 20h8M12 17v3" />
    </Icon>
  )
}

function BooksIcon() {
  return (
    <Icon>
      <path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4V4z" />
      <path d="M20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7V4z" />
    </Icon>
  )
}

function WesternComicIcon() {
  return (
    <Icon>
      <path d="M4 5.5h13a2 2 0 012 2V15a2 2 0 01-2 2h-8l-4 3.5V17H4a2 2 0 01-2-2V7.5a2 2 0 012-2z" />
      <path d="M18 3.5l1.2 2.8L22 7.5l-2.8 1.2L18 11.5l-1.2-2.8L14 7.5l2.8-1.2L18 3.5z" />
    </Icon>
  )
}

function VisualNovelIcon() {
  return (
    <Icon>
      <path d="M4 4.5h11a2 2 0 012 2v9a2 2 0 01-2 2H9l-4 3v-3H4a2 2 0 01-2-2v-9a2 2 0 012-2z" />
      <path d="M6.5 8.5h7M6.5 11.5h7M6.5 14.5h4" />
    </Icon>
  )
}

export function DiceIcon() {
  return (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="9" cy="9" r="1" fill="currentColor" />
      <circle cx="15" cy="9" r="1" fill="currentColor" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="9" cy="15" r="1" fill="currentColor" />
      <circle cx="15" cy="15" r="1" fill="currentColor" />
    </Icon>
  )
}

export function FolderIcon() {
  return (
    <Icon>
      <path d="M3 6.5a2 2 0 012-2h3.4l2 2H19a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2V6.5z" />
    </Icon>
  )
}

export function CategoryIcon({ id }: { id: string }) {
  switch (id) {
    case 'anime': return <AnimeIcon />
    case 'donghua': return <AnimeIcon />
    case 'videojuegos': return <GamesIcon />
    case 'manga': case 'manhwa': case 'manhua': return <MangaIcon />
    case 'comics_west': return <WesternComicIcon />
    case 'peliculas': return <MoviesIcon />
    case 'musica': return <MusicIcon />
    case 'series': return <SeriesIcon />
    case 'libros': return <BooksIcon />
    case 'visual_novels': return <VisualNovelIcon />
    default: return null
  }
}

export function GameStatusIcon({ value }: { value: GameStatus }) {
  switch (value) {
    case 'backlog':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Icon>
    case 'playing':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M10 8.5l6 3.5-6 3.5v-7z" /></Icon>
    case 'played':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M8 12.5l2.5 2.5L16 9.5" /></Icon>
    case 'completed':
      return <Icon><path d="M7 4h10v4a5 5 0 01-10 0V4z" /><path d="M7 5H4v1a3 3 0 003 3M17 5h3v1a3 3 0 01-3 3" /><path d="M12 13v4M9 20h6M9.5 17h5" /></Icon>
    case 'dropped':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M9 9l6 6M15 9l-6 6" /></Icon>
    default:
      return null
  }
}

export function MangaStatusIcon({ value }: { value: MangaStatus }) {
  switch (value) {
    case 'plan_to_read':
      return <Icon><rect x="5" y="4" width="14" height="17" rx="1.5" /><path d="M8 8h8M8 12h5" /></Icon>
    case 'reading':
      return <Icon><path d="M4 5.5c2.2-1 5-1 8 0 3-1 5.8-1 8 0v13c-2.2-1-5-1-8 0-3-1-5.8-1-8 0v-13z" /><path d="M12 5.5v13" /></Icon>
    case 'completed':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M8 12.5l2.5 2.5L16 9.5" /></Icon>
    case 'paused':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M10 9v6M14 9v6" /></Icon>
    case 'dropped':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M9 9l6 6M15 9l-6 6" /></Icon>
    default:
      return null
  }
}

export function AnimeStatusIcon({ value }: { value: AnimeStatus }) {
  switch (value) {
    case 'plan_to_watch':
      return <Icon><rect x="5" y="4" width="14" height="17" rx="1.5" /><path d="M8 8h8M8 12h5" /></Icon>
    case 'watching':
      return <Icon><rect x="2.5" y="6" width="19" height="12" rx="2" /><path d="M9 9.5l6 3-6 3v-6z" /></Icon>
    case 'completed':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M8 12.5l2.5 2.5L16 9.5" /></Icon>
    case 'paused':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M10 9v6M14 9v6" /></Icon>
    case 'dropped':
      return <Icon><circle cx="12" cy="12" r="8.5" /><path d="M9 9l6 6M15 9l-6 6" /></Icon>
    default:
      return null
  }
}

export function InsightsIcon() {
  return (
    <Icon>
      <path d="M4 20V10M11 20V4M18 20v-7" />
    </Icon>
  )
}

export function CalendarIcon() {
  return (
    <Icon>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </Icon>
  )
}

export function HomeIcon() {
  return (
    <Icon>
      <path d="M3 12L12 4l9 8" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-6h4v6" />
    </Icon>
  )
}

export function ArcadeIcon() {
  return (
    <Icon>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M8 10v4M6 12h4" />
      <circle cx="15" cy="11" r="1" fill="currentColor" />
      <circle cx="17.5" cy="13.5" r="1" fill="currentColor" />
    </Icon>
  )
}

export function KeyIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9M17 6l3 3M14.5 8.5l2 2" />
    </Icon>
  )
}

export function DownloadIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </Icon>
  )
}

export function PlusIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  )
}

export function SaveIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M7 3v5h8V3" />
      <rect x="7" y="13" width="10" height="6" rx="1" />
    </Icon>
  )
}

export function FileIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </Icon>
  )
}

export function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  )
}

export function SettingsIcon() {
  return (
    <Icon>
      <path d="M4 7h11M4 12h16M4 17h8" />
      <circle cx="17" cy="7" r="1.8" />
      <circle cx="9" cy="12" r="1.8" />
      <circle cx="14" cy="17" r="1.8" />
    </Icon>
  )
}
export function SearchIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </Icon>
  )
}

export function MenuIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Icon>
  )
}
