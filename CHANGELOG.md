# Changelog

All notable changes to Omnio are documented here. Format loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Each `## v<version>` section is the body of that tag's [GitHub Release](https://github.com/TonyMontania/Omnio/releases). Only user-visible changes land here — new features, fixes and behavior changes you'll actually notice while using the app.

## v0.6.2 — 2026-12-18

Fetch metadata grows into one place for every source of a library, with VGMdb and per-track credits for music. Gacha rosters and character pages now look like each game's own, with the materials to level every character, and achievements look like the platform they come from.

### Added

#### Fetch metadata

- **Every source in one panel.** SteamGridDB and PCGamingWiki now sit next to IGDB in Fetch metadata for games, and each opens a window to fill its part: covers, banners and logos from SteamGridDB, the save and settings folders from PCGamingWiki. They are still in the Images and Play & achievements tabs too.
- **Steam, achievements and speedrun.com for games.** The Steam window brings the Steam Deck and ProtonDB ratings and lists your new Steam screenshots to import. The achievements window imports or syncs them from Steam, Xbox, PlayStation or RetroAchievements. The speedrun.com window adds your personal bests and marks the ones you already have.
- **VGMdb for music.** VGMdb opens in a window of its own, already searching for the album. Open the album and press Use this album in Omnio: title, Japanese title, composers, release date, label, discs, the tracklist in English and the full-size cover come in. The credits VGMdb lists per track (composer, arranger, lyrics, vocals, instruments) show under each song, and the singer or composer becomes that song's artist.
- **More sources for manga and music.** Publishers in English and Spanish (MangaUpdates and Wikipedia) for manga, lyrics for every track (LRCLIB) and cover search across Apple Music, Deezer, Bandcamp and more stores (Music Hoarders) for music.
- **Results as a cover grid, best match first.** Sources that return pictures show their results as a grid, ranked by how well they match what you typed, with an Exact match badge. Each source now returns up to 40 results, and adding the year in parentheses, as in "Berserk (2016)", picks the right one.
- **Logos on every source,** so a long list of sources is quick to scan.
- **Errors that explain themselves.** When a source fails, Omnio says what happened, why and what to do, in your language: no connection, the source took too long, a key that was rejected or is missing, too many requests, the source having trouble, and more. The original message stays under Details.

#### Gacha

- **Cards that look like the game.** Every roster card follows its game: Arknights shows the class, rarity, elite phase, potential and level ring; Endfield its class, potential, element and level; Genshin Impact, Honkai: Star Rail, Wuthering Waves and Zenless Zone Zero the element (with the path or specialty), the constellation, eidolon, sequence or mindscape and the level band of each game. Long names wrap to two lines, and the card buttons appear when you hover over a card.
- **Character pages styled after the game.** The top of a character's page shows the official art, rarity, class and element icons, and the level, elite or ascension phase and duplicates, which you can change right there.
- **Change the card picture.** Pick any official outfit of an Arknights operator, or any picture of the gallery with Use as card image, and go back to the default whenever you like. A picture of your own can be dragged into place and zoomed in under Card image, and the card and the page keep that framing.
- **Materials for everything.** The Materials tab adds up what a character needs, split into ascension, level up and skills: talents in Genshin Impact, traces in Honkai: Star Rail, skills and forte in Wuthering Waves, promotion, skills and core skill in Zenless Zone Zero, elite promotions, skill levels and masteries in Arknights, and skills, talents and base skills in Endfield. Characters you already loaded refresh once to pick these up. Each list starts with the currency, follows the game's own inventory order and frames every item in its rarity colour.
- **A top bar like the other libraries.** Search (Ctrl+F), Filters (owned or missing, rarity, element and class), a gear with the sort order and what each card and the game's header show, and a menu with the game's actions.
- **More fields for each game.** Choose what the game card and its header show: pulls, player level, currency, tickets, pulls available, top pulls, average pity, 50/50 record, roster size, accounts and the last pull. The same choices are in Settings, Library fields.
- **Special tickets in the planner.** Each game's extra tickets (Acquaint Fates, Star Rail Passes, Boopons, Lustrous Tides, Arknights' ten-pull and Kernel permits, and more) can be counted, and you can add your own, such as event tickets, with how many pulls each is worth.

#### Achievements

- **Achievements look like their platform.** PlayStation trophies come in bronze, silver, gold and platinum with the per-grade counts and the game's trophy progress; Xbox shows gamerscore with its G; Steam shows earned out of total with a rarity bar per achievement and a glow on the rare ones; RetroAchievements shows points, RetroPoints and the achievement type.

#### Library and detail

- **Delete from the detail view.** The More actions menu of every library's detail view now has Delete, with the usual confirmation.
- **Web novels have a home.** Settings, Libraries and the empty Light Novels library say that web novels go there too, and the editor explains the Format choice.
- **Album artists as chips.** The Artist field of an album takes one artist per chip. Albums with many artists show the first two and a count on cards and in the detail header ("Keiichi Okabe, Keigo Hoashi +5"), with all of them on hover and as chips in the Overview.

### Fixed

- **Soundtracks keep their tracklist.** Albums of type OST hid the tracklist and label in the editor and lost the tracks, label and genres when saved.
- **Albums keep their number of discs.** It was only saved when the format was Physical or Both, so the tracklist of a digital multi-disc album stayed in one piece. The number of discs from MusicBrainz or VGMdb now comes in too.
- **The tracklist keeps its titles in a narrow window.** The title column could shrink to nothing; the table now scrolls sideways instead.
- **Cover downloads follow the proxy setting,** like every other request.
- **Arknights operators get the right rarity,** such as Pramanix the Prerita as a 6-star, and the right data when two operators share part of a name.
- **Gacha pictures always load.** Endfield skill, talent and material icons that were missing now show, and the banner table no longer cuts off the top rarity and spark columns. Arknights outfits missing from the usual image source load from a second one, and Endfield cards use the game's own half-body card art instead of a zoomed-in face.

### Help and feedback

- **Found a bug or have an idea?** Report bugs with a [bug report](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) and send suggestions with a [feature request](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), both on GitHub.

## v0.6.1 — 2026-12-13

A small patch release with two fixes.

### Fixed

- **The new libraries show up for everyone.** If you had ever turned a library on or off in Settings, or picked your libraries on the welcome screen, Light Novels, Board Games, Figures and Trading Cards stayed hidden, both from the sidebar and from Move to library. They now turn on once when you update; turn off any you don't want and it stays off. Donghua can also be turned off now while Anime is on.
- **Editing a label on a franchise map keeps the rest of the map.** Renaming an arrow could remove the map's cards, and editing a text label could remove its arrows. Double-clicking the map no longer zooms it either.

### Help and feedback

- **Found a bug or have an idea?** Report bugs with a [bug report](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) and send suggestions with a [feature request](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), both on GitHub.
- **Sorry for the sudden update.** 0.6.0 came out only a few hours ago, but these two bugs could hide your new libraries or wipe part of a franchise map, so they couldn't wait.

## v0.6.0 — 2026-12-13

Omnio 0.6.0 is the biggest release so far. It adds four libraries, a full Gacha section, Portuguese and French, achievements from four platforms, more than twenty new importers and a cleaner editor and Settings. The highlights come first; every other addition, change and fix follows, grouped by area.

### Highlights

