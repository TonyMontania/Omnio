// "Fill in the profile" for the artist editor: finds the artist on
// MusicBrainz, the user picks the right one, and the profile (line-up with
// periods and instruments, origin, status, years active, genres, labels)
// comes from English Wikipedia, with MusicBrainz + Wikidata filling gaps. Fields that already hold something
// different go through the same keep-or-replace dialog as item metadata.

import { useState } from 'react'
import { getLanguage, t } from '../../i18n'
import { SyncIcon } from '../../icons'
import MetadataMergeModal from '../MetadataMergeModal'
import { isEmptyValue, same, type PatchConflict } from '../../editor/patchConflicts'
import { fetchArtistProfile, searchArtists, type ArtistProfile, type MbArtistHit } from '../../utils/artistProfile'
import { BAND_STATUS_OPTIONS, type BandMember } from '../../types'

type Fields = Required<{ [K in keyof ArtistProfile]: ArtistProfile[K] | '' }>

const LABELS: Record<keyof ArtistProfile, string> = {
  origin: 'Origin', bandStatus: 'Status', activeFrom: 'Active from', activeTo: 'Active until',
  genres: 'Genres', labels: 'Labels', members: 'Members',
}

// Ids are generated on every fetch, so line-ups compare by content.
const comparable = (key: keyof ArtistProfile, v: unknown) =>
  key === 'members' && Array.isArray(v)
    ? (v as BandMember[]).map((m) => [m.name, m.roles, m.joinedIn ?? '', m.leftIn ?? '', m.membership ?? ''])
    : v
const shown = (key: keyof ArtistProfile, v: unknown) =>
  key === 'bandStatus' ? BAND_STATUS_OPTIONS.find((o) => o.value === v)?.label ?? v : v

// Every field the profile brings: new, replacing what's there, or the same.
function profileFields(profile: ArtistProfile, current: Fields): PatchConflict[] {
  const out: PatchConflict[] = []
  for (const key of Object.keys(LABELS) as (keyof ArtistProfile)[]) {
    const incoming = profile[key]
    const now = current[key]
    if (isEmptyValue(incoming)) continue
    const kind = isEmptyValue(now) ? 'new' : same(comparable(key, now), comparable(key, incoming)) ? 'same' : 'replace'
    out.push({ key: key as PatchConflict['key'], label: t(LABELS[key]), current: shown(key, now), incoming: shown(key, incoming), kind })
  }
  return out
}

interface Props {
  name: string
  current: Fields
  onApply: (profile: ArtistProfile) => void
}

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

function hitDetail(h: MbArtistHit): string {
  const from = h['life-span']?.begin?.slice(0, 4)
  const to = h['life-span']?.ended ? h['life-span']?.end?.slice(0, 4) ?? '?' : ''
  const years = from ? (to ? `${from}–${to}` : `${from}–`) : ''
  return [h.type === 'Group' ? t('Band') : h.type === 'Person' ? t('Person') : h.type, h.area?.name, years, h.disambiguation].filter(Boolean).join(' · ')
}

export default function ArtistAutofill({ name, current, onApply }: Props) {
  const [hits, setHits] = useState<MbArtistHit[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [pending, setPending] = useState<{ profile: ArtistProfile; conflicts: PatchConflict[] } | null>(null)

  const finish = (profile: ArtistProfile, kept: Set<string>) => {
    const next: ArtistProfile = {}
    for (const key of Object.keys(LABELS) as (keyof ArtistProfile)[]) {
      if (!kept.has(key) && !isEmptyValue(profile[key])) (next as Record<string, unknown>)[key] = profile[key]
    }
    onApply(next)
    setDone(Object.keys(next).length > 0 ? t('Profile filled in. Review it and save.') : t('Nothing new to add.'))
  }

  const load = async (hit: MbArtistHit) => {
    setHits(null)
    setBusy(true)
    setError('')
    try {
      const profile = await fetchArtistProfile(hit.id, getLanguage())
      const conflicts = profileFields(profile, current)
      if (conflicts.length > 0) setPending({ profile, conflicts })
      else finish(profile, new Set())
    } catch (e) {
      setError(t('Couldn\'t load the artist profile: {error}', { error: errorText(e) }))
    } finally {
      setBusy(false)
    }
  }

  const search = async () => {
    const term = name.trim()
    if (!term) { setError(t('Write the artist name first.')); return }
    setBusy(true)
    setError('')
    setDone('')
    try {
      const found = await searchArtists(term)
      if (found.length === 0) { setError(t('No artist found with that name.')); return }
      const exact = found.filter((h) => h.name.toLowerCase() === term.toLowerCase())
      if (exact.length === 1 && (exact[0].score ?? 0) >= 95) { setBusy(false); await load(exact[0]); return }
      setHits(found)
    } catch (e) {
      setError(t('Couldn\'t search MusicBrainz: {error}', { error: errorText(e) }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="field-group artist-autofill">
      <div className="artist-autofill-row">
        <button type="button" className="secondary-btn compact" onClick={search} disabled={busy}>
          <SyncIcon size={14} />{busy ? t('Searching…') : t('Fill in profile automatically')}
        </button>
        <span className="hint">{t('Members with their periods and instruments, origin, status, years active, genres and labels, from English Wikipedia, MusicBrainz and Wikidata.')}</span>
      </div>
      {done && <p className="hint">{done}</p>}
      {error && <p className="hint" style={{ color: 'var(--danger)' }}>{error}</p>}
      {hits && (
        <ul className="artist-autofill-hits">
          {hits.map((h) => (
            <li key={h.id}>
              <button type="button" onClick={() => void load(h)}>
                <span className="artist-autofill-name">{h.name}</span>
                <span className="artist-autofill-detail">{hitDetail(h)}</span>
              </button>
            </li>
          ))}
          <li><button type="button" className="artist-autofill-cancel" onClick={() => setHits(null)}>{t('Cancel')}</button></li>
        </ul>
      )}
      {pending && (
        <MetadataMergeModal
          sourceLabel="Wikipedia"
          conflicts={pending.conflicts}
          onApply={(kept) => { const p = pending.profile; setPending(null); finish(p, kept) }}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  )
}
