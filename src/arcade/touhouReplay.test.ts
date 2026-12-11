import { describe, expect, it } from 'vitest'
import { matchColumn, matchRow, readReplay } from './touhouReplay'

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0))
const le = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255]

/** A replay with a plain info block at offset 16. */
function modern(magic: string, lines: string[], body: number[] = []): Uint8Array {
  const text = [...body, ...ascii(lines.join('\r\n') + '\r\n')]
  const head = [...ascii(magic), ...le(0), ...le(0), ...le(16)]
  return new Uint8Array([...head, ...ascii('USER'), ...le(text.length + 12), ...le(0), ...text])
}

describe('Touhou replays', () => {
  it('reads a modern info block', () => {
    const r = readReplay(modern('t17r', ['TH17 replay', 'Version 1.00b', 'Name myon    ', 'Date 22/12/30 05:54', 'Chara MarisaO', 'Rank Lunatic', 'Stage All Clear', 'Score 123456789', 'Slow Rate 0.03']))
    expect(r).toEqual({ game: 'WBaWC', player: 'myon', date: '2022-12-30', character: 'MarisaO', difficulty: 'Lunatic', stage: 'Stage All Clear', cleared: true, score: 1234567890 })
  })

  it('reads extra clears, game overs and GFW routes', () => {
    expect(readReplay(modern('t10r', ['x', 'Chara MarisaC', 'Rank Extra', 'Extra Stage Clear', 'Score 5']))).toMatchObject({ game: 'MoF', difficulty: 'Extra', cleared: true, score: 50 })
    expect(readReplay(modern('t12r', ['x', 'Chara SanaeB', 'Rank Normal', 'Stage 4', 'Score 1']))).toMatchObject({ stage: '4', cleared: false })
    expect(readReplay(modern('128r', ['x', 'Route RouteC-1', 'Rank Hard', 'Stage All Clear']))).toMatchObject({ game: 'GFW', character: 'C1' })
  })

  it('tells DDC from TD by the title', () => {
    // 輝針城 in Shift-JIS.
    const title = [0x8b, 0x50, 0x90, 0x6a, 0x8f, 0xe9]
    const r = readReplay(modern('t13r', ['', 'Chara SakuyaA', 'Rank Normal'], title))
    expect(r.game).toBe('DDC')
    expect(readReplay(modern('t13r', ['TD', 'Chara Reimu'])).game).toBe('TD')
  })

  it('reads IN and EoSD', () => {
    const inText = ascii(['Player Name \tAAAA', 'Play Time \t2018/05/25 21:47:26', 'Name    \tYukari', 'Score \t\t1240093320', 'Level \t\tNormal', 'Final Stage \tClear', 'Mistakes\t7', 'Bombed  \t9'].join('\r\n'))
    const inFile = new Uint8Array([...ascii('T8RP'), ...le(0), ...le(0), ...le(16), ...ascii('USER'), ...le(inText.length + 12), ...le(0), ...inText])
    expect(readReplay(inFile)).toMatchObject({ game: 'IN', date: '2018-05-25', character: 'Yukari', score: 1240093320, difficulty: 'Normal', cleared: true, misses: 7, bombs: 9 })

    // EoSD: date, name and score behind a key that grows by 7 per byte.
    const plain = [0, ...ascii('05/19/22\0'), ...ascii('nrook\0\0\0\0'), 0, 0, ...le(92245410)]
    let key = 0x2b
    const enc = plain.map((v) => { const out = (v + key) & 255; key = (key + 7) & 255; return out })
    const eosd = new Uint8Array([...ascii('T6RP'), 2, 1, 0, 2, 0, 0, 0, 0, 0, 0, 0x2b, ...enc, ...new Array(20).fill(0)])
    expect(readReplay(eosd)).toMatchObject({ game: 'EoSD', character: 'ReimuA', difficulty: 'Hard', date: '2022-05-19', player: 'nrook', score: 92245410 })
  })

  it('refuses what it cannot read', () => {
    expect(() => readReplay(new Uint8Array(ascii('PK\u0003\u0004 not a replay')))).toThrow('not-a-replay')
    expect(() => readReplay(new Uint8Array(ascii('T7RP0000000000000000')))).toThrow('unsupported:PCB')
    expect(() => readReplay(new Uint8Array([...ascii('t15r'), ...le(0), ...le(0), ...le(999)]))).toThrow('no-info')
  })

  it('finds the grid cell', () => {
    const wbawc = ['Reimu Wolf', 'Reimu Otter', 'Marisa Wolf', 'Marisa Otter']
    expect(matchColumn('MarisaO', wbawc)).toBe('Marisa Otter')
    expect(matchColumn('ReimuA', ['Reimu A', 'Reimu B'])).toBe('Reimu A')
    expect(matchColumn('C1', ['A1', 'C1', 'Extra'])).toBe('C1')
    expect(matchColumn('Reimu', ['Reimu Pointdevice', 'Reimu Legacy'])).toBeUndefined()
    expect(matchColumn('Reisen', ['Reimu', 'Reisen Legacy'])).toBe('Reisen Legacy')
    expect(matchRow('Lunatic', ['Extra', 'Lunatic', 'Hard'])).toBe('Lunatic')
    expect(matchRow('Lunatic', ['Lunatic B', 'Lunatic A'])).toBeUndefined()
  })
})