- **Four new libraries.** Light Novels (also for web novels, which you can mark as such), Board Games, Figures and Trading Cards join the sidebar. Board games keep a log of every game night with its players and winner and fill in from BoardGameGeek. Figures track maker, line, scale, sculptor and preorders. Trading cards search Magic, Pokémon and Yu-Gi-Oh! by printing and add up what your collection is worth.
- **Gacha.** Pity per banner, your roster, character and weapon pages with skills, materials, stories and animated models, a pull planner, a calendar of banners and events, luck stats and your pull history imported from the game, for Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Arknights: Endfield, NIKKE and Make Drama: MAD.
- **Achievements from Steam, RetroAchievements, PlayStation and Xbox,** with the date of every unlock, split into the base game and each DLC. Link a game to its executable and Omnio also counts your play time.
- **Portuguese and French.** The whole interface is available in Brazilian Portuguese and French, besides English and Spanish.
- **A cleaner editor and Settings.** Every section of the editor is a card with its title and a short explanation, chips have square corners, Yes / No choices are one control, and you choose which fields each library shows. Every Settings page is grouped by topic, with one option per line beside its control.
- **Arcade, rebuilt.** Chart sheets like the ones players share, Touhou boards ready to add, runs filled in from Touhou replays, world records next to your best and a video for each run.
- **Bring your library from anywhere.** New importers for Kitsu, Shikimori, Playnite, GOG Galaxy, Plex, Jellyfin and Kodi, Calibre, Kobo and KOReader, Hardcover, Apple Music, Komga and Kavita, Mihon and Tachiyomi, BoardGameGeek, BG Stats, Yamtrack, Tonkatsu Box, Goodreads, Obsidian and Notion, and lists by username from MyAnimeList, AniList and VNDB.
- **Much faster with big libraries.** Cards are drawn a page at a time and pictures load as small copies, so a library of 1,500 games opens about ten times faster.

### Added

#### New libraries and collecting

- **Board Games library.** Players, play time, weight, designers and mechanics, a log of every game night with players and winner, what you paid, details from BoardGameGeek with your own token, and import from your BoardGameGeek collection or a BG Stats export.
- **Figures library.** Character, the work it comes from, maker, line, scale, height, sculptor and barcode, whether it's still boxed, preorders with their release date, and what you paid and spent in total.
- **Trading Cards library.** Search Magic (Scryfall), Pokémon TCG and Yu-Gi-Oh! (YGOPRODeck) by printing to fill set, number, rarity, type, illustrator, card text, image and market price. Track copies, foil, condition and language, update a card's price from its detail page, and see what your collection is worth.
- **Settings for the collection libraries.** Board Games, Figures and Trading Cards have their own card fields in Settings (title, status, details, rating, tags), sort by status and by value (price paid, or market value for cards), and Random can pick a board game you own but haven't played. The Excel / CSV importer reads their status, price paid, shop, copies, set and maker.
- **Light Novels library.** For light novels and web novels, tracked like manga: volumes, chapters, authors, publication status and rereads. AniList (searching only novels) and Kitsu fill them in, AniList auto-fill and MangaUpdates new-chapter checks work for them too, and importing from MyAnimeList or AniList brings your light novels here instead of leaving them out. They go to the manga list when exporting for MyAnimeList.
- **Light novel or web novel.** Each entry in Light Novels can be marked as one or the other; web novels say so on their card.
- **Physical game collection.** Games have a Physical copies list (Details, Ownership): one row per boxed copy, with its console, region (NTSC-U, PAL, NTSC-J…), format, what's included (sealed, complete in box, loose…) and the box's condition. Physical collection in the Games library's menu shows every copy shelf by shelf, one group per console. The field can be switched off in Library fields.
- **Physical volumes for manga, manhwa, manhua, comics and light novels.** Tap the volumes on your shelf or type ranges, add the edition's publisher and price, and see what's missing. A Physical volumes view lists every series with its gaps, like a shopping list.
- **Record value.** See what your records are worth on Discogs. Albums are linked to your Discogs collection and priced at the lowest copy for sale, with the total and Discogs' estimate for your whole collection.
- **PDF catalog.** Settings, Data can save your collection as a PDF: everything, what you own or only physical copies, for one library or list. Inventory layout lists the cover, format, condition, purchase date and price of each copy with totals at the end (handy for insurance); gallery layout shows the covers. Choose "Save as PDF" in the print dialog.

#### Games

- **Achievements from Steam and RetroAchievements.** Import a game's full achievement list from Steam, with names in your language, icons and how rare each one is. With your Steam or RetroAchievements account linked in Settings, Integrations, unlocks come in with their exact date and time. Achievements split into the base game and each DLC, and the game page shows them as a list, a grid of icons or compact lines. Hidden achievements stay covered until you unlock or tap them.
- **PlayStation trophies and Xbox achievements.** A game's list can also come from your PlayStation or Xbox account, with the date of every unlock: pick the game from your account under Play & achievements, Achievement list. Trophies show their grade (platinum, gold, silver, bronze) and rarity, and the list refreshes when you open the game. PlayStation uses the NPSSO token from your playstation.com session (Sony has no public API, so this one is unofficial and may stop working), Xbox a free OpenXBL key.
- **Play time from a game's executable.** Link a game to its .exe and Omnio counts the time while it's running. Omnio never launches the game.
- **Game editions and extra covers.** A game can have several editions, each with its own cover, keep extra covers besides the main one, and its DLC and expansions show with covers in a grid or a list.
- **Wishlist prices.** Mark a game as On my wishlist and, once a day while Omnio is open, it gets its best current price, its historical low and a link to the deal; you get a desktop notification when it drops. Prices come from CheapShark in US dollars, or from IsThereAnyDeal in your country's currency with its free key. The Home "Game deals" widget shows your wishlist first, and the notification can be turned off under Settings, Behavior.
- **Speedrun personal bests.** Add your speedrun.com username under Settings, Integrations, and a game's Play & achievements tab can import your personal bests for it: category, time, leaderboard place and date, each linking to the run. Update from speedrun.com swaps in newer times. Only the username is sent.
- **Steam Deck and ProtonDB, filled in for you.** A game with a Steam store link gets a Look up on Steam and ProtonDB button next to its compatibility fields: it sets Valve's Deck Verified category and the ProtonDB community tier in one go. Only the Steam app id is sent.
- **Steam screenshots in the game's gallery.** A game with a Steam store link gets a Bring in from Steam button in its screenshot gallery that copies in the screenshots Steam took of it (F12) that aren't there yet. It can also happen on its own when opening a game (Settings, Integrations). Desktop app only.
- **Import from Playnite.** Export your Playnite library with its Library Exporter Advanced add-on and pick the CSV: play time, completion status, your score, sources, platforms, genres, tags and favorites come along. Games already in your library start unticked.
- **Import from GOG Galaxy.** Reads the library GOG Galaxy 2 keeps on your computer, with every store you connected to it. A game bought on several stores comes in once, with its play time added up, your tags and rating, and a Steam store link when there is one. Desktop app only; nothing is sent anywhere.

#### Movies and series

