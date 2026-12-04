// setlist.fm answers: a show's venue, city and the songs played, as the
// concert log keeps them (one song per line, encores under their own line).

export interface SetlistFmSong { name?: string; tape?: boolean; cover?: { name?: string }; with?: { name?: string }; info?: string }
export interface SetlistFmShow {
  id?: string
  url?: string
  eventDate?: string
  artist?: { name?: string }
  venue?: { name?: string; city?: { name?: string; state?: string; country?: { name?: string } } }
  tour?: { name?: string }
  sets?: { set?: { name?: string; encore?: number; song?: SetlistFmSong[] }[] }
}

export interface FoundShow {
  id: string
  url?: string
  date: string
  venue: string
  city?: string
  tour?: string
  songs: number
  setlist?: string
}

/** "10-07-2017" → "2017-07-10". */
const isoDate = (d?: string) => {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(d ?? '')
  return m ? `${m[3]}-${m[2]}-${m[1]}` : ''
}

export function setlistText(show: SetlistFmShow, encoreLabel = 'Encore'): { text?: string; songs: number } {
  const lines: string[] = []
  let songs = 0
  let encores = 0
  for (const set of show.sets?.set ?? []) {
    // Intro tapes aren't songs the band played.
    const played = (set.song ?? []).filter((s) => s.name && !s.tape)
    if (played.length === 0) continue
    if (set.encore) {
      encores++
      lines.push(`— ${set.name || (encores > 1 ? `${encoreLabel} ${encores}` : encoreLabel)} —`)
    } else if (set.name && lines.length > 0) {
      lines.push(`— ${set.name} —`)
    }
    for (const s of played) {
      const extra = [s.cover?.name && `(${s.cover.name} cover)`, s.with?.name && `(with ${s.with.name})`].filter(Boolean).join(' ')
      lines.push(extra ? `${s.name} ${extra}` : s.name!)
      songs++
    }
  }
  return { text: lines.length > 0 ? lines.join('\n') : undefined, songs }
}

export function foundShows(list: SetlistFmShow[], encoreLabel?: string): FoundShow[] {
  return list.map((s, i) => {
    const { text, songs } = setlistText(s, encoreLabel)
    const city = s.venue?.city
    return {
      id: s.id ?? String(i),
      url: s.url,
      date: isoDate(s.eventDate),
      venue: s.venue?.name ?? '',
      city: [city?.name, city?.country?.name].filter(Boolean).join(', ') || undefined,
      tour: s.tour?.name,
      songs,
      setlist: text,
    }
  })
}
