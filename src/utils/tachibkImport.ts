// Mihon and Tachiyomi backups (.tachibk, older .proto.gz): the library as
// a gzipped protobuf. Each series in the library comes over with its
// categories (as tags, and to pick Manhwa or Manhua when a category says
// so), its authors, genres, cover and synopsis, how far you've read, and
// the score and dates a linked tracker kept. Only what's in the library
// (marked favourite) is brought; browsed-only series are left out.

import type { AnyItem, CategoryId } from '../types'
import type { PublicationStatus } from '../types/entities'
import { statusFields, type AppImport } from './appImports'

// -- Protobuf ----------------------------------------------------------------

type Field = { n: number; wire: number; int?: number; bytes?: Uint8Array; f32?: number }

/** The fields of one message, in order (repeated ones appear once each). */
export function protoFields(buf: Uint8Array): Field[] {
  const out: Field[] = []
  let i = 0
  const varint = (): number => {
    let v = 0
    let mul = 1
    for (;;) {
      if (i >= buf.length) throw new Error('Truncated')
      const b = buf[i++]
      v += (b & 0x7f) * mul
      if (b < 0x80) return v
      mul *= 128
    }
  }
  while (i < buf.length) {
    const key = varint()
    const n = Math.floor(key / 8)
    const wire = key & 7
    if (wire === 0) out.push({ n, wire, int: varint() })
    else if (wire === 2) {
      const len = varint()
      out.push({ n, wire, bytes: buf.subarray(i, i + len) })
      i += len
    } else if (wire === 5) {
      out.push({ n, wire, f32: new DataView(buf.buffer, buf.byteOffset + i, 4).getFloat32(0, true) })
      i += 4
    } else if (wire === 1) i += 8
    else throw new Error('Not a backup file')
  }
  return out
}

const text = (b?: Uint8Array) => (b ? new TextDecoder().decode(b) : '')

class Msg {
  constructor(readonly fields: Field[]) {}
  static of(b?: Uint8Array) { return new Msg(b ? protoFields(b) : []) }
  all(n: number) { return this.fields.filter((f) => f.n === n) }
  str(n: number) { const f = this.all(n).pop(); return f?.bytes ? text(f.bytes).trim() : '' }
  strs(n: number) { return this.all(n).map((f) => (f.bytes ? text(f.bytes).trim() : '')).filter(Boolean) }
  int(n: number) { return this.all(n).pop()?.int }
  /** Repeated integers, plain or packed. */
  ints(n: number) {
    return this.all(n).flatMap((f) => (f.wire === 0 ? [f.int!] : f.bytes ? protoFields(prefixPacked(f.bytes)).map((x) => x.int!) : []))
  }
  float(n: number) { return this.all(n).pop()?.f32 }
  msgs(n: number) { return this.all(n).map((f) => Msg.of(f.bytes)) }
}

/** Packed varints read as a run of field-1 values. */
function prefixPacked(b: Uint8Array): Uint8Array {
  const out: number[] = []
  let start = 0
  for (let i = 0; i < b.length; i++) {
    if (b[i] < 0x80) { out.push(0x08, ...b.subarray(start, i + 1)); start = i + 1 }
  }
  return new Uint8Array(out)
}

// -- Mihon's backup ------------------------------------------------------------

/** Mihon's publication statuses. */
const PUB: Record<number, PublicationStatus> = { 1: 'publishing', 2: 'finished', 4: 'finished', 5: 'cancelled', 6: 'hiatus' }

/** Library a series goes to, by the names of its categories. */
export function libraryOf(categories: string[]): CategoryId {
  const all = categories.join(' ').toLowerCase()
  if (/manhwa|webtoon/.test(all)) return 'manhwa'
  if (/manhua/.test(all)) return 'manhua'
  if (/novel|novela/.test(all)) return 'light_novels'
  if (/comic|cómic/.test(all)) return 'comics_west'
  return 'manga'
}

const day = (ms?: number) => (ms && ms > 0 ? new Date(ms).toISOString().slice(0, 10) : undefined)
const names = (s: string) => s.split(/[,;]/).map((x) => x.trim()).filter(Boolean)

export function readTachibk(bytes: Uint8Array): AppImport {
  const backup = Msg.of(bytes)
  const categoryByOrder = new Map(backup.msgs(2).map((c) => [c.int(2) ?? 0, c.str(1)]))
  const items: AnyItem[] = []
  for (const m of backup.msgs(1)) {
    // Absent means true: only series browsed but not added say false.
    if (m.int(100) === 0) continue
    const title = m.str(3)
    if (!title) continue
    const categories = m.ints(17).map((o) => categoryByOrder.get(o)).filter((c): c is string => !!c)
    const category = libraryOf(categories)
    const chapters = m.msgs(16)
    const read = chapters.filter((c) => c.int(4) === 1)
    const numbers = (list: Msg[]) => list.map((c) => c.float(9) ?? -1).filter((n) => n > 0)
    const readTo = Math.max(0, ...numbers(read))
    const progress = readTo > 0 ? Math.floor(readTo) : read.length
    const last = Math.max(0, ...numbers(chapters))
    const pub = PUB[m.int(8) ?? 0]
    const tracks = m.msgs(18)
    const score = Math.max(0, ...tracks.map((t) => t.float(8) ?? 0))
    const started = Math.min(...tracks.map((t) => t.int(10) ?? 0).filter((n) => n > 0))
    const finished = Math.max(0, ...tracks.map((t) => t.int(11) ?? 0))
    const tone = progress === 0 ? 'planned' : pub === 'finished' && last > 0 && readTo >= last ? 'done' : 'progress'
    const fields: Partial<AnyItem> = {
      cover: m.str(9) || undefined,
      mangaDescription: m.str(6) || undefined,
      authors: names(m.str(5)),
      mangaArtists: names(m.str(4)),
      genres: m.strs(7).flatMap(names),
      tags: categories,
      pubStatus: pub,
      chaptersRead: progress > 0 ? String(progress) : undefined,
      totalChapters: pub === 'finished' && last > 0 ? String(Math.floor(last)) : undefined,
      // Trackers keep 10 or 100 points: Omnio's 5 stars, in halves.
      rating: score > 0 ? Math.max(0.5, Math.min(5, Math.round(score > 10 ? score / 10 : score) / 2)) : undefined,
      startDate: Number.isFinite(started) ? day(started) : undefined,
      finishedAt: tone === 'done' ? day(finished) : undefined,
      ...statusFields(category, tone),
    }
    const clean = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)))
    items.push({ id: crypto.randomUUID(), categoryId: category, title, createdAt: m.int(13) || Date.now(), ...clean } as AnyItem)
  }
  return { items, unnamed: 0, skipped: 0 }
}

/** Whether these bytes look like a backup: gzip, or a bare protobuf starting with a series. */
export const isTachibk = (name: string, bytes: Uint8Array) =>
  /\.(tachibk|proto\.gz)$/i.test(name) || (bytes[0] === 0x1f && bytes[1] === 0x8b && /backup/i.test(name))

/** The backup's protobuf, unzipped when it's gzipped. */
export async function unzipBackup(bytes: Uint8Array): Promise<Uint8Array> {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