- **Where to watch.** With a TMDb key set, movie and series pages show where each title streams, can be watched free, rented or bought, with a country picker that's remembered. Data from TMDb and JustWatch.
- **Trailers.** Movie and series pages have a Trailer button that opens the trailer on YouTube: the official one in your language with a TMDb key, or a YouTube search for it without one.
- **IMDb, Rotten Tomatoes and Metacritic scores.** With a free OMDb key in Integrations, movies and series show their critics' scores in the detail view, refreshed once a month.
- **Filmographies.** A movie's Related tab has a Filmography section for its director and lead cast: pick a person to see how many of their movies you've watched ("4 of 13 movies directed by Stanley Kubrick watched"), with the rest one click away from being added. It needs a TMDb key; without one it shows the other movies in your library that credit that person.
- **Whole TMDb collections.** A movie's Related tab shows every film in its TMDb collection, how many you have, and adds the missing ones with a click.
- **Ratings chart for seasons and episodes.** A series' Seasons tab shows a bar per season and a grid of your episode ratings. A season without its own rating uses the average of its rated episodes. Anime and donghua get the episode grid in their Episodes tab. Both can be hidden in Library fields.
- **Series air dates without a TMDb key.** Series you're watching get their next episode from TVmaze when there's no TMDb key, so the countdown, the weekly schedule and new-episode notifications work out of the box.
- **Cinema tickets in the viewing log.** A movie viewing marked Theater / cinema also takes the screen (IMAX, 3D, Dolby Cinema, 4DX…), your seat and the ticket price. The viewing log shows on the movie's page in a Watch log tab next to its rewatches.
- **Sync from Plex, Jellyfin or Kodi.** Reads which movies and series you watched on your own media server: movies are marked as watched with their date and rating, series get the episodes you saw, and titles you don't have yet can be added. Nothing changes on the server, and you choose what to apply.

#### Anime, manga and comics

- **Openings and endings.** Anime and donghua pages have an Openings & endings tab listing each theme with its song, artists and episodes, from AnimeThemes. Any of them can be watched right there; the videos stream from their site and nothing is saved.
- **Franchise watch order for anime and donghua.** The Related tab lists every season, movie, OVA and special of the franchise in release order, built from AniList. Entries you have open their page or show as watched, the rest can be added with one click, and OVAs and specials can be hidden.
- **Same-studio works and studio averages.** The Related tab of anime and donghua shows the other entries in your library from the same studio, with the studio's average rating. In Stats, Top studios shows each studio's average, and a Best-rated studios list ranks studios with at least two rated entries.
- **Bangumi as a metadata source.** Anime, donghua, manga, manhwa, manhua and light novels can fetch their details from Bangumi (bgm.tv), the most complete catalogue for donghua, manhua and Chinese novels. No key needed; search with the Chinese or Japanese name.
- **Shikimori as a metadata source and list import.** The same libraries can fill in from Shikimori, free and with no key, with Russian names alongside romaji and English. Your public Shikimori list can be imported by username, with statuses, scores, progress, rewatches and notes.
- **New chapters from MangaUpdates.** Manga, manhwa and manhua you're reading show how many chapters are out past the one you're on, the detail view shows the latest chapter with a link to its releases, and the new-episode notification setting covers new chapters too.
- **Who publishes a series in English and in Spanish.** Look up fills the English publishers from MangaUpdates and each Spanish-speaking country's edition from Wikipedia in Spanish, and you can add or fix them by hand. They show on the series page.
- **Metron for Western Comics.** With a free Metron account: title, description, cover, issues, status, genres, writers, artists and publisher. The series is linked by its Metron ID.
- **Weekly pull list for Western Comics.** The new issues out each Wednesday for the series you follow through Metron, week by week, with covers. Copy it as a shopping list.
- **Reading orders for comic events and story arcs.** Bring an arc's issues in order from Metron or paste your own list, tick each issue off as you read, and see the next one.
- **Airing shows keep their totals current.** The regular check on anime, donghua and series you follow also raises the episode total when a season grows, and fills in the end date when an anime finishes.
- **Import from Kitsu.** Your public Kitsu library comes over by username, anime and manga, with covers, statuses, scores, progress, dates, rewatches and notes. Manhwa, manhua and novels go to their own libraries.
- **Import a MyAnimeList or AniList list by username.** Both its anime and manga lists come in, with status, score, progress, notes and covers (and dates from AniList). Manga from Korea and China land in Manhwa and Manhua.
- **Import from Komga or Kavita** with the server's address and an API key: each series goes to Manga, Manhwa, Manhua or Western Comics by its server library, with authors, genres, publisher, status and the books you read.
- **Import a Mihon or Tachiyomi backup (.tachibk).** Your library comes over with its categories as tags, authors, genres, covers, how far you read, and the score and dates of a linked tracker.

#### Books

- **Series tab.** Books in a series list the whole saga in volume order, with each book's status and any volume numbers not in your library. Books can also be sorted by series.
- **Reading sessions.** Log the day, the minutes and, if you like, the pages. Books show your total time and pages an hour, and a Reading log in Books brings together the last 30 days, each month and each book.
- **Sync from a Kobo or KOReader.** Reading status and progress, time spent reading and highlights, without changing anything on the device. Books already in your library move forward and the rest can be added.
- **Import your Calibre library.** Authors, series and number, tags, rating, description, ISBN, formats and covers, copied into Omnio so the library stays portable. The Calibre library is only read, never changed.
- **Google Books as a source,** with more editions in Spanish and other languages: title, authors, publisher, description, year, pages, ISBN, genres and the largest cover available. A free key is optional.
- **Hardcover as a source and importer.** Series, translator, genres and cover, and your Hardcover library with status, rating, dates, review and private notes. Uses a personal read-only token.
- **Goodreads import of its own.** Each book comes with its status, rating, dates, review, private notes, publisher, format, pages and year; your shelves become tags and the series in a title becomes the book's saga and number.

#### Music

- **Import your Apple Music library,** from the Library.xml the Music app or iTunes exports or from Apple's data request. Songs are grouped into albums with their tracklist, year, genres and album rating.
- **Recognize by sound in the music folder scan.** Albums in folders with unclear names are identified by how their songs sound (AcoustID), fixing their artist, title and year before importing. Uses a free AcoustID key.
- **iTunes as a source.** Album covers at up to 3000 px, with no key, also filling title, artist, year, label and genre.
- **Sync plays from ListenBrainz** with just your username: your most played albums for a period are matched to your Music library, marked as listened and noted with their play count.
- **Upcoming concerts** of the artists in your Music library, month by month, in your country or anywhere, with a link to the tickets. Uses a free Ticketmaster key.
- **Concerts with the real setlist.** With a free setlist.fm key, an artist's concert log finds the show by its date and fills in the venue, city and the songs played, encores included.
- **Artist profiles from MusicBrainz, Wikidata and Wikipedia,** filled in with one click.
- **EPs on a band's timeline,** and **music discs:** the number of discs sits with the song list and splits songs by disc, digital releases included.

#### Visual novels

- **Routes tab.** Draws the routes and endings you track: the common route, each route and its endings, with the ones you've seen filled in. Click an ending there to mark it seen.
- **Translations by language.** Official release, fan translation or machine translation, complete or partial, out or announced. Check them on VNDB from the visual novel's page, and check again whenever you like.

#### Arcade

- **The 1cc grid looks like the chart sheets players share,** with a legend, switches for no-bomb, no-miss and other conditions, a choice of order, cells a game doesn't have, colours for cells, and the chart saved as an image. Touhou boards are ready to add.
- **Covers, banners and a cards view.** Arcade games get a cover, a banner and a cards view like Games, are grouped by franchise and open a details dialog. The sidebar counts Arcade games.
- **Runs from Touhou replays.** Pick the .rpy file and the score, character, difficulty, date and clear fill in by themselves. Works with Embodiment of Scarlet Devil, Imperishable Night, Phantasmagoria of Flower View and every main game from Mountain of Faith on.
- **World records for Touhou.** A World records tab shows the verified score record for each character and difficulty, with the player, the date and a link to the video, next to your best. Records come from maribelhearn.com.
- **A video for each run.** Paste a YouTube or any other link when you log a run, or add it later from the runs table or the grid cell.

