// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { groupAlbums, readAppleLibrary } from './appleMusicImport'

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Major Version</key><integer>1</integer>
<key>Tracks</key><dict>
<key>1</key><dict><key>Name</key><string>Airbag</string><key>Artist</key><string>Radiohead</string><key>Album</key><string>OK Computer</string><key>Genre</key><string>Alternative</string><key>Year</key><integer>1997</integer><key>Track Number</key><integer>1</integer><key>Total Time</key><integer>284000</integer><key>Play Count</key><integer>7</integer><key>Album Rating</key><integer>100</integer></dict>
<key>2</key><dict><key>Name</key><string>Paranoid Android</string><key>Artist</key><string>Radiohead</string><key>Album</key><string>OK Computer</string><key>Year</key><integer>1997</integer><key>Track Number</key><integer>2</integer><key>Total Time</key><integer>387000</integer></dict>
<key>3</key><dict><key>Name</key><string>Some Episode</string><key>Album</key><string>A Show</string><key>Podcast</key><true/></dict>
<key>4</key><dict><key>Name</key><string>Song</string><key>Artist</key><string>Guest</string><key>Album Artist</key><string>Various Artists</string><key>Album</key><string>Mix</string><key>Album Rating</key><integer>60</integer><key>Album Rating Computed</key><true/></dict>
</dict></dict></plist>`

describe('Apple Music import', () => {
  it('reads a Library.xml into albums with their tracklist', () => {
    const albums = groupAlbums(readAppleLibrary(xml))
    expect(albums.map((a) => a.title)).toEqual(['OK Computer', 'Mix'])
    expect(albums[0]).toMatchObject({ artist: 'Radiohead', year: '1997', genres: ['Alternative'], plays: 7, rating: 5 })
    expect(albums[0].tracks.map((t) => [t.number, t.name, t.duration])).toEqual([['1', 'Airbag', '4:44'], ['2', 'Paranoid Android', '6:27']])
    expect(albums[1]).toMatchObject({ artist: 'Various Artists', rating: undefined })
    expect(albums[1].tracks[0].artist).toBe('Guest')
  })

  it('reads the data request JSON and skips videos', () => {
    const json = JSON.stringify([
      { Title: 'Hyperballad', Artist: 'Björk', Album: 'Post', 'Track Year': 1995, 'Track Number On Album': 2, 'Track Play Count': 3, 'Content Type': 'Song' },
      { Title: 'Clip', Artist: 'Björk', Album: 'Post', 'Content Type': 'Music Video' },
    ])
    expect(groupAlbums(readAppleLibrary(json))).toEqual([expect.objectContaining({ title: 'Post', artist: 'Björk', year: '1995', plays: 3, tracks: [expect.objectContaining({ name: 'Hyperballad', number: '2' })] })])
  })

  it('rejects other files', () => {
    expect(() => readAppleLibrary('{"albums":[]}')).toThrow()
  })
})
