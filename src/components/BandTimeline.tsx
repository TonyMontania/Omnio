import { useMemo } from 'react'
import type { BandMember, Item, MusicArtist } from '../types'
import { isFormerMember } from '../types'
import { t } from '../i18n'

interface Props {
  artist: MusicArtist
  releases: Item[]
}

let measureCtx: CanvasRenderingContext2D | null | undefined
function nameWidth(text: string): number {
  if (measureCtx === undefined) {
    measureCtx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null
    if (measureCtx) {
      const family = getComputedStyle(document.documentElement).getPropertyValue('--font-body').trim() || 'sans-serif'
      measureCtx.font = `11px ${family}`
    }
  }
  return measureCtx ? measureCtx.measureText(text).width : text.length * 6.2
}
const MAX_LABEL_WIDTH = 320

function fitLabel(text: string, max: number): string {
  if (nameWidth(text) <= max) return text
  let cut = text
  while (cut.length > 1 && nameWidth(`${cut}…`) > max) cut = cut.slice(0, -1)
  return `${cut.trimEnd()}…`
}

function memberLabel(m: BandMember): string {
  return `${m.name}${m.deceased ? ' †' : ''}`
}

function pickYear(raw?: string): number | undefined {
  if (!raw) return undefined
  const m = /(\d{4})/.exec(raw)
  return m ? Number(m[1]) : undefined
}

const ROLE_COLOR: Record<string, string> = {
  'lead vocal':     '#e63946',
  'vocal':          '#e63946',
  'backing vocal':  '#f4a6b3',
  'harmony':        '#f4a6b3',
  'lead guitar':    '#2a9d3f',
  'rhythm guitar':  '#7cd07c',
  'guitar':         '#4bb04b',
  'acoustic':       '#7cd07c',
  'bass':           '#2a7cd6',
  'drum':           '#f2861c',
  'percussion':     '#f2861c',
  'keyboard':       '#8e44ad',
  'piano':          '#8e44ad',
  'organ':          '#8e44ad',
  'synth':          '#c341c3',
  'producer':       '#7a7a7a',
  'sax':            '#e2b93b',
  'saxophone':      '#e2b93b',
  'trumpet':        '#d8b834',
  'violin':         '#a2c334',
  'cello':          '#699a1e',
  'dj':             '#4a90a4',
  'turntable':      '#4a90a4',
}
const FALLBACK_PALETTE = ['#c78e5e', '#5eb0c7', '#c75e9a', '#5ec78e', '#c7c75e', '#8e5ec7', '#5e76c7']
function roleKey(role: string): string {
  return role.trim().toLowerCase().replace(/s$/, '')
}
function colorFor(role: string, cache: Map<string, string>): string {
  const key = roleKey(role)
  if (ROLE_COLOR[key]) return ROLE_COLOR[key]
  if (cache.has(key)) return cache.get(key)!
  const color = FALLBACK_PALETTE[cache.size % FALLBACK_PALETTE.length]
  cache.set(key, color)
  return color
}

interface Segment {
  fromYear: number
  toYear: number
  role: string
  color: string
}

interface RowData {
  primary: Segment
  overlays: Segment[]
  sideBars: Segment[]
}

function segmentsFor(m: BandMember, bandStart: number, bandEnd: number, colorCache: Map<string, string>): RowData {
  const primaryStart = pickYear(m.joinedIn) ?? bandStart
  const primaryEnd = isFormerMember(m) ? (pickYear(m.leftIn) ?? bandEnd) : bandEnd
  const primaryRole = m.roles[0] ?? t('Member')
  const primary: Segment = {
    fromYear: primaryStart,
    toYear: primaryEnd,
    role: primaryRole,
    color: colorFor(primaryRole, colorCache),
  }
  const overlays: Segment[] = []
  const sideBars: Segment[] = []
  for (const s of m.stints ?? []) {
    const from = pickYear(s.from)
    const to = pickYear(s.to) ?? bandEnd
    if (from === undefined) continue
    const role = s.roles[0] ?? t('Member')
    const seg: Segment = { fromYear: from, toYear: to, role, color: colorFor(role, colorCache) }
    const overlaps = from < primaryEnd && to > primaryStart
    if (overlaps) {
      overlays.push({
        ...seg,
        fromYear: Math.max(from, primaryStart),
        toYear: Math.min(to, primaryEnd),
      })
    } else {
      sideBars.push(seg)
    }
  }
  return { primary, overlays, sideBars }
}