#### Gacha

- **Games and accounts.** Each game opens with a header in its own colour and art, your total pulls, top pulls, average pity and 50/50 record, and tabs for Banners, Roster, Planner, Calendar and Stats. Gacha opens on your games as a grid of covers. If you play on more than one server, add an account for each, with its id and friend code; every account keeps its own pulls, roster and plan.
- **Each game's banners and rules as the game has them,** from Arknights' Kernel and limited headhunting to Endfield's Arsenal issues, NIKKE's limit breaks and Cores and Zenless Zone Zero's ranks. Banners without pity count the mileage toward the featured character instead. Games without weapons have no weapons anywhere.
- **Pity counters** drawn as a ring with the soft pity mark, with the 50/50 guarantee, the spark and banners whose pity restarts each run, plus a log of your top pulls.
- **Stars with shards, skill levels and player level.** Make Drama partners climb from their rarity up to 5★ with their own Memories, showing what the next star and the top take, and any game can grow its characters this way (as in Blue Archive). Skills have a level within each game's range, editable per game, with passives left out and lower tops where the game has them (Make Drama's Burst stops at 5). Each account keeps its player level (Adventure Rank, Trailblaze Level…), up to the game's cap or with no cap where the game has none.
- **Stats.** Total pulls and what they come to in the game's currency, where your top pulls landed on the pity scale and pulls per month, with a timeline of every top pull where each can keep a note and a screenshot. Save the summary as an image or copy it.
- **Roster.** Every character and weapon with its art, copies and duplicate level, filled in from your pulls, with portraits from each game's wiki. Genshin Impact, Honkai: Star Rail and Zenless Zone Zero load the characters on your in-game showcase from your UID. Names come from the game's own list, and characters with more than one version let you pick which one.
- **Character and weapon pages** with tabs for the summary, skills, talents, duplicates, materials and story, the banners that featured them and their birthday. Arknights pages show modules and potentials. Weapon pages show their passive, refinements and story.
- **Gallery and animated models.** Splash art, outfits and skins, promotion art, character sheets and animations from the game's wiki. Make Drama, NIKKE and Arknights characters play their animated models, which zoom and can be dragged around. Everything is saved on your computer as it loads, so pages work offline.
- **Wishlist, pull planner and calendar.** Mark the characters you want; enter your currency and tickets to see how many pulls you have against each banner; follow banners, events and challenges with their art and time left, filled in by themselves for most games and by hand for any. Birthdays show on the calendar and on Home.
- **Import your pull history** from Genshin Impact, Honkai: Star Rail, Zenless Zone Zero and Wuthering Waves using the link the game opens, which Omnio finds on your PC by itself, or from a UIGF or SRGF file. Later imports only add the new pulls.
- **Several wikis per game.** Portraits are looked up on each in order; the wiki field takes the address of any of its pages and works with wikis outside Fandom and wiki.gg.

#### Home, search and views

- **Tier lists.** Rank the titles of a library (or of all of them) into rows, S to D by default with names and colours you can change. Drag titles into place, or let "Fill from ratings" place the rated ones. Save the result as a PNG or copy it.
- **Compare two titles.** Select two titles and press Compare to see them side by side, with the genres and tags they share highlighted.
- **Split view.** A title can open in a pane on the right while the library stays on the left (Settings, Appearance).
- **Up next, one click away.** Each card in Continue where you left off has a check button that marks the next episode, chapter or page as done without opening the title.
- **New Home widgets.** Waiting for release, Game deals, Character birthdays (now with visual novel characters), Recently added and more.
- **Getting started guide.** New libraries get a short list of first steps at the top of Home that tick themselves off as you do them.
- **Commands in Ctrl+K.** The search palette also runs commands by name: any importer, the maintenance tools, every view and library, adding an item and quick settings. Type `>` to list them all.
- **Empty libraries point the way,** showing the importers that fit each one.
- **Move through a library with the keyboard.** Arrow keys move between titles, Enter opens one, Space selects it and the Menu key opens its menu.
- **Drag to reorder** playlists, your own statuses and custom fields.
- **Covers from a web page.** Copy an image or its address in your browser and paste it with Ctrl+V on a cover or banner slot in the editor.
- **Pick what to keep when fetched metadata differs.** Metadata sources show every field they bring, and you choose field by field before anything changes.

#### Import, export and backups

- **Import from Yamtrack and Tonkatsu Box,** with status, rating, notes, dates, progress and cover for every title.
- **Import from Obsidian and Notion pages.** The Excel / CSV importer reads a folder of Markdown notes; each note becomes a title and its properties become columns you can map.
- **Encrypted backups.** Export your backup locked with a password (AES-256), safe to keep in Dropbox, Drive or a USB stick.
- **Markdown and Obsidian export.** One note per title, in a folder per library, with its properties, cover, review, notes and links to related titles.
- **Export to Letterboxd and Goodreads** as their import CSVs, with ratings, dates, tags and reviews.
- **RSS feed of what you finish,** saved with the HTML site export.
- **Share an image** of a single title, a month of finished titles or your top 10 by library and year, as a PNG or to the clipboard.

#### Settings, look and accessibility

- **Choose which fields each library shows.** Hidden fields leave the editor and the detail page, and tabs left empty go away.
- **Your own statuses per library,** like "Replaying" or "Waiting for the sequel", that count as one of the library's statuses so stats, Kanban and progress keep working.
- **Rating scale per library:** 5 stars with halves, 5 whole stars, 1 to 10 or 1 to 100. Ratings are stored the same way underneath, so switching loses nothing.
- **Sort and view per library,** and a **start page of your choice,** including a specific library, Calendar, Stats, Playlists, Arcade or Gacha.
- **Quick add fills in the details** from AniList, Open Library, TMDb or IGDB when a result has exactly that title, without replacing anything you typed.
- **Blur adult covers** and **hide spoilers** of episodes and chapters you haven't reached yet.
- **Custom CSS, any accent color, text and interface size** from 90% to 140%, **first day of the week and date format.**
- **Card size slider** for grid cards.
- **Accessibility.** A More contrast option, dialogs announced and keeping the keyboard focus, labelled form fields and buttons, messages read out and a Skip to content link.
- **Game controller support,** with the d-pad or stick to move, A to select and B to go back.
- **Portuguese and French** for the whole interface.

#### Desktop

- **Discord Rich Presence.** Your Discord profile can show the game you're playing, or also the title you have open. Titles marked 18+ are never shown. Off by default.
- **PIN lock** when Omnio opens and after a while without use, with Ctrl+L to lock right away.
- **Start with Windows,** in a window or minimized.
- **System tray and a shortcut for Quick add** that brings Omnio up from any other app.

### Changed

