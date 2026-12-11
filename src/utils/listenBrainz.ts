// ListenBrainz statistics in the shape the play sync reads (Last.fm's
// top albums), with Cover Art Archive thumbnails.

export interface LbRelease { artist_name?: string; release_name?: string; listen_count?: number; caa_release_mbid?: string; caa_id?: number }
export interface TopAlbum { name: string; playcount: string; artist?: { name?: string }; image?: { size?: string; '#text'?: string }[] }

export function fromListenBrainz(list: LbRelease[]): TopAlbum[] {
  return list.filter((r) => r.release_name).map((r) => ({
    name: r.release_name!,
    playcount: String(r.listen_count ?? 0),
    artist: { name: r.artist_name },
    image: r.caa_release_mbid && r.caa_id ? [{ size: 'large', '#text': `https://coverartarchive.org/release/${r.caa_release_mbid}/${r.caa_id}-250.jpg` }] : undefined,
  }))
}