export default function BandTimeline({ artist, releases }: Props) {
  const nowYear = new Date().getFullYear()

  const { rows, minYear, maxYear, roleLegend, albumYears, epYears, hasData } = useMemo(() => {
    const colorCache = new Map<string, string>()
    const members = artist.members ?? []
    if (members.length === 0) {
      return { rows: [], minYear: 0, maxYear: 0, roleLegend: [] as { role: string; color: string }[], albumYears: [] as { year: number; title: string }[], epYears: [] as { year: number; title: string }[], hasData: false }
    }
    const bandStart = pickYear(artist.activeFrom) ?? Math.min(
      ...members.map((m) => pickYear(m.joinedIn) ?? nowYear).filter((y) => Number.isFinite(y)),
    )
    const bandEnd = pickYear(artist.activeTo) ?? nowYear

    const rows = members.map((m) => ({
      member: m,
      segments: segmentsFor(m, bandStart, bandEnd, colorCache),
    }))

    const artistLc = artist.name.trim().toLowerCase()
    const albumYears: { year: number; title: string }[] = []
    const epYears: { year: number; title: string }[] = []
    for (const it of releases) {
      if ((it.artist ?? '').trim().toLowerCase() !== artistLc) continue
      if (it.musicType !== 'album' && it.musicType !== 'ep') continue
      const year = pickYear(it.releaseDate) ?? pickYear(it.releaseYear)
      if (year === undefined) continue
      ;(it.musicType === 'ep' ? epYears : albumYears).push({ year, title: it.title })
    }
    albumYears.sort((a, b) => a.year - b.year)
    epYears.sort((a, b) => a.year - b.year)

    const seenRoles = new Set<string>()
    const roleLegend: { role: string; color: string }[] = []
    const pushRole = (seg: Segment) => {
      const k = roleKey(seg.role)
      if (seenRoles.has(k)) return
      seenRoles.add(k)
      roleLegend.push({ role: seg.role, color: seg.color })
    }
    for (const row of rows) {
      pushRole(row.segments.primary)
      for (const seg of row.segments.overlays) pushRole(seg)
      for (const seg of row.segments.sideBars) pushRole(seg)
    }

    const allSegments = (r: typeof rows[number]) => [r.segments.primary, ...r.segments.overlays, ...r.segments.sideBars]
    const allStarts: number[] = rows.flatMap((r) => allSegments(r).map((s) => s.fromYear))
    const allEnds: number[] = rows.flatMap((r) => allSegments(r).map((s) => s.toYear))
    for (const list of [albumYears, epYears]) {
      if (list.length === 0) continue
      allStarts.push(list[0].year)
      allEnds.push(list[list.length - 1].year)
    }
    const minYear = Math.min(bandStart, ...allStarts) - 1
    const maxYear = Math.max(bandEnd, ...allEnds) + 1

    return { rows, minYear, maxYear, roleLegend, albumYears, epYears, hasData: true }
  }, [artist, releases, nowYear])

  if (!hasData) return null

  const rowHeight = 18
  const rowGap = 4
  const leftLabelWidth = Math.min(MAX_LABEL_WIDTH, Math.max(80, Math.ceil(Math.max(...rows.map((r) => nameWidth(memberLabel(r.member))))) + 14))
  const topPadding = 8
  const bottomPadding = 32
  const totalWidth = 870
  const chartWidth = totalWidth - 20 - leftLabelWidth
  const totalHeight = topPadding + rows.length * (rowHeight + rowGap) + bottomPadding
  const yearSpan = maxYear - minYear || 1
  const yearToX = (y: number) => leftLabelWidth + ((y - minYear) / yearSpan) * chartWidth

  const ticks: number[] = []
  const tickStep = yearSpan > 30 ? 4 : yearSpan > 12 ? 2 : 1
  for (let y = Math.ceil(minYear / tickStep) * tickStep; y <= maxYear; y += tickStep) ticks.push(y)

  return (
    <div className="band-timeline">
      <svg viewBox={`0 0 ${totalWidth} ${totalHeight}`} role="img" aria-label={t('Timeline for {name}', { name: artist.name })}>
        {rows.map((row, i) => {
          const y = topPadding + i * (rowHeight + rowGap)
          const overlayHeight = Math.max(6, Math.round(rowHeight * 0.45))
          const overlayY = y + Math.round((rowHeight - overlayHeight) / 2)
          const seg = row.segments
          const rangeLabel = (s: Segment) => `${s.fromYear}${s.toYear !== s.fromYear ? `–${s.toYear}` : ''}`
          return (
            <g key={row.member.id}>
              <text x={leftLabelWidth - 6} y={y + rowHeight * 0.72} textAnchor="end" className="band-timeline-name" style={{ fontSize: 11 }}>
                <title>{memberLabel(row.member)}</title>
                {fitLabel(memberLabel(row.member), leftLabelWidth - 10)}
              </text>
              {(() => {
                const x = yearToX(seg.primary.fromYear)
                const w = Math.max(1, yearToX(seg.primary.toYear) - x)
                return (
                  <rect x={x} y={y} width={w} height={rowHeight} fill={seg.primary.color} rx={2}>
                    <title>{t('{name} — {role} ({primary})', { name: row.member.name, role: seg.primary.role, primary: rangeLabel(seg.primary) })}</title>
                  </rect>
                )
              })()}
              {seg.sideBars.map((s, si) => {
                const x = yearToX(s.fromYear)
                const w = Math.max(1, yearToX(s.toYear) - x)
                return (
                  <rect key={`sb${si}`} x={x} y={y} width={w} height={rowHeight} fill={s.color} rx={2}>
                    <title>{t('{name} — {role} ({s})', { name: row.member.name, role: s.role, s: rangeLabel(s) })}</title>
                  </rect>
                )
              })}
              {seg.overlays.map((s, si) => {
                const x = yearToX(s.fromYear)
                const w = Math.max(1, yearToX(s.toYear) - x)
                return (
                  <rect key={`ov${si}`} x={x} y={overlayY} width={w} height={overlayHeight} fill={s.color}>
                    <title>{t('{name} — also {role} ({s})', { name: row.member.name, role: s.role, s: rangeLabel(s) })}</title>
                  </rect>
                )
              })}
            </g>
          )
        })}

        {albumYears.map((a, i) => {
          const x = yearToX(a.year)
          const topY = topPadding
          const botY = topPadding + rows.length * (rowHeight + rowGap) - rowGap
          return (
            <line
              key={i}
              x1={x}
              x2={x}
              y1={topY}
              y2={botY}
              stroke="var(--text)"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            >
              <title>{t('{title} ({year})', { title: a.title, year: a.year })}</title>
            </line>
          )
        })}

        {epYears.map((a, i) => {
          const x = yearToX(a.year)
          return (
            <line
              key={`ep-${i}`}
              x1={x}
              x2={x}
              y1={topPadding}
              y2={topPadding + rows.length * (rowHeight + rowGap) - rowGap}
              stroke="var(--text-dim)"
              strokeWidth={1.25}
              strokeDasharray="1 3"
              strokeLinecap="round"
            >
              <title>{t('{title} — EP ({year})', { title: a.title, year: a.year })}</title>
            </line>
          )
        })}

        {(() => {
          const y = topPadding + rows.length * (rowHeight + rowGap) + 4
          return (
            <g>
              <line x1={leftLabelWidth} x2={leftLabelWidth + chartWidth} y1={y} y2={y} stroke="var(--border)" />
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={yearToX(t)} x2={yearToX(t)} y1={y} y2={y + 4} stroke="var(--text-faint)" />
                  <text x={yearToX(t)} y={y + 16} textAnchor="middle" style={{ fontSize: 10 }} className="band-timeline-tick">{t}</text>
                </g>
              ))}
            </g>
          )
        })()}
      </svg>

      <div className="band-timeline-legend">
        {roleLegend.map((r) => (
          <span key={r.role} className="band-timeline-legend-item">
            <span className="band-timeline-swatch" style={{ background: r.color }} />
            {r.role}
          </span>
        ))}
        {albumYears.length > 0 && (
          <span className="band-timeline-legend-item">
            <span className="band-timeline-swatch dashed" />
            {t('Studio album')}
          </span>
        )}
        {epYears.length > 0 && (
          <span className="band-timeline-legend-item">
            <span className="band-timeline-swatch dotted" />
            {t('EP')}
          </span>
        )}
      </div>
    </div>
  )
}