- **The editor shows each section as a card** with its title and a short explanation, like the Settings pages.
- **Squared chips and segmented Yes / No in the editors.** Chips have square corners and the regular font, with a remove button that turns red on hover; Yes / No choices are one segmented control, and platform suggestions have a dashed edge.
- **Arcade and Gacha sit with the other libraries,** in alphabetical order, in the sidebar and in Settings, Libraries.
- **Clearer Settings.** Every page is grouped into cards by topic, with each option on one line beside its control. Every service shows whether it's ready or still needs a key, keys stay hidden until you choose to show them, and the importers are sorted by library.
- **Grids load and scroll faster with big covers.** Cards, Home widgets and lists show a small copy of each picture; the full picture still opens in the detail and the viewer.
- **Large libraries open much faster.** Cards are drawn a page at a time as you scroll.
- **Downloads Omnio keeps to save time** live in a cache folder of their own, so restoring a backup no longer copies them.
- **One folder per item.** Each item's covers, DLC, editions, saves and other files live together in a folder named after it, in the interface language.
- **Pictures zoom in the full-size viewer** with the wheel, a double click or the buttons.
- **Editor tabs are named after what they hold:** Songs, Episodes, Chapters, Play & achievements and so on.
- **Drag and drop takes any file on desktop,** and the Add buttons for saves and screenshots open the system file picker.
- **Checkboxes, switches and every button follow the app's theme,** and line icons replace the remaining text symbols.

### Fixed

- **Long names in an artist's member timeline** are no longer cut off; the name column fits the longest one.
- **Importing an Excel / CSV file into Visual Novels** no longer leaves the status column out.
- **"Save as template", "Unlink" and "Clear all"** use the app's button style instead of the system's grey one.
- **Editor tabs with no fields for a library** are hidden.
- **Long library names in the sidebar** ("Cartas Coleccionables", "Quadrinhos ocidentais", "Cartes à collectionner") are no longer cut off.
- **Status tabs that don't fit in the top bar** fade at the edge so you can tell there are more, scroll with the mouse wheel, and get more room on narrow windows.
- **Lists and the release calendar** show their counters in your language, and the empty calendar explains itself in plain words instead of field names.
- **The Visual Novels editor** calls its status card Play status instead of Reading status.
- **Edit and Done buttons** in Arcade, Home, artist pages and franchise notes use the same line icons as the rest of the app.
- **Maintenance knows the new libraries.** Audit incomplete items checks Visual Novels and the status of board games, figures and trading cards; the image upload guide covers Visual Novels, Light Novels, Board Games, Figures, Trading Cards, Arcade and Gacha; and About and the welcome screen list every library.
- **Edit game no longer shows weapon duplicates** for games without weapons, such as Arknights, NIKKE and Make Drama.
- **Import and export buttons in Settings** no longer cut off long names.
- **Covers and pictures** no longer break after switching languages a few times in a row.
- **Dragging in the desktop app on Windows** works for reordering cards, moving a card to another library and arranging Home widgets.
- **Gacha pictures:** skill, potential and material icons no longer show broken, Arknights pictures come from a source that keeps up with new operators, Make Drama portraits come from the game's fan database, animated models play again with their backgrounds lined up, recent Arknights operators show their details, and picture controls no longer sit under the window buttons.
- **Smaller fixes:** checkbox labels in Settings read as normal text; the editor preview shows the right status for books and visual novels; long libraries no longer stop loading partway through; hidden fields no longer count as incomplete in the missing-fields check; Arcade logos from SteamGridDB show in the tables; metadata errors show the site's exact answer; filling a song list with the main artist keeps the artists already there; DLC covers keep their shape in the grid.

### Help and feedback

