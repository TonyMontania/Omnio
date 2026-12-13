<div align="center">

<img src="public/omnio-logo.svg" width="96" alt="Omnio logo">

# Omnio

**English** · [Español](README.es.md)

**Every hobby you track, in one app that lives on your computer.**

Games · Music · Movies · Series · Anime · Donghua · Manga · Manhwa · Manhua · Comics · Light Novels · Books · Visual Novels · Board Games · Figures · Trading Cards · Arcade · Gacha

[![Download](https://img.shields.io/badge/Download-latest%20release-c9a227?style=for-the-badge)](https://github.com/TonyMontania/Omnio/releases/latest)

[![Latest release](https://img.shields.io/github/v/release/TonyMontania/Omnio?color=c9a227&label=release)](https://github.com/TonyMontania/Omnio/releases/latest)
[![Release date](https://img.shields.io/github/release-date/TonyMontania/Omnio?color=c9a227&label=released)](https://github.com/TonyMontania/Omnio/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/TonyMontania/Omnio/total?color=c9a227)](https://github.com/TonyMontania/Omnio/releases)
[![Tests](https://github.com/TonyMontania/Omnio/actions/workflows/test.yml/badge.svg)](https://github.com/TonyMontania/Omnio/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-c9a227)](LICENSE)

![Platform: Windows · macOS · Linux · Android](https://img.shields.io/badge/platform-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux%20%C2%B7%20Android-informational)
![Local-first](https://img.shields.io/badge/local--first-no%20account%20%C2%B7%20no%20telemetry-success)
[![Built with Tauri](https://img.shields.io/badge/built%20with-Tauri%202-24C8DB?logo=tauri&logoColor=white)](https://tauri.app/)
[![GitHub stars](https://img.shields.io/github/stars/TonyMontania/Omnio?style=social)](https://github.com/TonyMontania/Omnio/stargazers)

</div>

**Your own Letterboxd, Backloggd, MyAnimeList and Goodreads in one app — on your computer, with no account.**

- **16 libraries plus Arcade and Gacha, one app** — stop juggling a site per hobby.
- **One-click metadata from 20 sources** — covers, descriptions, tracklists, cast, tags, card prices.
- **Made for collectors** — achievements from Steam, RetroAchievements, PlayStation and Xbox, physical copies and shelves, board games, figures and trading cards with what they're worth, a 1cc chart for arcade games and a pity counter for gacha games.
- **On your PC and your phone** — the Android app syncs with your computer over Wi-Fi.
- **Yours, offline** — no accounts, no cloud, no telemetry. Your library is a folder of JSON files you own.

https://github.com/user-attachments/assets/82b0c326-aa91-4cf0-a5a1-38c2cf101782

## Contents

- [See it in action](#see-it-in-action)
- [Install](#install)
- [Why Omnio?](#why-omnio)
- [Features](#features)
- [Metadata sources](#metadata-sources)
- [Storage](#storage)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Privacy](#privacy)
- [Credits](#credits)
- [License](#license)

## See it in action

<table>
<tr><td colspan="2" valign="top"><img src="docs/screenshots/home.jpg" alt="Omnio home"><br><sub>Home: a board of widgets you can drag, resize and rearrange: what you're in the middle of, a cover carousel, big numbers, something to pick from your backlog and more.</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screenshots/library.jpg" alt="Omnio library grid"><br><sub>Library: cover-first browsing with status filters, search, sorting, grouping and bulk actions.</sub></td><td width="50%" valign="top"><img src="docs/screenshots/detail.jpg" alt="Omnio detail page"><br><sub>Detail page: banner, cover, your stats at a glance and everything the metadata sources filled in.</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screenshots/editor.jpg" alt="Omnio editor"><br><sub>Editor: tabs for every part of an item, a live preview of the card and the detail page, and one-click metadata from 20 sources.</sub></td><td width="50%" valign="top"><img src="docs/screenshots/stats.jpg" alt="Omnio statistics"><br><sub>Statistics: time invested per library, status breakdown, completion activity and your top developers, publishers and platforms.</sub></td></tr>
</table>

## Install

| OS | Quickest way |
| --- | --- |
| **Windows** | [`-setup.exe` installer](https://github.com/TonyMontania/Omnio/releases/latest) — or the portable `.zip` |
| **macOS** | [`.dmg`](https://github.com/TonyMontania/Omnio/releases/latest) — `aarch64` for Apple Silicon, `x64` for Intel |
| **Linux** | [`.AppImage`](https://github.com/TonyMontania/Omnio/releases/latest), `.deb` or `.rpm` |
| **Android** | [`.apk`](https://github.com/TonyMontania/Omnio/releases/latest) — updates itself from each release |

Builds are unsigned, so Windows SmartScreen and macOS Gatekeeper show a one-time warning on first launch. Details for every package are below.

<details>
<summary><b>Windows — all packages</b></summary>

| Package | File | Command | Notes |
| --- | --- | --- | --- |
| **NSIS installer** | `Omnio_<version>_x64-setup.exe` | double-click | Per-user, no admin. Recommended default. |
| **MSI installer** | `Omnio_<version>_x64_en-US.msi` | `msiexec /i Omnio_<version>_x64_en-US.msi /qb` | For group-policy / SCCM / Intune rollouts. |
| **Portable ZIP** | `Omnio_<version>_windows-portable.zip` | extract, run `omnio.exe` | Windows 10 21H2+ and every Windows 11 already have WebView2. On older builds install the [Evergreen runtime](https://developer.microsoft.com/microsoft-edge/webview2/) once; otherwise `omnio.exe` closes immediately with no window. |

Data lives under `%APPDATA%\com.omnio.app\` (the portable build keeps it next to `omnio.exe`).

</details>

<details>
<summary><b>macOS — all packages</b></summary>

| Package | File | Command | Notes |
| --- | --- | --- | --- |
| **DMG (Apple Silicon)** | `Omnio_<version>_aarch64.dmg` | drag to Applications | For M1 / M2 / M3 / M4 Macs. |
| **DMG (Intel)** | `Omnio_<version>_x64.dmg` | drag to Applications | For pre-Apple-Silicon Macs. |

First launch on macOS 14 Sonoma or earlier: right-click **Open** → **Open**. On macOS 15 Sequoia the right-click bypass is gone, so run once from the Terminal:

```bash
xattr -cr /Applications/Omnio.app
open /Applications/Omnio.app
```

The `xattr -cr` clears the quarantine flag Gatekeeper set on the download. Same command works on older macOS if you'd rather skip the right-click flow.

Data lives under `~/Library/Application Support/com.omnio.app/`.

</details>

<details>
<summary><b>Linux — all packages</b></summary>

| Package | File | Command | Notes |
| --- | --- | --- | --- |
| **AppImage** | `omnio_<version>_amd64.AppImage` | `chmod +x omnio_<version>_amd64.AppImage && ./omnio_<version>_amd64.AppImage` | Universal. Debian / Ubuntu 22.04+ need `libfuse2` (`sudo apt install libfuse2`). No FUSE? Run with `./omnio_<version>_amd64.AppImage --appimage-extract-and-run`. |
| **Debian package** | `omnio_<version>_amd64.deb` | `sudo dpkg -i omnio_<version>_amd64.deb` | Debian, Ubuntu, Mint, Pop!_OS, elementary. |
| **RPM package** | `omnio-<version>-1.x86_64.rpm` | `sudo dnf install ./omnio-<version>-1.x86_64.rpm` | Fedora, RHEL, CentOS Stream, Rocky, Alma, openSUSE. |

Data lives under `~/.local/share/com.omnio.app/`.

</details>

Building from source? See [CONTRIBUTING.md → Running locally](CONTRIBUTING.md#running-locally).

## Why Omnio?

| | Tracking websites | Spreadsheets | **Omnio** |
| --- | :---: | :---: | :---: |
| Every hobby in one place | One site per hobby | ✓ | ✓ |
| Covers and metadata filled for you | ✓ | — | ✓ |
| Works offline | — | ✓ | ✓ |
| No account needed | — | ✓ | ✓ |
| Your data stays on your disk | — | ✓ | ✓ |
| Import from MAL, AniList, Steam, Letterboxd, Goodreads… | Partly | — | ✓ |
| Free and open source | Varies | — | ✓ |

## Features

<table>
<tr>
<td width="33%" valign="top">

**Track**

- **16 libraries** — Games · Music · Movies · Series · Anime · Donghua · Manga · Manhwa · Manhua · Western Comics · Light Novels · Books · Visual Novels · Board Games · Figures · Trading Cards, plus Arcade and Gacha in the same list
- **Tabbed editor** with a card per section and a live card + detail preview; choose which fields each library shows and tabs left empty go away
- **Views** — grid, list, compact, Kanban by status, release-year timeline and a diary of what you added and finished
- **Custom fields** per library, shown in the editor and optionally as a chip on the card
- **Bulk actions** — multi-select cards to change status, rating, tags, groups or move between libraries
- **Tag hierarchy** — nest tags (`jrpg → turn-based`); filtering a parent matches every descendant
- **Ratings your way** — 5 stars with halves, 5 whole stars, 1 to 10 or 1 to 100, per library
- **Your own statuses** per library, like "Replaying" or "Waiting for the sequel"
- **Tier lists** — rank a library into S to D rows and save them as an image
- **Item templates** — save the defaults you want prefilled per category
- **Playlists** — ordered lists that mix items from every library

</td>
<td width="33%" valign="top">

**Discover**

- **One-click metadata + covers** from 20 sources (see below), choosing field by field what to keep. Cached locally for 24 h
- **Quick add** from the sidebar, or paste an IGDB / TMDb / AniList / VNDB / Steam URL into the title field, the fetcher opens pre-filled
- **Global search (Ctrl+K)** across every library with operator syntax (`favorite:true`, `year:>2020`, `status:playing`)
- **Home widget board** — Continue where you left off, Currently airing, Upcoming this week, Cover carousel, Big numbers, On this day, Rating spread, Top of the year, Genre spotlight, Pick from your backlog and more. Drag & drop, resize, and quick-add from the sidebar
- **Release calendar** — upcoming releases and airing dates, exportable to iCal
- **Airing shows** — next-episode countdown on anime cards, a season browser on AniList and optional desktop notifications for new episodes
- **Random picker** — let Omnio choose the next thing from your backlog
- **Where to watch, trailers and critics' scores** for movies and series, openings and endings for anime
- **Franchise timeline** across libraries, by sections or as a free-form diagram
- **Statistics view** — per-category distribution + activity heatmap, cross-library genre matrix, monthly added-vs-finished chart, top rated / artists / genres / labels / devs / publishers / platforms
- **Compare two titles** side by side, and open titles beside the list in split view

</td>
<td width="33%" valign="top">

**Own your data**

- **Fully local** — no accounts, no telemetry, no analytics
- **Import** — MAL / AniList (file or username), Kitsu, Shikimori, VNDB, Steam, Playnite, GOG Galaxy, installed Steam / GOG / Epic games, Letterboxd, IMDb, Trakt.tv, Plex / Jellyfin / Kodi, Backloggd, Serializd, Yamtrack, Tonkatsu Box, Spotify, Apple Music, RateYourMusic, Last.fm, ListenBrainz, Discogs, local music folders, Goodreads, StoryGraph, Hardcover, Calibre, Kobo / KOReader, Kindle highlights, Komga / Kavita, Mihon / Tachiyomi, BoardGameGeek, BG Stats, Obsidian, Notion, Excel / CSV / TXT
- **Export** — static HTML site with an RSS feed, Markdown / Obsidian vault, MAL XML, Letterboxd and Goodreads CSV, a PDF catalog of your collection, iCal for the release calendar, per-category CSV, share images and Yearly Wrapped
- **Rolling backups** — 5 automatic snapshots per save, restore any of them; optional scheduled copy to a folder (Dropbox, OneDrive…) and password-protected backups
- **Clean-up tools** — find duplicates, merge genre and role variants, audit missing fields, fix broken covers, check a music artist's discography for missing albums
- **Updates itself** — downloads the build that matches how you installed Omnio, checks its SHA-256, installs it and reopens
- **English, Spanish, Brazilian Portuguese and French** interface
- **HTTP proxy** support for every outbound request
- **11 themes × 8 accents** (or any colour you pick) — Dark / Light / AMOLED / Nord / Tokyo Night / Solarized / Dracula / Catppuccin / Rosé Pine / Gruvbox / Everforest, plus your own CSS
- **PIN lock, accessibility options and gamepad support**

</td>
</tr>
</table>

**For collectors**

- **Board Games** — players, play time, weight, designers and mechanics, a log of every game night with its winner, details from BoardGameGeek and import from your BGG collection or BG Stats
- **Figures** — maker, line, scale, sculptor, preorders with their release date and what you've spent
- **Trading Cards** — Magic, Pokémon and Yu-Gi-Oh! by printing, with copies, foil, condition and market value from Scryfall, Pokémon TCG and YGOPRODeck
- **Physical copies** — boxed games by console and region, manga volumes on your shelf with what's missing, and what your records are worth on Discogs
- **Arcade** — score and 1cc tracker for shmups and arcade games, with chart sheets like the ones players share, Touhou boards ready to add, runs filled from Touhou replays, world records next to your best, videos for each run and the chart as an image
- **Gacha** — pity per banner with the 50/50 and the spark, accounts per server with their id and friend code, a roster with copies and duplicate levels, character and weapon pages with tabs for skills, duplicates, materials, stories and a gallery of art, skins and animated models you can play and zoom, a wishlist, a pull planner, a calendar of banners, events and birthdays, luck stats with a timeline of top pulls, and the pull history of Genshin Impact, Honkai: Star Rail, Zenless Zone Zero and Wuthering Waves imported from the game's link or a UIGF file. Presets for Genshin, Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Endfield, NIKKE and Make Drama
- **Achievements** — the full list from Steam with icons and rarity, your unlock dates from Steam, RetroAchievements, PlayStation and Xbox, split by DLC
- **Play time** — link a game to its executable and Omnio counts the time while it runs
- **Android app** — phone screens built for touch, Wi-Fi sync with your PC record by record, and updates from each release
- **Desktop extras** — Discord Rich Presence, start with Windows, a tray icon and a system-wide Quick add shortcut

## Metadata sources

Click the **↗** button on the "Fetch metadata" panel to search, pick and auto-fill. API keys (only for the sources that require them) go in **Settings → Integrations**. Full field-coverage matrix in [`docs/FETCHER_FIELDS.md`](docs/FETCHER_FIELDS.md).

Sources are grouped by the library they feed. Anything marked *No key* works out of the box.

**Games**

| Source | What it fills | Auth |
| --- | --- | --- |
| [IGDB](https://www.igdb.com/) | Full metadata + source inference (Remake / Remaster / Port…) | Twitch Client ID + Secret (free) |
| [SteamGridDB](https://www.steamgriddb.com/) | Covers, banners, logos, heroes | Free API key |
| [PCGamingWiki](https://www.pcgamingwiki.com/) | Save + config paths per OS | No key |

**Movies & Series**

| Source | What it fills | Auth |
| --- | --- | --- |
| [TMDb](https://www.themoviedb.org/) | Titles, cast, crew, backdrops, runtime, seasons + episodes, where to watch | Free API key |
| [TVmaze](https://www.tvmaze.com/) | Next episode of the series you're watching when there's no TMDb key | No key |
| [OMDb](https://www.omdbapi.com/) | IMDb, Rotten Tomatoes and Metacritic scores | Free API key |

**Anime & Donghua**

| Source | What it fills | Auth |
| --- | --- | --- |
| [AniList](https://anilist.co/) | Full metadata, tags, relations | No key |
| [AniDB](https://anidb.net/) | Weighted tags, tighter cross-refs (paste AID) | Registered client name |
| [Kitsu](https://kitsu.app/) | Age rating fallback that AniList lacks | No key |
| [Bangumi](https://bgm.tv/) | The most complete catalogue for donghua; Chinese and Japanese names | No key |
| [Shikimori](https://shikimori.one/) | Details with Russian names alongside romaji and English | No key |

**Manga · Manhwa · Manhua · Western Comics · Light Novels**

| Source | What it fills | Auth |
| --- | --- | --- |
| [AniList](https://anilist.co/) | Full metadata for manga family | No key |
| [MangaDex](https://mangadex.org/) | Full metadata + MangaDex ID for "new chapters" deep link | No key |
| [Kitsu](https://kitsu.app/) | Manga fallback | No key |
| [Bangumi](https://bgm.tv/) and [Shikimori](https://shikimori.one/) | Manga family and light novels, manhua and Chinese novels especially | No key |
| [MangaUpdates](https://www.mangaupdates.com/) | New chapters past the one you're on, English publishers | No key |
| [ComicVine](https://comicvine.gamespot.com/) | Western Comics (Marvel, DC, Image, indies) | Free API key |
| [Metron](https://metron.cloud/) | Western Comics, the week's releases and story arcs in reading order | Free account |

**Music**

| Source | What it fills | Auth |
| --- | --- | --- |
| [MusicBrainz](https://musicbrainz.org/) + [Cover Art Archive](https://coverartarchive.org/) | Title, artist, tracklist, producers, cover art, per-edition picker | No key |
| [iTunes](https://www.apple.com/itunes/) | Album covers up to 3000 px, title, artist, year, label, genre | No key |
| [lrclib](https://lrclib.net/) | Per-track lyrics (synced when available) | No key |
| [Discogs](https://www.discogs.com/) | What your records are worth | Personal token |
| [Last.fm](https://www.last.fm/) | Sync your top-scrobbled albums (marks matches as listened) | Free API key + username |

**Books**

| Source | What it fills | Auth |
| --- | --- | --- |
| [OpenLibrary](https://openlibrary.org/) | Title, authors, description, publisher, ISBN, cover | No key |
| [Google Books](https://books.google.com/) | More editions, especially in Spanish and other languages | Optional free key |
| [Hardcover](https://hardcover.app/) | Series, translator, genres, cover, and your Hardcover library | Personal token |

**Visual Novels**

| Source | What it fills | Auth |
| --- | --- | --- |
| [VNDB](https://vndb.org/) | Description, aliases, engine, tags, screenshots, characters + staff, multi-region covers, relations, translations | No key |

**Board Games**

| Source | What it fills | Auth |
| --- | --- | --- |
| [BoardGameGeek](https://boardgamegeek.com/) | Players, play time, weight, designers, mechanics, categories, cover; your collection and plays | Personal token |

**Trading Cards**

| Source | What it fills | Auth |
| --- | --- | --- |
| [Scryfall](https://scryfall.com/) | Magic: The Gathering, every printing with its price | No key |
| [Pokémon TCG](https://pokemontcg.io/) | Pokémon cards by set, with TCGplayer and Cardmarket prices | No key |
| [YGOPRODeck](https://ygoprodeck.com/) | Yu-Gi-Oh! cards by set, with prices | No key |

Figures are entered by hand: no figure database offers a free API.

## Storage

Your library lives in two folders under the OS's app data directory (or next to the executable for portable builds):

```
data/
  games.json  music.json  movies.json  series.json
  anime.json  donghua.json
  manga.json  manhwa.json  manhua.json  comics_west.json  light_novels.json
  books.json  visual_novels.json
  board_games.json  figures.json  tcg_cards.json
  collections.json  artists.json  arcadeGames.json  gachaGames.json
  smartLists.json  playlists.json  tierLists.json
  settings.json  customOrders.json
  backups/1..5/          ← 5 rotating snapshots
cache/                   ← metadata searches and downloads, safe to delete
assets/
  <Library>/<Title>/<Kind>/<file>
  Games/A Hat in Time/Covers/A Hat in Time cover.png
```

Each library is its own JSON — editing one game only rewrites `games.json`, so corruption of one file leaves the rest intact. Each item's covers, DLC, editions, saves and screenshots live together in a folder named after it, with library and kind folders in the interface language, so browsing `assets/` in Explorer / Finder stays meaningful.

## Keyboard shortcuts

- **Ctrl+K** — global search across every library
- **Ctrl+F** — search inside the current library
- **Ctrl+Z / Ctrl+Shift+Z** (or **Ctrl+Y**) — undo / redo
- **Ctrl+H** — go to Home
- **F5** — reload data from disk
- **?** — full shortcut cheatsheet
- **Right-click** — quick actions on any card
- **Shift+click** — multi-select
- **Esc** — close modal / panel

Every shortcut can be changed or turned off in **Settings → Keyboard shortcuts**.

## Privacy

- **No accounts, no telemetry, no analytics.** Nothing is sent home.
- **Outbound requests only for what you use** — metadata lookups when you search, the update check against GitHub Releases at startup, and, while Omnio is open, a check every 15 minutes with AniList (and TMDb, if you added your key) for the next episode of the airing shows in your library. Checks you turn on yourself (wishlist prices, new chapters, Steam screenshots, Discord status) only run while they're on, and Discord is reached on your own computer, not online.
- **API keys** you paste into Settings → Integrations live in `data/settings.json` on your disk and are only used to sign that source's requests.
- **No third-party trackers** in the app or in the exported HTML site.

## Credits

- **Arcade → Grid mode** is a reimplementation of [doopu/1ccTracker](https://github.com/doopu/1ccTracker) — same visual language and per-cell flag vocabulary (1cc / no-miss / no-bomb / pacifist / all-clear / extra-clear), integrated into Omnio's data model.
- **Gacha → animated models** come from the fan projects that keep them: [Make Drama: MAD database](https://mad.altterisk.cc/), [Nikke-db](https://github.com/Nikke-db/Nikke-db.github.io) and [Ark-Models](https://github.com/isHarryh/Ark-Models), with Arknights' English skin names from [ArknightsGameData_YoStar](https://github.com/Kengxxiao/ArknightsGameData_YoStar). They play in the [Spine Runtimes](https://github.com/EsotericSoftware/spine-runtimes) under the [Spine Runtimes License](http://esotericsoftware.com/spine-runtimes-license).

## License

[MIT](LICENSE) — feel free to fork, modify and distribute.

---

<div align="center">

**If Omnio is useful to you, a ⭐ on the repo helps other people find it.**

</div>

- Bugs / feature requests → [issues](https://github.com/TonyMontania/Omnio/issues)
- Want to contribute? → [CONTRIBUTING.md](CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Security → [SECURITY.md](SECURITY.md)
- Full field-by-field reference → [`docs/FIELDS.md`](docs/FIELDS.md)
- Changelog → [CHANGELOG.md](CHANGELOG.md) · [releases page](https://github.com/TonyMontania/Omnio/releases)
