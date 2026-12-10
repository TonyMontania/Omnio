import { describe, expect, it } from 'vitest'
import { isTachibk, readTachibk, unzipBackup } from './tachibkImport'

// A tiny protobuf writer, enough to build a Mihon backup.
const varint = (n: number) => { const out: number[] = []; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 0x80; out.push(b) } while (n); return out }
const key = (n: number, wire: number) => varint(n * 8 + wire)
const int = (n: number, v: number) => [...key(n, 0), ...v === 0 ? [0] : varint(v)]
const bytes = (n: number, b: number[]) => [...key(n, 2), ...varint(b.length), ...b]
const str = (n: number, s: string) => bytes(n, [...new TextEncoder().encode(s)])
const float = (n: number, v: number) => { const b = new Uint8Array(4); new DataView(b.buffer).setFloat32(0, v, true); return [...key(n, 5), ...b] }

const chapter = (num: number, read: boolean) => [...str(1, `/ch/${num}`), ...str(2, `Chapter ${num}`), ...int(4, read ? 1 : 0), ...float(9, num)]

const backup = new Uint8Array([
  // Categories: "Reading" (order 0) and "Manhwa" (order 1).
  ...bytes(2, [...str(1, 'Reading'), ...int(2, 0)]),
  ...bytes(2, [...str(1, 'Manhwa'), ...int(2, 1)]),
  // A finished manga read to the end, tracked with a 9/10.
  ...bytes(1, [
    ...int(1, 2049), ...str(2, '/m/1'), ...str(3, 'Dorohedoro'), ...str(4, 'Q Hayashida'), ...str(5, 'Q Hayashida'),
    ...str(6, 'Caiman searches for the sorcerer.'), ...str(7, 'Action'), ...str(7, 'Horror'), ...int(8, 2), ...str(9, 'https://img/doro.jpg'),
    ...bytes(16, chapter(1, true)), ...bytes(16, chapter(2, true)), ...int(17, 0),
    ...bytes(18, [...int(1, 1), ...float(8, 9), ...int(10, 1700000000000), ...int(11, 1710000000000)]),
  ]),
  // A manhwa in progress, its category packed.
  ...bytes(1, [...str(3, 'Solo Leveling'), ...int(8, 1), ...bytes(16, chapter(10, true)), ...bytes(16, chapter(11, false)), ...bytes(17, [0, 1])]),
  // Browsed but never added: left out.
  ...bytes(1, [...str(3, 'Not in the library'), ...int(100, 0)]),
])

describe('Mihon / Tachiyomi backups', () => {
  it('brings the library with categories, progress and the tracker\'s score', () => {
    const { items } = readTachibk(backup)
    expect(items.map((i) => [i.categoryId, i.title])).toEqual([['manga', 'Dorohedoro'], ['manhwa', 'Solo Leveling']])
    const [doro, solo] = items as unknown as Record<string, unknown>[]
    expect(doro).toMatchObject({
      authors: ['Q Hayashida'], genres: ['Action', 'Horror'], tags: ['Reading'], pubStatus: 'finished',
      chaptersRead: '2', totalChapters: '2', mangaStatus: 'completed', rating: 4.5, startDate: '2023-11-14', finishedAt: '2024-03-09',
      cover: 'https://img/doro.jpg', mangaDescription: 'Caiman searches for the sorcerer.',
    })
    expect(solo).toMatchObject({ tags: ['Reading', 'Manhwa'], chaptersRead: '10', mangaStatus: 'reading', pubStatus: 'publishing' })
    expect(solo.totalChapters).toBeUndefined()
  })

  it('unzips the file and knows it by its name', async () => {
    const zipped = new Uint8Array(await new Response(new Blob([backup]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
    expect(isTachibk('mihon_2026-12-10.tachibk', zipped)).toBe(true)
    expect(isTachibk('list.csv', new Uint8Array([1, 2]))).toBe(false)
    expect(readTachibk(await unzipBackup(zipped)).items).toHaveLength(2)
  })
})