- **Portuguese and French are new.** If you spot a mistake in either translation, any help fixing it is more than welcome: open an [issue](https://github.com/TonyMontania/Omnio/issues) or send a pull request.
- **Found a bug or have an idea?** Report bugs with a [bug report](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) and send suggestions with a [feature request](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), both on GitHub.

## v0.5.8 — 2026-10-27

### Added

- **Omnio in Spanish.** Settings → Appearance → Language switches the whole interface between English and Spanish. Libraries are listed alphabetically in the language you pick and dates follow its format. Omnio reloads once when you switch.
- **Updates install themselves.** When a new version is out, Omnio downloads the build that matches how you installed it, checks it against the SHA-256 that GitHub publishes for every file, installs it and opens again — Windows installer, MSI, portable ZIP, macOS app, AppImage, `.deb` and `.rpm`. A download that doesn't match is deleted and never installed. This works from 0.5.8 onward, so the update to 0.5.8 itself still goes through the previous flow.
- **Next episode for airing shows.** Anime and donghua cards show the next episode and how long until it airs, from AniList. The release calendar lists exact next episodes too, from AniList for anime and from TMDb for series (with your TMDb key).
- **Desktop notifications for new episodes** of the anime, donghua and series you're watching, while Omnio is open. Turn them on in Settings → Behavior.
- **Browse the season on AniList** from the This season board and add shows straight from there.
- **Import a public VNDB list** into Visual Novels. Statuses come from your VNDB labels and votes become star ratings; visual novels you already have are matched by VNDB id or title and only get your status, rating and dates.
- **Settings file.** Settings → Data → Import & share exports your theme, Home layout, card fields, shortcuts, templates, custom fields, tag tree and smart lists to a file you can import on another computer. API keys are left out unless you ask for them.
- **Artist photos and banners from Deezer and TheAudioDB.** "Search online" in the artist editor shows the images both sites have and saves the one you pick with your library.
- **New Home widgets:** Recently added, Pinned (right-click any card → Pin to Home) and Recent 1cc clears from Arcade. Every widget can be limited to the libraries you choose, and the Add widget menu shows a small drawing of each one. Home also opens with a short greeting about something in your library.
- **Time invested per library** at the top of Statistics.
- **Score progression chart** for each Arcade game.
- **App-styled title bar** on Windows and Linux: minimize, maximize and close sit in Omnio's top bar instead of the system frame.
- **AppImage delta updates.** The AppImage carries its update information and each release publishes a `.zsync` file, so AppImageUpdate and Gear Lever can update it.

### Changed

- **New look across the app.** Every library has a one-row top bar with search, status filters, view options and actions; cards are cover-first with a status dot; every detail page — including artists and Arcade games — opens with a banner, the cover, quick stats and tabs. The item editor is tabbed with a live preview of the card and the detail page, and **Ctrl+S** saves from any tab. Home, Release calendar, Playlists, Statistics, Random, Quick add, Search, Settings, This season, Kanban, Diary, Timeline, dialogs and smart lists follow the same design.
- **Line icons instead of emoji** everywhere in the interface.
- **Group covers show the whole logo.** Wide or tall logos stay centered with a margin over a soft blurred backdrop instead of being cropped; square covers with their own background fill the tile.
- **HowLongToBeat removed.** Its lookup, importer, editor field and sort options are gone, and the HowLongToBeat times stored on your games are removed.

### Fixed

- **Open folder and Show in folder open the right folder on Windows.** They used to open Documents instead of the folder you asked for.
- **The scrollbar shows in compact density.**
- **The top edge of the card hover outline** was cut off.
- **Track and episode numbers no longer get cut off** in tracklists and episode lists; the number column grows with the number of digits.
- **Cleaning orphan assets keeps artist and group images.**
- **The editor's preview shows readable values** — "Owned", "Original", "T (Teen)" — instead of the stored ones.
- **The welcome screen explains where your data lives** for every install type.

## v0.5.7 — 2026-10-05

### Fixed

- **AppImage opens on every launcher.** The AppImage shipped with folders and launch scripts that only the build user could read or run, so firejail-based launchers and the AppImage catalog stopped with `Permission denied`. Every file and folder inside it is now readable, the launchers are executable, and each release is checked for this before it's published.
- **Installed builds keep your library in the right place.** The Windows installer, MSI, macOS app, AppImage, `.deb` and `.rpm` used to store `data/` and `assets/` next to the program itself — a folder that is read-only on several platforms or replaced on every update. They now use the system's app-data folder (`%APPDATA%\com.omnio.app` on Windows, `~/Library/Application Support/com.omnio.app` on macOS, `~/.local/share/com.omnio.app` on Linux). An existing library is moved there automatically the first time you open 0.5.7. The portable ZIP still keeps everything next to `omnio.exe`.
- **MusicBrainz now fills in producers.** Most albums credit producers per track rather than on the album itself, so the field almost always came back empty. Album-wide producers are listed first, followed by per-track producers ordered by how many tracks they produced.
- **Scrollbars use the app's style everywhere.** Most views were falling back to the plain system scrollbar.
- **Anime and Donghua match the other libraries.** The "This season" button made the top bar taller, pushing the whole page down a few pixels.
- **Visual Novels moved to Enabled libraries** in Settings, next to the other libraries, instead of sitting under Extras.

### Changed

- **"Airs on" fills itself from "Aired from".** Setting the first air date of an anime or donghua picks the matching weekday, so the show lands in the right column of This season without choosing the day by hand. Shows already in your library that have an air date but no weekday now appear there too. You can still change the day manually.
- **Library toolbar reorganized.** Search, view controls (smart list, grouping, sort, filters) and actions (delete, export) now sit in clear groups, and every control has the same height.
- **Top-bar buttons share one size** across all libraries.
- **Home widgets fill their whole row.** Card widgets — Continue where you left off, Currently, Recently rated, Currently airing, Finished this week, Top of the year — show only complete rows, sized to the space they have at medium or full width, so there are no half-empty rows.
- **VGMdb removed from the list of metadata sources.** Its public API has been offline, so it is no longer advertised as available.

## v0.5.6 — 2026-09-29

### Added

- **Home board rebuilt with new widgets.** The dashboard is now cover-forward and dense:
  - **Currently — hero mode.** The top in-progress item shows as a big card with the cover, a blurred-cover backdrop, status pill, and progress meta ("Episode 5 of 12", "12.4h played"). Everything else in progress follows below as regular cards.
  - **Continue where you left off.** One card per in-progress series / anime / manga / book, showing the concrete next unit — Episode 6, Chapter 42, Page 187. Skips items already at the total.
  - **This week (airing).** 7-column grid of anime, donghua and series airing each weekday, with today highlighted. Replaces the old flat "Currently airing" list in the default layout.
  - **Pick from your backlog.** Random shuffle of 2–5 items sitting in a backlog / plan-to status, with a ↻ reshuffle button. Breaks decision paralysis without shaming.
  - **Random from favorites.** Same shuffle mechanic but scoped to ★5 items — rediscovery of stuff you loved.
  - **Rating spread.** Horizontal bar chart of how many items you rated at each star level.
  - **Finished this week.** Items you marked completed in the last 7 days, with a "Today / Yesterday / 3d ago" badge on the cover.
  - **Top of the year (so far).** ★4+ items you finished in the current calendar year. Hides itself when the list is empty.
  - **Genre spotlight.** Your top 5 genres by count, each with a mini cover strip of representative items.
- **Quick add popover.** Moved out of the Home widgets and into a permanent button in the sidebar footer — pick a library, type a title, hit Enter. Works from any view.
- **EXIF stripped from uploaded covers.** JPEG, PNG and WebP covers you drop into the editor now have EXIF, XMP and ICC metadata removed before landing on disk. Pixel quality is preserved (no re-encoding). If you later export or share a cover, no GPS coordinates, camera make or serial number travel with it.

### Changed

- **Home widget frames redesigned.** Cards now use a subtle top-down gradient, a stronger shadow, and an accent bar next to each title. Hover tints the border. Big numbers tiles got a bolder look — 40px value, accent gradient background, hover lift.
- **Fixed Big numbers "stretch" bug.** When the widget was set to medium next to another medium, its four tiles used to stretch into ugly wide bars. It now wraps into a 2×2 grid at medium and stays as 4 across at large.
- **"Libraries (rich portals)" widget removed** from the default layout. The sidebar already lists your libraries with counts, and the widget was mostly duplicated real estate.
- **Global scrollbar redesigned.** Thumb picks up an accent tint on hover; track is transparent with a hairline separator. Consistent across library, sidebar, modals and Home.
- **README install docs updated.** macOS Sequoia 15 doesn't accept the classic right-click Open bypass for unsigned apps anymore — the guide now points at `xattr -cr /Applications/Omnio.app`. AppImage FUSE requirement is spelled out ("`sudo apt install libfuse2` on Ubuntu 22.04+", plus the `--appimage-extract-and-run` fallback). Portable ZIP warning about WebView2 is now unmissable.

### Security

- **DevTools blocked in release builds.** F12, Ctrl+Shift+I / J / C / K, Ctrl+U, Ctrl+P and right-click on non-input elements no longer open developer tooling or the save-as-page menu in the packaged app. Dev builds are unaffected.
- **API keys and tokens no longer appear in error logs.** Query-string params matching `api_key`, `client_secret`, `token`, `authorization`, `password`, `secret` and friends are redacted to `***` before any failing-URL diagnostic hits stderr. Applies to every metadata fetcher and to plugin HTTP calls.

## v0.5.5 — 2026-09-26

### Added

- **Franchise graph diagrams.** New free-canvas view mode per franchise — draw the branches of a series (Zelda-style forks, prequels/sequels/side-stories, alternate timelines) as nodes and edges on an interactive canvas. Six node shapes (rect, rounded, pill, circle, diamond, plain text) and four edge routings (bezier, straight, step, smoothstep), plus arrow markers. Sits alongside the existing "by year" and "by sections" franchise modes; each franchise remembers its own preferred mode. A read-only preview also renders inside the detail modal's franchise strip.
- **MusicBrainz edition picker.** The music fetcher now runs in two steps: first pick the release group (the album as an abstract work), then pick the specific edition — a given pressing, region, format or reissue. Previously it silently grabbed the first release in the group. Edition-specific label, catalog number, release date and Cover Art Archive cover come through now.
- **Steam Deck compatibility on the card.** Games with a Deck compat set (Verified / Playable / Unsupported) get a chip on the card. Toggleable in **Settings → Cards → Games → Steam Deck Compatibility**.

### Changed

- **Game editor: every tab now reflects what it holds.** Fields that had piled up in one or two tabs are now grouped by intent:
  - **Overview** — rating, completion date, notes
  - **Identity** — devs, publishers, platforms, release date, copy type, alt titles, genres, source + age rating, original work, franchise, plus a new **Ownership** block (store links, purchase log, Steam Deck + ProtonDB compat)
  - **Progress** — status, time played, HowLongToBeat, achievements (unlocked/total + list), PCGW save paths, save files, playthroughs
  - **Media** — cover, banner, logo, screenshots gallery
  - **Related** — DLC, addons, bundle contents, related games, recommendations
  - **Notes** — review + spoiler toggle
- **Library view selector is now a compact dropdown.** The row of six buttons (List / Grid / Compact / Kanban / Timeline / Diary) was taking up too much of the topbar. Replaced by a single trigger showing the current view; the menu lists all options with a one-line hint each.
- **Ownership block: cleaner empty state.** Store links, purchase log, and platform compat sit under one section with less redundant help text. Steam Deck compat switched from pills to a select so it lines up with ProtonDB.

## v0.5.4 — 2026-09-21

### Added

- **On this day widget.** New Home widget that surfaces items you finished on today's month + day in previous years, grouped by "N year(s) ago". Hides itself completely on days with nothing to show.
- **Drag & drop widget reordering.** Grab any widget on the Home layout editor and drop it into a new slot. The ↑ / ↓ buttons stay for keyboard users.
- **Cross-library genre heatmap.** Matrix of the top genres across every library, with cell intensity scaled by count. One-off genres are filtered out; hover a cell for the exact number.
- **Added vs finished chart.** Two bars per month over the last 6 / 12 / 24 / 36 months — items you added versus items you finished. Optional library scope picker.
- **HowLongToBeat fetcher for Games.** Fills main story / main + extras / completionist hours from howlongtobeat.com — feeds the "Shortest to beat" backlog sort.
- **Last.fm sync via API.** Second Last.fm importer alongside the existing CSV path. Set your API key + username in **Settings → Integrations** and pull your top-scrobbled albums for any period. Accepted matches mark the album as listened and add a note to its history log with playcount + date.
- **Per-episode events in the calendar export.** Toggle in the Release calendar header — when on, every upcoming episode of a currently-airing show gets its own event in the exported `.ics` (capped at 60 events / 1 year of projection).
- **Book ISBN quick-lookup.** New Lookup button next to the ISBN field in the Book editor. Cleans the value, hits OpenLibrary, fills title, authors, publisher, page count, release date, description and cover. Your rating, reading status, notes and log are left alone.
- **Local music folder scanner.** Point at your music root under **Settings → Data → Import** and Omnio walks the tree and returns one row per detected album folder. Recognizes both nested (`Artist/Album/track.mp3`) and flat (`Artist - Album/track.mp3`) layouts, every common year format (`Album (2015)`, `[2015] Album`, `2015 - Album`, `Album - 2015`, and more), multi-disc rollups (`CD1` / `Disc 2` / `Vol. 3`), grouping folders (`Discography`, `Studio Albums`, `Live`, `EPs`, `Singles`, `Compilations`, `Soundtracks`, …) and 18 audio formats. Cover art picks any `cover` / `folder` / `front` / `artwork` file, falling back to any image in the folder. Nothing lands in the library until you click Import.
- **Auto-tag suggestions from metadata fetchers.** Fetchers now surface source-specific themes as clickable chips below the tag editor. Jikan (MAL) sends themes + explicit genres, AniList sends its top community-ranked tags, IGDB sends player perspectives + game modes + top keywords, TMDb sends keywords. One click accepts a chip, ✕ dismisses it, or use Accept all / Dismiss all for the batch.
- **History log: kind picker + Nth-time counter.** Every history tab (Reread / Rewatch / Play / Listen) now records what kind of entry each row is — Rewatched, Started, Finished, Dropped, or Note. Each completion entry gets a "Nth time" chip so you can see at a glance whether a row is your third read-through or a first-time finish. Verbs adapt per category ("Started watching" / "Started reading" / "First heard").

### Changed

- **"Remember sort per library" respects your choice at startup.** The setting only kicked in on subsequent category switches — the first-visited category always opened at "Most recent". Boot now reads and restores your last sort before rendering.
- **Unchecking a plugin in Settings no longer removes the toggle itself.** Split "unlocked" (you discovered the unlock code) from "hidden from sidebar" (a per-session preference). Un-checking now hides the plugin but keeps the row in Settings so you can bring it back with one click.
- **Watched episodes stay readable.** Dropped the strike-through on watched episode titles — combined with the dim color it made them illegible. The ✓ column already signals watched state clearly.
- **Detail views: neutral genre pills.** All detail modals now render genres as the same neutral chip family instead of accent-tinted pills, matching the visual language across libraries.
- **Music tracklist favourite column.** ★ still marks favourite tracks, inline before the track name — cleaner alignment.
- **Books description textarea taller.** Bumped from 3 rows to 8 so long synopses stay visible without a tiny scroll box.
- **Books Progress tab layout fixed.** The Progress section no longer collides with the tab bar.

### Fixed

- **Artist member editor: status select overlapping the name field.** Now sized properly so the member name input gets its full space back.
- **Home widgets that self-hide no longer leave an empty card.** Widgets that decide they have nothing to show now hide their frame entirely outside edit mode.
- **HowLongToBeat, Last.fm sync and the music folder scanner now actually reach the backend.** Fixes a plumbing issue where the calls were arriving empty.

## v0.5.3 — 2026-09-18

### Added

- **Kanban view — universal across every library.** New layout mode in the view toggle row. Columns are the category's status enum (`backlog / playing / completed / …` for games, `plan_to_watch / watching / completed / …` for anime); cards are draggable between columns and dropping applies the matching status patch. Music and Movies work too — their `consumed` boolean maps to a two-column layout.
- **Timeline view.** Horizontal scroll of items grouped by release year — covers pinned under each year label with a hairline axis. Items missing a year land in a footer hint so you can find and fill them.
- **Diary view.** Chronological log of entries dated by `finishedAt` (or `createdAt` as fallback), grouped by month. Each entry shows the day, weekday, cover, title, a "Finished" vs "Added" badge, rating and a snippet of the review or notes if there is one. Read-only.
- **Group by (toolbar dropdown).** Group the classic Grid / List / Compact renders into collapsible sections by year, decade, status or half-star rating. Missing values land in an "Unknown" bucket at the end.
- **Big numbers widget.** Row of scrapbook-style tiles at the top of the dashboard — total items, finished this year, hours logged (playtime + runtime + episodes × episode duration + VN hours) and count of items rated ★4 or higher. No deltas, no comparisons.
- **Currently airing widget.** Filters anime, donghua and series that are actually on air this season, distinct from "upcoming" (future releases).
- **Upcoming this week widget.** Companion to the existing 30-day upcoming widget with a tighter 7-day horizon.
- **Quick add widget.** Inline single-row form (category + title + Add) that drops a stub item straight into the chosen library — faster path when you just want to remember something exists.
- **Cover carousel widget.** Auto-scrolling marquee of covers from your library; pauses on hover, respects `prefers-reduced-motion`, click a cover to open the item.
- **"In progress" widget now covers Visual Novels** alongside every other category.
- **Smart lists — saved filter presets, per library or across every library.** New "Manage" button next to the smart list dropdown. Create as many lists as you like, name them, pick a scope (a specific library or "all") and stack rules from a fixed vocabulary — favorite yes/no, rating floor and ceiling, has-tag, status is one of, year floor and ceiling, has review, has cover, finished / consumed. Applying a list layers on top of the current search / tag / status filters, so you can bottle "4-star games I never finished" once and use it from the toolbar.
- **Cross-library playlists.** New Playlists entry in the sidebar — ordered lists that can mix items from every library. Each has a name, an optional description and any number of entries; the detail view lets you reorder and remove entries. Adding items uses a full-library picker with search plus a per-library filter, and greys out anything already in the list.
- **Card menu: "Move to library…" and "Add to playlist…"** Right-click any item to move it to a different library or drop it into an existing playlist. The playlist picker has an inline "Create and add" affordance. Moving an item keeps its source-library-specific fields so moving back later restores them.
- **Auto-status transitions (Settings → Behavior).** Giving an item a rating or setting a finished date now bumps its status to "completed" if it was still in a backlog / in-progress state, and stamps today as the finished date when one wasn't already set. Both gated by their own toggles.
- **Custom keyboard shortcuts (Settings → Keyboard shortcuts).** Every hotkey now flows through a rebindable table. Click Record on a row, press a keystroke; Esc to cancel. Blank binding disables the action. Reset returns one row to its default; Reset all clears every override.
- **Library-level custom fields (Settings → Custom fields).** Add your own typed fields to any library — text, number, date, yes/no, or a select-from-a-list. Every item in that library grows the extras at the bottom of its editor. Renaming keeps existing values; removing a field just hides them until it's re-added.
- **Games — playthroughs / runs log.** Dedicated section for structured runs — one entry per campaign, NG+ replay or co-op session with a friend. Each captures start / finish dates, hours, character or class, difficulty, platform, co-op tag, milestones and a longer note. The section header sums total hours across runs.
- **Series / Anime — "Airs" chip on the item card.** When a show is `airing`, its card grows a small accent-tinted chip showing the weekday its new episodes drop ("Airs Tue"). The dot pulses so the airing state reads at a glance.
- **Visual Novels — routes / endings tracker.** VN editor grew a checklist of endings grouped by optional Route. Each ending has a name, kind (good / bad / true / normal), a "seen" checkbox that stamps today when ticked and a note. Header shows `X / Y seen`.
- **Games — store links, purchase log and platform compatibility flags.** Store links list every place the game lives (Steam / GOG / Epic / itch / Humble / EA / Ubi / Battle.net / Rockstar / Nintendo / PlayStation / Xbox / Official / Other) with URLs and notes. Purchase log captures date, price, currency, storefront, discount and note per row. Steam Deck compatibility uses Valve's four-value scale (Verified / Playable / Unsupported / Unknown) and shows as a coloured chip on the card. ProtonDB rating covers the Linux angle (Platinum / Gold / Silver / Bronze / Borked).
- **Movies — viewings log.** Editor section for structured watch history — one row per viewing with date, format (theater / streaming / bluray / dvd / download), location, companions and a note. Card grows a "× N watched" chip once the total is > 1.
- **Books — highlights & quotes list.** Kindle-style capture: page reference, quoted text, personal note, captured-at date.
- **Manga family — bookmark block.** Chapter cursor + short note ("last panel of the arc before the timeskip"). Card grows a subtle chip when set.
- **Music — Listening note.** Freeform textarea for the anecdote attached to an album, kept separate from Review.
- **Export what's shown.** New toolbar dropdown next to Delete: exports only the items currently visible after search + tags + smart-list filtering, as a single CSV or JSON. A saved smart list becomes a shareable spreadsheet in two clicks.
- **CSV column set catches up with the newer fields.** Games CSV now includes Deck compatibility and Proton rating; Movies CSV includes times-watched and where-watched; every manga-family CSV includes bookmark chapter and note; Music CSV includes the listening note; Visual Novels have their own CSV column set.

### Fixed

- **Track artist column split band names containing `/`.** `156/Silence`, `AC/DC`, `Sunami:Portrayal Of Guilt` and any band with `/` or `:` in the name rendered as two pills instead of one. Splitting is now scoped to real featured-artist separators only (`,`, `&`, `feat.`, `ft.`, ` x `).
- **Track artist rendering was inconsistent within an album.** Same "Architects" text could render as plain text on one row and as an accent pill on the next. Every artist name is now a pill, so a lone `Architects` sits at the same visual weight as `Architects · Jon Green` two rows down.

### Changed

- **In-app updater downloads land in the app's install folder** instead of `~/Downloads`. Portable users get the new ZIP next to their extracted `omnio.exe`, NSIS users get the new setup inside `%LocalAppData%\Programs\Omnio\`, AppImage users get the new AppImage next to the running one. Falls back to the OS Downloads folder (and then to the app-data dir) when the install location is read-only.
- **Release title on GitHub is just the tag** (`v0.5.3` instead of `Omnio v0.5.3`). Cleaner in the releases list.

## v0.5.2 — `.rpm` build + updater fix

Small patch release. A new `.rpm` build for Fedora and RHEL comes online, and the in-app updater picks the right asset for every install variant.

Nothing on disk changes. Upgrade is a normal installer swap; your library stays where it is.

### Added

- **Fedora / RHEL `.rpm` build.** Ships alongside the AppImage and `.deb`. Distros covered: Fedora, RHEL, CentOS Stream, Rocky, AlmaLinux, openSUSE, Amazon Linux 2023.

### Fixed

- **In-app updater picked the wrong asset for MSI / portable / .deb / .rpm builds.** Portable users saw a hint that didn't match any published asset; MSI users got pointed at the NSIS `.exe`; `.deb` users got the AppImage. Detection now reads the running executable's location and matches the right published asset for the install variant. macOS unchanged.

### Docs

- **Install section rewritten** — per-OS tables (Windows / macOS / Linux) showing every channel with its exact filename, install command and prerequisites.
- **`CHANGELOG.md` is now the source of truth for release notes** — the release workflow reads this file and passes the matching section to the GitHub Release body.

## v0.5.1 — item templates, quick-add via URL, half-star ratings, settings rework

Second Tauri release. Three new user-facing features — **item templates**, **quick-add via URL** and **half-star ratings across the board** — a **visual rework of Settings**, and the experimental mobile companion / encrypted backup / git-backed data folder retired to keep the desktop app lean.

No data-on-disk changes. Upgrading is a normal installer replacement.

### Added

- **Item templates.** Save the field values you want prefilled for the next item in a category. Open **Add**, set your defaults (status, tags, and for games: platforms + ownership + source), click **Save as template**. Every new item you add in that category starts with those slots populated.
  - Templates are stored per-category — a template for Games doesn't affect Books.
  - Editing an existing item never applies a template — only fresh items opened from the "+" button.
  - Manage saved templates from **Settings → Behavior → Item templates**.
- **Quick-add via URL.** Paste a supported metadata URL into the Title field of the Add panel and the matching fetcher opens with the slug pre-searched. Supported: IGDB, TMDb (movie / tv), AniList (anime / manga), MyAnimeList, VNDB, MangaDex, OpenLibrary, Steam. Detection is scoped to fetchers available for the current category — no false-positive redirects.
- **Half-star ratings across the board.** The rating picker uses a 10-pill row (0.5 → 5.0), the min-rating filter offers half steps, and `★{n}` displays halves as `★4.5`. Sorting respects halves too.

### Changed

- **Settings visual rework.** Left navigation is a floating rounded card sticky on scroll. Every top-level setting is its own card with a bold title. Card fields collapsed into one card with a 2-column grid per library. Enabled libraries / Extras / Plugins render as inline chips that wrap instead of a full-width vertical stack. Section titles ("Danger zone", "Integrations · API keys", …) got a stronger visual weight.

### Removed

- **Mobile app / PWA.** The experimental mobile companion is discontinued — desktop-only from here.
- **Encrypted 7z backup.** The rolling 5-snapshot backup on every save stays (restorable from **Settings → Backup, import & export**).
- **Git-backed data folder.** If you had it enabled, your `data/` folder still works as a git repo — Omnio just no longer manages the commits.
- **Old "Interface size" toggle** — was mobile-only zoom, dead on desktop.

### Docs

- **README** rewrite — table of contents, features grouped in three columns (Track / Discover / Own your data), metadata sources split into per-category tables, CI badges added.

## v0.5.0 — Omnio migrates from Electron to Tauri

Full notes: https://github.com/TonyMontania/Omnio/releases/tag/v0.5.0

Highlights: Rust/Tauri v2 backend, ~90% smaller installer, first-boot library migration from Electron, new **Visual Novels** category with full VNDB integration, better error surfacing on network failures.
