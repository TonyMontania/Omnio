import type { AnyItem } from '../types/entities'

interface AutoStatusOpts {
  enabled: boolean
  autoFinishedAt?: boolean
}

export function applyAutoStatus(prev: AnyItem | null, next: AnyItem, opts: AutoStatusOpts): AnyItem {
  if (!opts.enabled) return next

  const gainedRating = (prev?.rating ?? 0) === 0 && (next.rating ?? 0) > 0
  const gainedFinished = !prev?.finishedAt && !!next.finishedAt
  if (!gainedRating && !gainedFinished) return next

  const patched = { ...next }
  let touched = false

  switch (next.categoryId) {
    case 'videojuegos': {
      if (isUnfinishedGame(next.gameStatus)) {
        patched.gameStatus = 'played'
        touched = true
      }
      break
    }
    case 'anime':
    case 'donghua': {
      if (isUnfinishedAnime(next.watchStatus)) {
        patched.watchStatus = 'completed'
        touched = true
      }
      break
    }
    case 'series': {
      if (isUnfinishedSeries(next.seriesStatus)) {
        patched.seriesStatus = 'completed'
        touched = true
      }
      break
    }
    case 'manga':
    case 'manhwa':
    case 'manhua':
    case 'comics_west':
    case 'light_novels': {
      if (isUnfinishedManga(next.mangaStatus)) {
        patched.mangaStatus = 'completed'
        touched = true
      }
      break
    }
    case 'libros': {
      if (isUnfinishedBook(next.bookStatus)) {
        patched.bookStatus = 'completed'
        touched = true
      }
      break
    }
    case 'visual_novels': {
      if (isUnfinishedVn(next.visualNovelStatus)) {
        patched.visualNovelStatus = 'completed'
        touched = true
      }
      break
    }
    case 'peliculas':
    case 'musica': {
      if (!next.consumed) {
        patched.consumed = true
        touched = true
      }
      break
    }
  }

  if (touched && opts.autoFinishedAt !== false && !patched.finishedAt) {
    patched.finishedAt = new Date().toISOString().slice(0, 10)
  }
  return touched ? patched : next
}

function isUnfinishedGame(s: string | undefined): boolean {
  return s === undefined || s === 'backlog' || s === 'playing'
}
function isUnfinishedAnime(s: string | undefined): boolean {
  return s === undefined || s === 'plan_to_watch' || s === 'watching' || s === 'on_hold'
}
function isUnfinishedSeries(s: string | undefined): boolean {
  return s === undefined || s === 'plan_to_watch' || s === 'watching' || s === 'on_hold'
}
function isUnfinishedManga(s: string | undefined): boolean {
  return s === undefined || s === 'plan_to_read' || s === 'reading' || s === 'on_hold'
}
function isUnfinishedBook(s: string | undefined): boolean {
  return s === undefined || s === 'plan_to_read' || s === 'reading'
}
function isUnfinishedVn(s: string | undefined): boolean {
  return s === undefined || s === 'plan_to_play' || s === 'playing' || s === 'on_hold'
}
