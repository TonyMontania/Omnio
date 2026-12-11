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

// A closed paperback with lines of text: light and web novels.
function LightNovelIcon() {
  return (
    <Icon>
      <path d="M6 3h11a1 1 0 011 1v16a1 1 0 01-1 1H6a2 2 0 01-2-2V5a2 2 0 012-2z" />
      <path d="M4 19a2 2 0 012-2h12" />
      <path d="M8 7h6M8 10h6M8 13h3" />
    </Icon>
  )
}

function TradingCardIcon() {
  return (
    <Icon>
      <rect x="7" y="3" width="13" height="17" rx="2" transform="rotate(8 13.5 11.5)" />
      <rect x="4" y="4" width="13" height="17" rx="2" />
      <path d="M7 8h7M7 17h5" />
    </Icon>
  )
}

function BoardGameIcon() {
  return (
    <Icon>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="16" cy="8" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="8" cy="16" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="16" cy="16" r="1.2" fill="currentColor" stroke="none" />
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
    case 'light_novels': return <LightNovelIcon />
    case 'peliculas': return <MoviesIcon />
    case 'musica': return <MusicNoteIcon />
    case 'series': return <SeriesIcon />
    case 'libros': return <BooksIcon />
    case 'visual_novels': return <VisualNovelIcon />
    case 'board_games': return <BoardGameIcon />
    case 'figures': return <FigureIcon />
    case 'tcg_cards': return <TradingCardIcon />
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

export function CalendarIcon({ size = 16 }: { size?: number } = {}) {
  return (
    <Icon size={size}>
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

export function GachaIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <circle cx="12" cy="12" r="2.4" />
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

export function GripIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="9" cy="6" r="1" fill="currentColor" />
      <circle cx="15" cy="6" r="1" fill="currentColor" />
      <circle cx="9" cy="12" r="1" fill="currentColor" />
      <circle cx="15" cy="12" r="1" fill="currentColor" />
      <circle cx="9" cy="18" r="1" fill="currentColor" />
      <circle cx="15" cy="18" r="1" fill="currentColor" />
    </Icon>
  )
}

export function LockIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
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

export function MusicNoteIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M9 18V6l10-2v12" />
      <circle cx="7" cy="18" r="2.2" />
      <circle cx="17" cy="16" r="2.2" />
    </Icon>
  )
}

export function GridIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
    </Icon>
  )
}

export function ListIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="3.5" y="5" width="4" height="4" rx="1" />
      <rect x="3.5" y="15" width="4" height="4" rx="1" />
      <path d="M11 7h9.5M11 17h9.5" />
    </Icon>
  )
}

export function CompactIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M4 5.5h16M4 10h16M4 14.5h16M4 19h16" />
    </Icon>
  )
}

export function KanbanIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="3.5" y="4" width="5" height="16" rx="1.2" />
      <rect x="9.5" y="4" width="5" height="10" rx="1.2" />
      <rect x="15.5" y="4" width="5" height="13" rx="1.2" />
    </Icon>
  )
}

export function TimelineIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M3 12h18" />
      <circle cx="6.5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="17.5" cy="12" r="1.8" />
      <path d="M6.5 6v4M17.5 6v4M12 14v4" />
    </Icon>
  )
}

export function PencilIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M15.5 4.5l4 4L8 20H4v-4L15.5 4.5z" />
      <path d="M13 7l4 4" />
    </Icon>
  )
}

export function StackIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8 12 3.5z" />
      <path d="M3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" />
    </Icon>
  )
}

export function PaletteIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function GearIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
    </Icon>
  )
}

export function KeyboardIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <path d="M6 10h.01M9.3 10h.01M12.6 10h.01M15.9 10h.01M18.2 10h.01M8 14h8" />
    </Icon>
  )
}

export function ArchiveIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="3" y="4" width="18" height="4.5" rx="1" />
      <path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5M10 12.5h4" />
    </Icon>
  )
}

export function LinkIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2" />
    </Icon>
  )
}

export function WrenchIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3l9.4-9.4a4 4 0 0 1-2-2z" />
      <path d="M14.7 6.3a4 4 0 0 1 5-2.6l-2.6 2.6.5 2 2 .5 2.6-2.6a4 4 0 0 1-2.6 5" />
    </Icon>
  )
}

export function MoreIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="6" cy="12" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="18" cy="12" r="1.2" fill="currentColor" />
    </Icon>
  )
}

export function TrashIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
    </Icon>
  )
}

export function SyncIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M19.5 9A8 8 0 0 0 5.2 7.2L4 8.5M4.5 15a8 8 0 0 0 14.3 1.8L20 15.5" />
      <path d="M4 4v4.5h4.5M20 20v-4.5h-4.5" />
    </Icon>
  )
}

export function ArrowLeftIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Icon>
  )
}

export function MoreVertIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="12" cy="6" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="12" cy="18" r="1.2" fill="currentColor" />
    </Icon>
  )
}

export function CopyIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </Icon>
  )
}

export function TrophyIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1M12 13v4M9 20h6M10 17h4" />
    </Icon>
  )
}

export function CheckIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
  )
}

export function StarIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9z" />
    </Icon>
  )
}

export function XIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  )
}

/** A figure: an animated model with no picture of its own. */
export function FigureIcon({ size = 16 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="12" cy="5.5" r="2.5" />
      <path d="M7 21l2-7-3-3.5 3.5-2h5L18 10.5 15 14l2 7M9 14h6" />
    </Icon>
  )
}

export function DiscIcon({ size = 16 }: { size?: number } = {}) {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5" />
    </Icon>
  )
}
