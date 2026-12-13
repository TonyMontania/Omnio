# Changelog

All notable changes to Omnio are documented here. Format loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Each `## v<version>` section is the body of that tag's [GitHub Release](https://github.com/TonyMontania/Omnio/releases). Only user-visible changes land here — new features, fixes and behavior changes you'll actually notice while using the app.

## v0.6.0 — 2026-12-02

### Added

Board Games, Figures and Trading Cards have their own card fields in Settings (title, status, details, rating, tags), sort by status and by value (price paid, or market value for cards), and Random can pick a board game you own but haven't played. The Excel / CSV importer reads their status, price paid, shop, copies, set and maker.
Light Novels can be marked as Light Novel or Web Novel; web novels say so on their card.
Trading Cards library: search Magic (Scryfall), Pokémon TCG and Yu-Gi-Oh! (YGOPRODeck) by printing to fill set, number, rarity, type, illustrator, card text, image and market price. Track copies, foil, condition and language, update a card's price from its detail page, and see what your collection is worth.
Figures library: character, the work it comes from, maker, line, scale, height, sculptor and barcode, whether it's still boxed, preorders with their release date, and what you paid and spent in total.
Board Games library: players, play time, weight, designers and mechanics, a log of every game night with players and winner, what you paid, details from BoardGameGeek with your own token, and import from your BoardGameGeek collection or a BG Stats export.
Touhou games in Arcade have a World records tab: the verified score record for each character and difficulty, with the player, the date and a link to the video, next to your best. Records come from maribelhearn.com.
Log an Arcade run from a Touhou replay: pick the .rpy file and the score, character, difficulty, date and clear fill in by themselves. Works with Embodiment of Scarlet Devil, Imperishable Night, Phantasmagoria of Flower View and every main game from Mountain of Faith on.
Arcade runs can have a video: paste a YouTube or any other link when you log a run, or add it later from the runs table or the grid cell. The link shows the site it's on.
A new Routes tab on visual novels draws the routes and endings you track: the common route, each route and its endings, with the ones you've seen filled in. Click an ending there to mark it seen.
Visual novels show their translations by language: official release, fan translation or machine translation, complete or partial, out or announced. Check them on VNDB from the visual novel's page, and check again whenever you like.
Books in a series now have a Series tab that lists the whole saga in volume order, with each book's status and any volume numbers not in your library. Books can also be sorted by series.
Log reading sessions in a book: the day, the minutes and, if you like, the pages. Books show your total time and pages an hour, and a new Reading log in Books brings together the last 30 days, each month and each book. Sessions synced from KOReader show up there too.
Sync Books from a Kobo or KOReader: reading status and progress, time spent reading and highlights, without changing anything on the device. Books already in your library move forward and the rest can be added. Books show their total reading time.
Import your Calibre library into Books: authors, series and number, tags, rating, description, ISBN, formats and covers, which are copied into Omnio so the library stays portable. The Calibre library is only read, never changed.
New Google Books source for Books, with more editions in Spanish and other languages: title, authors, publisher, description, year, pages, ISBN, genres and the largest cover available. A free key is optional.
Hardcover for Books: a new source with series, translator, genres and cover, and an importer for your Hardcover library with status, rating, dates, review and private notes. Uses a personal read-only token.
Import your Apple Music library, from the Library.xml the Music app or iTunes exports or from Apple's data request. Songs are grouped into albums with their tracklist, year, genres and album rating.
Recognize by sound in the music folder scan: albums in folders with unclear names are identified by how their songs sound (AcoustID), fixing their artist, title and year before importing. Uses a free AcoustID key.
New iTunes source for Music: album covers at up to 3000 px, with no key, also filling title, artist, year, label and genre.
Record value: see what your records are worth on Discogs. Albums are linked to your Discogs collection and priced at the lowest copy for sale, with the total and Discogs' estimate for your whole collection.
Upcoming concerts of the artists in your Music library, month by month, in your country or anywhere, with a link to the tickets. Uses a free Ticketmaster key.
Sync plays from ListenBrainz with just your username: your most played albums for a period are matched to your Music library, marked as listened and noted with their play count, like the Last.fm sync.
Reading orders for comic events and story arcs: bring an arc's issues in order from Metron or paste your own list, tick each issue off as you read, and see the next one. Series in your library link to their page.
Weekly pull list for Western Comics: the new issues out each Wednesday for the series you follow through Metron, week by week, with covers. Copy it as a shopping list.
Metron as a metadata source for Western Comics, with a free Metron account: title, description, cover, issues, status, genres, writers, artists and publisher. The series is linked by its Metron ID.
Who publishes a manga or comic in English and in Spanish: Look up fills the English publishers from MangaUpdates and each Spanish-speaking country's edition from Wikipedia in Spanish, and you can add or fix them by hand. They show on the series page.
Physical volumes for manga, manhwa, manhua, comics and light novels: tap the volumes on your shelf or type ranges, add the edition's publisher and price, and see what's missing. A Physical volumes view lists every series with its gaps, like a shopping list.
Import from your Komga or Kavita server with its address and an API key: each series goes to Manga, Manhwa, Manhua or Western Comics by its server library, with authors, genres, publisher, status and the books you read.
Import a Mihon or Tachiyomi backup (.tachibk): your library comes over with its categories as tags, authors, genres, covers, how far you read, and the score and dates of a linked tracker. Categories named Manhwa or Manhua send series to those libraries.
Arknights character pages show the operator's modules: each with its icon, what every level adds to the stats and how it changes the trait or a talent, and you can mark which ones you have and to what level. Potentials show their star icons.
Gacha opens on your games as a grid of covers, like the other libraries, and each opens its own page. A game can have an upright cover besides its icon; without one, its card shows the icon on the game's colour.
Gacha pages work offline: galleries with their pictures and clips, animated models and event art are saved on your computer as they load, and a button saves every animated model of a character at once.
- **Several wikis per gacha game.** Portraits are looked up on each in order, and what the first doesn't have is looked up on the next. The wiki field also takes the address of any of its pages, works with wikis outside Fandom and wiki.gg, explains what it takes with examples, and the character gallery now uses your wikis too.
- **Import from Kitsu.** Your public Kitsu library comes over by username, anime and manga, with covers, statuses, scores, progress, start and finish dates, rewatches and notes. Manhwa, manhua and novels go to their own libraries.
- **Shikimori as a metadata source and list import.** Anime, donghua, manga, manhwa, manhua and light novels can fill in their details from Shikimori, free and with no key, with Russian names alongside romaji and English. Your public Shikimori list can also be imported by username, with statuses, scores, progress, rewatches and notes.
- **Same-studio works and studio averages for anime and donghua.** The Related tab shows the other entries in your library from the same studio, with the studio's average rating. In Stats, Top studios now shows each studio's average, and a new Best-rated studios list ranks studios with at least two rated entries.
- **Franchise watch order for anime and donghua.** The Related tab now lists every season, movie, OVA and special of the franchise in release order, built from AniList. Entries you already have open their page or show as watched, the rest can be added with one click, and OVAs and specials can be hidden to see just the main story.
- **Bangumi as a metadata source.** Anime, donghua, manga, manhwa, manhua and light novels can now fetch their details from Bangumi (bgm.tv), the most complete catalogue for donghua, manhua and Chinese novels. No key needed; search with the Chinese or Japanese name. It fills the title and alternative titles, description, cover, dates, format, episode count and studio for animation, and volumes, author, publisher and magazine for books.
- **Filmographies.** A movie's Related tab now has a Filmography section for its director and lead cast: pick a person to see how many of their movies you've watched ("4 of 13 movies directed by Stanley Kubrick watched"), with the ones in your library marked and the rest one click away from being added. It needs a TMDb key; without one it shows the other movies in your library that credit that person.
- **Ratings chart for seasons and episodes.** A series' Seasons tab now shows a bar per season and a grid of your episode ratings, so you can see at a glance which seasons held up. A season without its own rating uses the average of its rated episodes. Anime and donghua get the episode grid in their Episodes tab. Both can be hidden in Library fields.
- **Series air dates without a TMDb key.** Series you're watching now get their next episode from TVmaze when there's no TMDb key, so the countdown, the weekly schedule and new-episode notifications work for them out of the box. With a TMDb key, TMDb is still used.
- **Up next, one click away.** Each card in Home's *Continue where you left off* has a check button that marks the next episode, chapter or page as done without opening the title. An anime whose next episode hasn't aired yet shows the day it airs instead.
- **Cinema tickets in the viewing log.** A movie viewing marked *Theater / cinema* also takes the screen (IMAX, 3D, Dolby Cinema, 4DX…), your seat and the ticket price. The viewing log now shows on the movie's page too, in a *Watch log* tab next to its rewatches, and its rows fit the editor without scrolling sideways.
- **Trailers.** Movie and series pages have a *Trailer* button that opens the trailer on YouTube in your browser. With a TMDb key it goes straight to the official trailer, in your language when there is one; without a key it opens a YouTube search for it.
- **Steam screenshots in the game's gallery.** A game with a Steam store link gets a *Bring in from Steam* button in its screenshot gallery (Images tab): it copies in the screenshots Steam took of it (F12) that aren't there yet. To have it happen on its own, turn on *Bring in Steam screenshots when opening a game* in Settings → Integrations. Desktop app only.
- **Physical game collection.** Games have a new *Physical copies* list (Details → Ownership): one row per boxed copy, with its console, region (NTSC-U, PAL, NTSC-J…), format, what's included (sealed, complete in box, loose…) and the box's condition. *Physical collection* in the Games library's ⋯ menu shows every copy shelf by shelf, one group per console. The field can be switched off in Library fields.
- **Import from Playnite.** Export your Playnite library with its *Library Exporter Advanced* add-on and pick the CSV in the new Playnite importer (Settings → Data → Import from other apps, or the empty Games library). Play time, completion status, your score, sources, platforms, genres, tags and favorites come along, whichever columns you exported. Games already in your library start unticked.
- **Import from GOG Galaxy.** A new importer (Settings → Data → Import from other apps, or the empty Games library) reads the library GOG Galaxy 2 keeps on your computer, with every store you connected to it. A game bought on several stores comes in once, with its play time added up, your tags and rating, and a Steam store link when there is one. Games already in your library start unticked. Desktop app only; nothing is sent anywhere.
- **Speedrun personal bests.** Add your speedrun.com username under Settings → Integrations, and a game's *Play & achievements* tab can import your personal bests for it: category, time, leaderboard place and date, each linking to the run. *Update from speedrun.com* swaps in newer times. They show on the game's *Play log* tab, and the field can be switched off in Library fields. Only the username is sent.
- **Steam Deck and ProtonDB, filled in for you.** A game with a Steam store link gets a *Look up on Steam and ProtonDB* button next to its compatibility fields (Details → Ownership): it sets Valve's Deck Verified category and the ProtonDB community tier in one go. Only the Steam app id is sent.
- **PlayStation trophies and Xbox achievements.** Like Steam and RetroAchievements, a game's list can now come from your PlayStation or Xbox account, with the date of every unlock: pick the game from your account (the one matching the title comes first) under Play & achievements → Achievement list. Trophies show their grade (platinum, gold, silver, bronze) and rarity, and the list refreshes when you open the game. Add your accounts under Settings → Integrations & network: PlayStation uses the NPSSO token from your playstation.com session (Sony has no public API, so this one is unofficial and may stop working), Xbox a free OpenXBL key.
- **Wishlist prices.** Mark a game as *On my wishlist* (game editor → Details → Ownership) and, once a day while Omnio is open, it gets its best current price, its historical low and a link to the deal; you get a desktop notification when it drops. Prices come from CheapShark in US dollars, or from IsThereAnyDeal in your country's currency if you add its free key under Settings → Integrations & network. The Home "Game deals" widget now shows your wishlist first. The notification can be turned off under Settings → Behavior.
- **Sync from Plex, Jellyfin or Kodi.** Reads which movies and series you watched on your own media server and brings that over: movies are marked as watched with their date and rating, series get the episodes you saw, and titles you don't have yet can be added. Nothing changes on the server, and you choose what to apply. The connection is remembered for the next sync. Find it under Settings → Data → Import from other apps.
- **Portuguese and French.** The interface is now available in Brazilian Portuguese and French: pick it under Settings → Appearance → Language. Dates and numbers follow the language, and Steam achievements come in it too. These translations are new and may have mistakes or phrasing that sounds off; if you speak either language and spot something, an issue or pull request with the fix is very welcome.
- **Discord Rich Presence.** Your Discord profile can show the game you're playing while Omnio counts its play time, or also the title you have open and the library you're in. Titles marked 18+ are never shown. Off by default; turn it on in Settings › Integrations & network › Discord.
- **Game controller.** Omnio can be used with a gamepad: the d-pad or left stick moves around the screen, A selects, B goes back, X opens a title's menu, LB and RB switch library, Y opens search, Start goes Home and the right stick scrolls. It can be turned off in Settings › Behavior.
- **Tier lists.** Rank the titles of a library (or of all of them) into rows, S to D by default with names and colours you can change. Drag titles into place, or click one and then its row; "Fill from ratings" places the rated ones for you. Save the result as a PNG or copy it. Tier lists are saved with your library and synced. Open them from Settings › Data › Share your library or the command palette.
- **Where to watch.** With a TMDb key set, movie and series pages show where each title streams, can be watched free, rented or bought, with a country picker that's remembered. Data from TMDb and JustWatch.
- **Openings and endings.** Anime and donghua pages have an "Openings & endings" tab listing each theme with its song, artists and episodes, from AnimeThemes. Any of them can be watched right there; the videos stream from their site and nothing is saved.
- **Light Novels library.** A new library for light novels and web novels, tracked like manga: volumes, chapters, authors, publication status and rereads. AniList (searching only novels) and Kitsu fill them in, AniList auto-fill and MangaUpdates new-chapter checks work for them too, and importing from MyAnimeList or AniList now brings your light novels here instead of leaving them out. They also go to the manga list when exporting for MyAnimeList.
- **Accessibility.** A "More" contrast option in Appearance makes faint text and borders easier to see, and turns on by itself when the system asks for more contrast. Pop-up windows are announced as dialogs, take the keyboard focus when they open, keep Tab inside and give the focus back when they close. Form fields are read with their labels, icon-only close and delete buttons have names, messages at the bottom of the screen are read out, and a "Skip to content" link is the first stop for Tab.
- **Getting started guide.** New libraries get a short list of first steps at the top of Home: add a title, fill one in from the web, rate something, make Home yours and turn on automatic backups (or sync, on the phone). Steps tick themselves off as you do them, each has a button that takes you there, and the card can be hidden and brought back from Settings → Maintenance & about.
- **New Home widgets.** "Waiting for release" lists the titles you plan to get to that aren't out yet, soonest first. "Game deals" checks, only when you ask, the best current price of backlog games you don't own yet (prices from CheapShark; only the titles are sent). The birthdays widget is now "Character birthdays" and also covers characters from visual novels fetched from VNDB (fetch a visual novel again to get them).
- **Drag to reorder.** Playlists, your own statuses and custom fields can be reordered by dragging the grip beside each entry, or with the up and down arrow keys on it.
- **Covers from a web page.** Copy an image (or its address) in your browser and paste it with Ctrl+V on a cover or banner slot in the editor; Omnio downloads it for you. Where the window accepts a dragged link, dropping an image from a page works too.
- **Compare two titles.** Select two titles (Shift+click) and press Compare to see them side by side: library, status, rating, year, who made them, progress and dates, with the genres and tags they share highlighted. Click either one to open it.
- **Split view.** Turn on Settings → Appearance → Open titles beside the list and a title opens in a pane on the right while the library stays on the left; click the next one to swap it. Full page goes back to the usual view and Esc closes the pane.
- **Move through a library with the keyboard.** Tab into the grid or list, then the arrow keys move between titles, Home and End jump to the first and last, Enter opens one, Space selects it and the Menu key (or Shift+F10) opens its menu.
- **Custom CSS.** Settings → Appearance has a box for your own style rules, applied on top of the theme when you press Apply. If a rule hides something you need, Ctrl+Shift+U turns your CSS off or on from anywhere.
- **Any accent color.** Next to the preset accents in Settings → Appearance, Your own opens a color picker; buttons, links and highlights follow it, and Omnio warns you if it's too dark to read button text on.
- **Text and interface size.** Settings → Appearance → Layout scales text, icons and spacing together from 90% to 140% in the desktop app. The Animations option now says what it does, and Omnio already reduces motion when your system asks for it.
- **Choose the first day of the week and the date format.** Settings → Appearance → Dates sets whether weeks start on Monday, Sunday or Saturday (the release calendar and the weekly airing grids follow it) and whether short dates read 31/01/2026, 01/31/2026 or 2026-01-31. Both follow your language until you change them.
- **PIN lock.** Settings → Behavior can ask for a 4 to 8 digit PIN when Omnio opens, and lock it again after a while without use (also counting time the computer spends asleep). Ctrl+L locks it right away. Only a scrambled copy of the PIN is saved, it stays off settings files and sync, and five wrong tries make you wait 30 seconds. It keeps people at your computer out; it doesn't encrypt your files.
- **Start with Windows.** Omnio can open when you sign in to Windows, in a window or minimized (to the tray when the tray icon is on). It's in Settings > Behavior, only for your Windows user, and it follows the portable copy if you move it to another folder. Turning it off in Task Manager shows up in Omnio too.
- **System tray and a shortcut for Quick add.** Omnio can keep an icon in the system tray: closing the window leaves it running there, so new-episode notices and play time keep working, and the icon's menu opens Omnio, opens Quick add or quits. You can also record a system-wide shortcut (for example Ctrl+Alt+A) that brings Omnio up with Quick add open from any other app. Both are in Settings > Behavior, on the desktop app.
- **Airing shows keep their totals current.** The regular check on anime, donghua and series you follow now also raises the episode total when a season grows, and fills in the end date when an anime finishes.
- **Quick add fills in the details.** A title added with Quick add (the sidebar or the Home widget) is looked up on AniList, Open Library, TMDb or IGDB, and when a result has exactly that title, Omnio fills in the cover, description and every other field still empty. Nothing you typed is replaced, and it can be turned off in Settings > Behavior. Movies, series and games need your TMDb or IGDB key.
- **Your own statuses per library.** Add statuses like "Replaying" or "Waiting for the sequel" to any library except Movies and Music (Settings > Behavior). Each one counts as one of the library's statuses, so stats, Kanban and progress keep working, while the editor, cards, detail pages and a tab above the library show your name.
- **Rating scale per library.** Each library can show and take ratings as 5 stars with halves, 5 whole stars, 1 to 10 or 1 to 100 (Settings > Behavior). Cards, detail pages, Home, Diary, Kanban and Stats follow it. Ratings are stored the same way underneath, so switching scales loses nothing.
- **Import from Obsidian and Notion pages.** The Excel / CSV importer can now read a folder of Markdown notes: an Obsidian vault, or Notion pages exported as Markdown. Each note becomes a title and its properties become columns you can map. A library column sends each title to its own library, and cover links and finish dates come along too. A vault exported from Omnio comes back in as it left.
- **Encrypted backups.** Settings > Data can export your backup locked with a password (AES-256), safe to keep in Dropbox, Drive or a USB stick. Import backup recognizes it and asks for the password. There is no way to open it without the password, so keep it somewhere safe.
- **PDF catalog.** Settings > Data can save your collection as a PDF: everything, what you own or only physical copies, for one library or list. Inventory layout lists the cover, format, condition, purchase date and price of each copy with totals at the end (handy for insurance); gallery layout shows the covers. Choose "Save as PDF" in the print dialog.
- **Share an image.** Make a ready-to-post picture of a single title (cover, rating, status and the start of your review), a collage of everything you finished in a month, or your top 10 by library and year. Save it as a PNG or copy it to the clipboard. Right-click a title and choose Share an image, or find it in Settings > Data and the Ctrl+K palette.
- **Markdown and Obsidian export.** Settings > Data can now save your library as Markdown notes: one per title, in a folder per library, with its properties (status, rating, dates, people, tags), cover, review, notes and links to related titles. Open the folder in Obsidian and it works as a vault.
- **RSS feed of what you finish.** Exporting as an HTML site now also saves feed.xml with your 50 latest finished titles (library, rating and the start of your review), so any feed reader can follow them.
- **Export to Letterboxd and Goodreads.** Settings → Data writes your watched movies as a Letterboxd import CSV and your books as a Goodreads import CSV, with ratings, dates, tags and reviews.
- **Commands in Ctrl+K.** The search palette also runs commands by name, in English or Spanish: any importer, the maintenance tools, every view and library, adding an item, and quick settings like hiding spoilers. Type `>` to list them all.
- **Empty libraries point the way.** An empty library shows, besides the add button, the importers that fit it (Steam and Backloggd for Games, Letterboxd and IMDb for Movies, Spotify and Discogs for Music…).
- **Card size slider.** Grid cards resize smoothly with a slider in Appearance or in the library's view options, instead of four fixed sizes.
- **Start page of your choice.** Besides Home, the last library or the first one, Omnio can open on a specific library or on the Calendar, Stats, Playlists, Arcade or Gacha.
- **Sort and view per library.** Behavior settings let each library open with its own sort and view (Games in Kanban by time played, Music as a list…).
- **Blur adult covers.** A setting in Behavior keeps the covers and banners of titles marked 18+, rated Adults Only or NC-17 blurred everywhere until you hover them.
- **Hide spoilers.** A setting in Behavior blurs the titles of anime and series episodes and manga chapters you haven't reached yet; click one to show it.
- **Concerts with the real setlist.** With a free setlist.fm key in Integrations, an artist's concert log finds the show by its date and fills in the venue, city and the songs played, encores included; concerts already logged can get their setlist too.
- **Whole TMDb collections.** A movie's Related tab shows every film in its TMDb collection, how many you have, and adds the missing ones with a click (with your TMDb key set).
- **IMDb, Rotten Tomatoes and Metacritic scores.** With a free OMDb key in Integrations, movies and series show their critics' scores in the detail view, refreshed once a month.
- **New chapters from MangaUpdates.** Manga, manhwa and manhua you're reading show how many chapters are out past the one you're on, the detail view shows the latest chapter with a link to its releases, and the new-episode notification setting now covers new chapters too.
- **Goodreads import of its own.** The library export brings each book with its status, rating, dates read and added, review, private notes, publisher, format, pages and year; your shelves become tags (a shelf like "dnf" or "on-hold" sets the status) and the series in a title becomes the book's saga and number.
- **Import from Yamtrack and Tonkatsu Box.** Yamtrack's CSV export and Tonkatsu Box's full collections (.xcollx) bring every title to its library with status, rating, notes, dates, progress and cover; episodes count towards their show and Korean and Chinese comics land in Manhwa and Manhua.
- **Import a MyAnimeList or AniList list by username.** Type a public profile's name and both its anime and manga lists come in, with status, score, progress, notes and covers (and dates from AniList). Manga from Korea and China land in Manhwa and Manhua.
- **Omnio on Android.** The phone app has a bottom bar, a Libraries tab, a Home made of swipeable rows, full-screen editors with thumb-sized fields, settings as their own screens and bottom sheets for menus and dialogs. Android's back gesture closes what's on top before leaving. The app updates itself from each release.
- **Sync between your PC and your phone over Wi-Fi.** Settings → Sync on the PC lets the phone find it on your network, checks a 6-digit code and merges both libraries record by record: the latest edit wins and a deletion wins over older edits. Images either side is missing are copied over. A fresh phone can bring the whole library over from the welcome screen.
- **Gacha.** A new extra for gacha games, with presets for Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Arknights: Endfield, Goddess of Victory: NIKKE and Make Drama: MAD:
  - Each game opens with a header in its own colour and art, with your total pulls, top pulls, average pity and 50/50 record, and five tabs: Banners, Roster, Planner, Calendar and Stats. The game's name opens the list of your games, so it stays tidy however many you add.
  - Each game is added once. If you play it on more than one server, add an account for each, with its server, its id under the name the game gives it (checked against the game's own format) and, in games like Arknights where friends search you by something else, its friend code; every account keeps its own pulls, roster and plan.
  - Each game's banners and rules as the game has them: Arknights' standard, Kernel, limited, special and crossover headhunting, with Focused Selection and the limited operator after 300 pulls; Endfield's Chartered, RE-Factor and Basic headhunting and Arsenal issues; NIKKE's Pick Up and Ordinary recruitment, with SSR, SR and R and duplicates as limit breaks and Cores; Make Drama's rate-up and standard summons; Zenless Zone Zero's S, A and B ranks. Banners without pity, like NIKKE's and Make Drama's rate-up ones, count the mileage toward the featured character instead. Games without weapons, like Arknights, have no weapons anywhere.
  - A pity counter for every banner, drawn as a ring with the soft pity mark, with the 50/50 guarantee, the spark and banners whose pity restarts each run.
  - A log of your top pulls and your 50/50 record.
  - A Stats tab: total pulls and what they come to in the game's currency, where your top pulls landed on the pity scale, how many came before soft pity and pulls per month. A timeline of every top pull, where each one can keep a note and a screenshot.
  - Save the summary as an image, or copy it to the clipboard.
  - A roster of every character and weapon with its art, copies and duplicate level, filled in from your pulls. Zenless Zone Zero's Bangboo have their own tab and their own channel.
  - Portraits from each game's wiki, for the whole roster at once or as you log pulls.
  - Genshin Impact, Honkai: Star Rail and Zenless Zone Zero load the characters on your in-game profile showcase into the roster from your UID, with their level, duplicate level and weapon.
  - When you log a pull or add to the roster, names come from the game's own list. Characters with more than one version, like Ch'en or Amiya in Arknights or the Traveler in Genshin Impact, let you pick which one.
  - Character pages open as a page of their own, with a tab each for the summary, skills, talents, duplicates, materials and story. They show the game's own element, class, weapon and faction, skills with their icons, what each duplicate unlocks (marked up to the level you have) and the character's stories. Zenless Zone Zero agents include their skills and Agent Intel, Endfield operators their potentials, NIKKE's Nikkes their skills, burst and story, and Make Drama's partners their skills and profile. The roster can be filtered by element and class, and sorted by rarity, copies, most recent, name or element.
  - Mark the characters and weapons you want, even before you have them. Their banners come first among the planner's dates and stand out on the calendar.
  - Ascension materials on character and weapon pages, added up across every level, and the character's birthday.
  - Character pages list the banners on the calendar that featured them, with the last one and the next one.
  - A Gallery tab on character pages with the character's art from the game's wiki, in the wiki's own sections: splash art, outfits and skins, elite and promotion art, character sheets, animated sprites and idle animations, promotional and holiday art. Pictures open full size and animated ones play there. Make Drama's partners show every skin by kind, and each one plays its animated model: it idles, reacts when touched and can play any of its animations, in the Google Play or the ONE store version. NIKKE's Nikkes play their animated model and each skin's, and Arknights operators their chibis and dynamic illustrations, base and skins. Models zoom in with the wheel or the buttons and can be dragged around.
  - Birthdays of your roster's characters on the calendar, and on Home with the Gacha birthdays widget.
  - Weapon pages too: light cones, W-Engines and weapons with their type, passive, what each refinement level gives and their story.
  - The art and icons of these pages are saved with your library, so they show offline.
  - A pull planner: enter your currency and tickets, and optionally what you earn a day up to a date, to see how many pulls you have against each banner's pulls to a sure top pull and to the featured one.
  - A calendar of banners, events and challenges with the art of each one and how long it has left. Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Arknights, Arknights: Endfield, NIKKE and Make Drama fill it in by themselves, in your account's server times; any game can have entries added by hand, with an image of your own.
  - Import your whole pull history in Genshin Impact, Honkai: Star Rail, Zenless Zone Zero and Wuthering Waves from the link the game opens. Omnio finds the link on your PC by itself, and for Wuthering Waves you can point it to the game folder if it is somewhere unusual. Later imports only add the new pulls.
  - Genshin Impact, Honkai: Star Rail and Zenless Zone Zero can also import a UIGF or SRGF file from another pull tracker, and save their log as a UIGF file.
- **Achievements from Steam and RetroAchievements.** Import a game's full achievement list from Steam, with names in your language, icons and how rare each one is. With your Steam or RetroAchievements account linked in Settings → Data → Integrations, unlocks come in with their exact date and time. Achievements split into the base game and each DLC, and the game page shows them as a list, a grid of icons or compact lines. Hidden achievements stay covered until you unlock or tap them.
- **Play time from a game's executable.** Link a game to its `.exe` and Omnio counts the time while it's running. Omnio never launches the game.
- **Game editions and extra covers.** A game can have several editions, each with its own cover, keep extra covers besides the main one, and its DLC and expansions show with covers in a grid or a list.
- **Choose which fields each library shows.** Hidden fields leave the editor and the detail page, and tabs left empty go away.
- **Arcade, rebuilt.**
  - The 1cc grid looks like the chart sheets players share, with a legend, switches for no-bomb, no-miss and other conditions, a choice of order and cells a game doesn't have.
  - Touhou boards are ready to add.
  - Cells take colours, and the chart can be saved as an image.
  - Games get a cover, a banner and a cards view like Games, are grouped by franchise and open a details dialog.
  - The sidebar counts Arcade games.
- **Artist profiles from MusicBrainz, Wikidata and Wikipedia**, filled in with one click.
- **Pick what to keep when fetched metadata differs.** Metadata sources show every field they bring, and you choose field by field before anything changes.
- **EPs on a band's timeline.**
- **Music discs.** The number of discs sits with the song list and splits songs by disc, digital releases included.

### Changed

Editor chips have square corners and the regular font, with a remove button that turns red on hover. Yes / No choices are a single segmented control, and platform suggestions have a dashed edge so they read as "add me".
The editor shows each section of every library as a card with its title and a short explanation, like the Settings pages.
Arcade and Gacha now sit with the other libraries, in alphabetical order, in the sidebar and in Settings › Libraries.
- **Gacha games are tabs in the top bar.** With more than one game, each has its own tab to switch between them.
- **Clearer Behavior and Integrations settings.** Both pages are now grouped by topic (adding and finishing, libraries, spoilers, notifications, the desktop app; games, movies and series, anime and comics, music), with each option on one line and its switch beside it. Every service shows whether it's ready or still needs a key, keys stay hidden until you choose to show them, and the sources that need no key are listed at the top. The sort, view and rating scale per library is now a tidy table.
- **The rest of Settings follows the same layout.** Appearance, libraries, fields, shortcuts, backups, sync and maintenance are now grouped into cards by topic, with each option on one line beside its control. The importers are sorted by library (games, movies and series, books, music…) instead of one long row of buttons, and the danger zone and About sit in their own cards.
- **Grids load and scroll faster with big covers.** Cards, Home widgets and lists show a small copy of each picture, made the first time it's shown and kept in the cache folder; the full picture still opens in the detail and the viewer.
- **Downloads Omnio keeps to save time** (AniDB's title list, recent searches, game tables) live in a cache folder of their own, out of the library's data folder, so restoring a backup no longer copies them.
- **Pictures zoom in the full-size viewer**: with the wheel, a double click or the buttons, and drag around once zoomed.
- **One folder per item.** Each item's covers, DLC, editions, saves and other files live together in a folder named after it, in the interface language.
- **Large libraries open much faster.** Cards are drawn a page at a time as you scroll; a library of 1,500 games opens about ten times faster.
- **Editor tabs are named after what they hold:** Songs, Episodes, Chapters, Play & achievements and so on.
- **Drag and drop takes any file on desktop**, archives and large saves included, and the Add buttons for saves and screenshots open the system file picker.
- **Checkboxes, switches and every button follow the app's theme.**
- **Line icons** replace the remaining text symbols in menus, settings and playlists.

### Fixed

Importing an Excel / CSV file into Visual Novels kept the status column out.
The member timeline on an artist's page no longer cuts off long names: the name column fits the longest one.
"Save as template" in the editor, "Unlink" in Based on and "Clear all" in the franchise graph use the app's button style instead of the system's grey one.
Editor tabs with no fields for a library are hidden.
Skill, potential and material icons on character pages no longer show broken after the app files them into the game's folder, and Arknights pictures come from a source that keeps up with new operators.
Make Drama: MAD portraits come from mad.altterisk.cc, the game's fan database, before any wiki, so they fill in although the game has no wiki the app can read.
Animated models play again instead of standing still, scene backgrounds load and line up with the model, recent Arknights operators show up with their details, picture controls no longer sit under the window buttons, and the game name drops its arrow now that games are tabs.
- **Import and export buttons in Settings no longer cut off long names.** The text wraps inside the button.
- **Covers and pictures no longer break after switching languages a few times in a row.** Saves now wait for each other while files move to the new language's folders, and pictures whose files ended up in the other language's folders are found and put back on the next start.
- **Dragging in the desktop app on Windows.** Reordering title cards in custom order, dragging a card onto a library in the sidebar to move it, and rearranging Home widgets now work in the Windows app too. A small preview of the title follows the pointer while you drag, and Escape cancels.
- Checkbox labels in Settings now read as normal text instead of as small capitals.
- The live preview in the editor now shows the right status for books and visual novels instead of always "Plan to read".
- Long libraries stopped loading partway through when scrolling down.
- Hidden fields counted as incomplete in the missing-fields check.
- Arcade logos saved from SteamGridDB didn't show in the tables.
- Phone sync copied images back into old folders.
- Metadata errors now show the site's exact answer.
- Filling a song list with the main artist replaced the artists already there.
- DLC covers in the grid lost their shape.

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

## v0.5.2 — new delivery channels + updater fix

Small patch release. Three new delivery channels come online (`.rpm`, AUR `omnio-bin`, winget `TonyMontania.Omnio`), and the in-app updater picks the right asset for every install variant.

Nothing on disk changes. Upgrade is a normal installer swap; your library stays where it is.

### Added

- **Fedora / RHEL `.rpm` build.** Ships alongside the AppImage and `.deb`. Distros covered: Fedora, RHEL, CentOS Stream, Rocky, AlmaLinux, openSUSE, Amazon Linux 2023.
- **AUR package `omnio-bin`.** For Arch, Manjaro, EndeavourOS. Install with `yay -S omnio-bin` (or your AUR helper).
- **winget package `TonyMontania.Omnio`.** Install with `winget install TonyMontania.Omnio` on Windows.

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
