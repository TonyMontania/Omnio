<div align="center">

<img src="public/omnio-logo.svg" width="96" alt="Logo d'Omnio">

# Omnio

[English](README.md) · [Español](README.es.md) · [Português](README.pt.md) · **Français**

**Tous les loisirs que vous suivez, dans une application qui vit sur votre ordinateur.**

Jeux · Musique · Films · Séries · Anime · Donghua · Manga · Manhwa · Manhua · Comics · Light novels · Livres · Visual novels · Jeux de société · Figurines · Cartes à collectionner · Arcade · Gacha

[![Télécharger](https://img.shields.io/badge/T%C3%A9l%C3%A9charger-derni%C3%A8re%20version-c9a227?style=for-the-badge)](https://github.com/TonyMontania/Omnio/releases/latest)

[![Dernière version](https://img.shields.io/github/v/release/TonyMontania/Omnio?color=c9a227&label=version)](https://github.com/TonyMontania/Omnio/releases/latest)
[![Date de sortie](https://img.shields.io/github/release-date/TonyMontania/Omnio?color=c9a227&label=sortie)](https://github.com/TonyMontania/Omnio/releases/latest)
[![Téléchargements](https://img.shields.io/github/downloads/TonyMontania/Omnio/total?color=c9a227&label=t%C3%A9l%C3%A9chargements)](https://github.com/TonyMontania/Omnio/releases)
[![Tests](https://github.com/TonyMontania/Omnio/actions/workflows/test.yml/badge.svg)](https://github.com/TonyMontania/Omnio/actions/workflows/test.yml)
[![Licence : MIT](https://img.shields.io/badge/licence-MIT-c9a227)](LICENSE)

![Plateformes : Windows · macOS · Linux](https://img.shields.io/badge/plateformes-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-informational)
![Local d'abord](https://img.shields.io/badge/local-sans%20compte%20%C2%B7%20sans%20t%C3%A9l%C3%A9m%C3%A9trie-success)
[![Fait avec Tauri](https://img.shields.io/badge/fait%20avec-Tauri%202-24C8DB?logo=tauri&logoColor=white)](https://tauri.app/)
[![Étoiles GitHub](https://img.shields.io/github/stars/TonyMontania/Omnio?style=social)](https://github.com/TonyMontania/Omnio/stargazers)

</div>

**Votre propre Letterboxd, Backloggd, MyAnimeList et Goodreads dans une seule application, sur votre ordinateur et sans compte.**

- **16 bibliothèques, plus Arcade et Gacha, dans une seule application** : fini les sites différents pour chaque loisir.
- **Des métadonnées en un clic depuis 20 sources** : jaquettes, descriptions, listes de pistes, distribution, tags, prix des cartes.
- **Pensé pour les collectionneurs** : succès Steam, RetroAchievements, PlayStation et Xbox, exemplaires physiques et étagères, jeux de société, figurines et cartes à collectionner avec leur valeur, tableau de 1cc pour les jeux d'arcade et compteur de pity pour les jeux gacha.
- **À vous, hors ligne** : pas de compte, pas de cloud, pas de télémétrie. Votre bibliothèque est un dossier de fichiers JSON qui vous appartient.

https://github.com/user-attachments/assets/82b0c326-aa91-4cf0-a5a1-38c2cf101782

## Sommaire

- [Aperçu](#aperçu)
- [Installation](#installation)
- [Pourquoi Omnio](#pourquoi-omnio)
- [Fonctionnalités](#fonctionnalités)
- [Sources de métadonnées](#sources-de-métadonnées)
- [Stockage](#stockage)
- [Raccourcis clavier](#raccourcis-clavier)
- [Confidentialité](#confidentialité)
- [Crédits](#crédits)
- [Licence](#licence)

## Aperçu

<table>
<tr><td colspan="2" valign="top"><img src="docs/screenshots/home.jpg" alt="Accueil d'Omnio"><br><sub>Accueil : un tableau de widgets à glisser, redimensionner et réorganiser : ce que vous êtes en train de suivre, un carrousel de jaquettes, de grands chiffres, une suggestion tirée de votre backlog et plus encore.</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screenshots/library.jpg" alt="Grille de la bibliothèque d'Omnio"><br><sub>Bibliothèque : navigation par jaquettes avec filtres de statut, recherche, tri, regroupement et actions groupées.</sub></td><td width="50%" valign="top"><img src="docs/screenshots/detail.jpg" alt="Page de détail d'Omnio"><br><sub>Page de détail : bannière, jaquette, vos statistiques en un coup d'œil et tout ce que les sources de métadonnées ont rempli.</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screenshots/editor.jpg" alt="Éditeur d'Omnio"><br><sub>Éditeur : des onglets pour chaque partie d'un élément, un aperçu en direct de la carte et de la page de détail, et des métadonnées en un clic depuis 20 sources.</sub></td><td width="50%" valign="top"><img src="docs/screenshots/stats.jpg" alt="Statistiques d'Omnio"><br><sub>Statistiques : temps passé par bibliothèque, répartition par statut, activité de complétion et vos développeurs, éditeurs et plateformes les plus fréquents.</sub></td></tr>
</table>

## Installation

| Système | Le plus rapide |
| --- | --- |
| **Windows** | [installateur `-setup.exe`](https://github.com/TonyMontania/Omnio/releases/latest), ou le `.zip` portable |
| **macOS** | [`.dmg`](https://github.com/TonyMontania/Omnio/releases/latest) : `aarch64` pour Apple Silicon, `x64` pour Intel |
| **Linux** | [`.AppImage`](https://github.com/TonyMontania/Omnio/releases/latest), `.deb` ou `.rpm` |

Les versions ne sont pas signées : Windows SmartScreen et macOS Gatekeeper affichent un avertissement au premier lancement. Les détails de chaque paquet sont ci-dessous.

<details>
<summary><b>Windows : tous les paquets</b></summary>

| Paquet | Fichier | Commande | Remarques |
| --- | --- | --- | --- |
| **Installateur NSIS** | `Omnio_<version>_x64-setup.exe` | double-clic | Par utilisateur, sans droits d'administrateur. Le choix recommandé. |
| **Installateur MSI** | `Omnio_<version>_x64_en-US.msi` | `msiexec /i Omnio_<version>_x64_en-US.msi /qb` | Pour les déploiements par stratégie de groupe / SCCM / Intune. |
| **ZIP portable** | `Omnio_<version>_windows-portable.zip` | extraire, lancer `omnio.exe` | Windows 10 21H2+ et tous les Windows 11 ont déjà WebView2. Sur les versions plus anciennes, installez une fois le [runtime Evergreen](https://developer.microsoft.com/microsoft-edge/webview2/) ; sinon `omnio.exe` se ferme aussitôt sans fenêtre. |

Les données se trouvent dans `%APPDATA%\com.omnio.app\` (la version portable les garde à côté d'`omnio.exe`).

</details>

<details>
<summary><b>macOS : tous les paquets</b></summary>

| Paquet | Fichier | Commande | Remarques |
| --- | --- | --- | --- |
| **DMG (Apple Silicon)** | `Omnio_<version>_aarch64.dmg` | glisser dans Applications | Pour les Mac M1 / M2 / M3 / M4. |
| **DMG (Intel)** | `Omnio_<version>_x64.dmg` | glisser dans Applications | Pour les Mac antérieurs à Apple Silicon. |

Premier lancement sur macOS 14 Sonoma ou antérieur : clic droit sur **Ouvrir** → **Ouvrir**. Sur macOS 15 Sequoia, ce contournement n'existe plus ; lancez une fois dans le Terminal :

```bash
xattr -cr /Applications/Omnio.app
open /Applications/Omnio.app
```

Le `xattr -cr` retire la mise en quarantaine que Gatekeeper a posée sur le téléchargement. La même commande fonctionne sur les versions plus anciennes de macOS si vous préférez éviter le clic droit.

Les données se trouvent dans `~/Library/Application Support/com.omnio.app/`.

</details>

<details>
<summary><b>Linux : tous les paquets</b></summary>

| Paquet | Fichier | Commande | Remarques |
| --- | --- | --- | --- |
| **AppImage** | `omnio_<version>_amd64.AppImage` | `chmod +x omnio_<version>_amd64.AppImage && ./omnio_<version>_amd64.AppImage` | Universel. Debian / Ubuntu 22.04+ ont besoin de `libfuse2` (`sudo apt install libfuse2`). Pas de FUSE ? Lancez avec `./omnio_<version>_amd64.AppImage --appimage-extract-and-run`. |
| **Paquet Debian** | `omnio_<version>_amd64.deb` | `sudo dpkg -i omnio_<version>_amd64.deb` | Debian, Ubuntu, Mint, Pop!_OS, elementary. |
| **Paquet RPM** | `omnio-<version>-1.x86_64.rpm` | `sudo dnf install ./omnio-<version>-1.x86_64.rpm` | Fedora, RHEL, CentOS Stream, Rocky, Alma, openSUSE. |

Les données se trouvent dans `~/.local/share/com.omnio.app/`.

</details>

Compiler depuis les sources ? Voir [CONTRIBUTING.md → Running locally](CONTRIBUTING.md#running-locally).

## Pourquoi Omnio

| | Sites de suivi | Tableurs | **Omnio** |
| --- | :---: | :---: | :---: |
| Tous vos loisirs au même endroit | Un site par loisir | ✓ | ✓ |
| Jaquettes et métadonnées remplies pour vous | ✓ | — | ✓ |
| Fonctionne hors ligne | — | ✓ | ✓ |
| Aucun compte nécessaire | — | ✓ | ✓ |
| Vos données restent sur votre disque | — | ✓ | ✓ |
| Import depuis MAL, AniList, Steam, Letterboxd, Goodreads… | En partie | — | ✓ |
| Gratuit et open source | Variable | — | ✓ |

## Fonctionnalités

<table>
<tr>
<td width="33%" valign="top">

**Suivre**

- **16 bibliothèques** : Jeux · Musique · Films · Séries · Anime · Donghua · Manga · Manhwa · Manhua · Comics occidentaux · Light novels · Livres · Visual novels · Jeux de société · Figurines · Cartes à collectionner, avec Arcade et Gacha dans la même liste
- **Éditeur à onglets**, une carte par section et un aperçu en direct de la carte et de la page de détail ; choisissez les champs affichés par chaque bibliothèque, et les onglets restés vides disparaissent
- **Vues** : grille, liste, compacte, Kanban par statut, frise par année de sortie et un journal de ce que vous avez ajouté et terminé
- **Champs personnalisés** par bibliothèque, dans l'éditeur et, si vous le voulez, en étiquette sur la carte
- **Actions groupées** : sélectionnez plusieurs cartes pour changer le statut, la note, les tags, les groupes ou les déplacer vers une autre bibliothèque
- **Hiérarchie de tags** : imbriquez les tags (`jrpg → tour par tour`) ; filtrer par un tag parent inclut tous ses descendants
- **Des notes à votre façon** : 5 étoiles avec demi-étoiles, 5 étoiles entières, de 1 à 10 ou de 1 à 100, par bibliothèque
- **Vos propres statuts** par bibliothèque, comme « Je le refais » ou « En attente de la suite »
- **Tier lists** : classez une bibliothèque en rangées de S à D et enregistrez-les en image
- **Modèles d'élément** : enregistrez les valeurs à préremplir par catégorie
- **Playlists** : des listes ordonnées qui mélangent des éléments de toutes les bibliothèques

</td>
<td width="33%" valign="top">

**Découvrir**

- **Métadonnées et jaquettes en un clic** depuis 20 sources (voir plus bas), en choisissant champ par champ ce que vous gardez. Mises en cache localement pendant 24 h
- **Ajout rapide** depuis la barre latérale, ou collez une URL IGDB / TMDb / AniList / VNDB / Steam dans le champ du titre et la recherche s'ouvre préremplie
- **Recherche globale (Ctrl+K)** dans toutes les bibliothèques, avec des opérateurs (`favorite:true`, `year:>2020`, `status:playing`)
- **Tableau de widgets de l'Accueil** : Reprendre où vous en étiez, En cours de diffusion, Sorties de la semaine, Carrousel de jaquettes, Grands chiffres, Ce jour-là, Répartition des notes, Meilleurs de l'année, Genre à la une, Une suggestion de votre backlog et plus encore. Glisser-déposer, redimensionnement et ajout rapide depuis la barre latérale
- **Calendrier des sorties** : sorties et dates de diffusion à venir, exportable en iCal
- **Séries en cours de diffusion** : compte à rebours jusqu'au prochain épisode sur les cartes d'anime, navigateur de saisons AniList et notifications facultatives des nouveaux épisodes
- **Tirage au sort** : laissez Omnio choisir la prochaine chose dans votre backlog
- **Où regarder, bandes-annonces et notes de la critique** pour les films et séries, openings et endings pour l'anime
- **Chronologie de franchise** entre bibliothèques, par sections ou en diagramme libre
- **Statistiques** : répartition par catégorie et carte d'activité, matrice des genres entre bibliothèques, graphique mensuel ajoutés / terminés, les mieux notés / artistes / genres / labels / développeurs / éditeurs / plateformes
- **Comparer deux titres** côte à côte, et ouvrir des titres à côté de la liste en vue partagée

</td>
<td width="33%" valign="top">

**Vos données vous appartiennent**

- **Entièrement local** : pas de compte, pas de télémétrie, pas d'analytique
- **Importer** : MAL / AniList (fichier ou nom d'utilisateur), Kitsu, Shikimori, VNDB, Steam, Playnite, GOG Galaxy, jeux installés Steam / GOG / Epic, Letterboxd, IMDb, Trakt.tv, Plex / Jellyfin / Kodi, Backloggd, Serializd, Yamtrack, Tonkatsu Box, Spotify, Apple Music, RateYourMusic, Last.fm, ListenBrainz, Discogs, dossiers de musique, Goodreads, StoryGraph, Hardcover, Calibre, Kobo / KOReader, surlignages Kindle, Komga / Kavita, Mihon / Tachiyomi, BoardGameGeek, BG Stats, Obsidian, Notion, Excel / CSV / TXT
- **Exporter** : site HTML statique avec flux RSS, notes Markdown / coffre Obsidian, XML MAL, CSV pour Letterboxd et Goodreads, catalogue PDF de votre collection, iCal du calendrier des sorties, CSV par catégorie, images à partager et Bilan de l'année
- **Sauvegardes tournantes** : 5 copies automatiques à chaque enregistrement, restaurez celle que vous voulez ; copie programmée facultative vers un dossier (Dropbox, OneDrive…) et sauvegardes protégées par mot de passe
- **Outils de nettoyage** : trouver les doublons, fusionner les variantes de genres et de rôles, repérer les champs manquants, réparer les jaquettes cassées, vérifier la discographie d'un artiste pour trouver les albums manquants
- **Se met à jour tout seul** : télécharge la version qui correspond à votre installation d'Omnio, vérifie son SHA-256, l'installe et rouvre l'application
- **Interface en anglais, espagnol, portugais du Brésil et français**
- **Proxy HTTP** pris en charge pour toutes les requêtes
- **11 thèmes × 8 couleurs d'accent** (ou la couleur de votre choix) : Dark / Light / AMOLED / Nord / Tokyo Night / Solarized / Dracula / Catppuccin / Rosé Pine / Gruvbox / Everforest, plus votre propre CSS
- **Verrouillage par code PIN, options d'accessibilité et prise en charge des manettes**

</td>
</tr>
</table>

**Pour les collectionneurs**

- **Jeux de société** : joueurs, durée, poids, auteurs et mécaniques, un journal de chaque soirée de jeu avec son gagnant, les données de BoardGameGeek et l'import de votre collection BGG ou de BG Stats
- **Figurines** : fabricant, gamme, échelle, sculpteur, précommandes avec leur date de sortie et ce que vous avez dépensé
- **Cartes à collectionner** : Magic, Pokémon et Yu-Gi-Oh! par impression, avec exemplaires, foil, état et valeur marchande depuis Scryfall, Pokémon TCG et YGOPRODeck
- **Exemplaires physiques** : jeux en boîte par console et par région, tomes de manga sur votre étagère avec ceux qui manquent, et la valeur de vos disques sur Discogs
- **Arcade** : suivi des scores et des 1cc pour les shmups et jeux d'arcade, avec des tableaux comme ceux que partagent les joueurs, des tableaux Touhou prêts à ajouter, des parties remplies depuis les replays Touhou, les records du monde à côté de votre meilleur score, une vidéo pour chaque partie et le tableau en image
- **Gacha** : pity par bannière avec le 50/50 et le spark, comptes par serveur avec leur identifiant et code ami, une équipe avec exemplaires et niveaux de doublon, pages de personnages et d'armes avec des onglets pour les compétences, doublons, matériaux, histoires et une galerie d'illustrations, de skins et de modèles animés à lancer et à zoomer, une liste de souhaits, un planificateur de tirages, un calendrier des bannières, événements et anniversaires, des statistiques de chance avec une chronologie des meilleurs tirages, et l'historique de tirages de Genshin Impact, Honkai: Star Rail, Zenless Zone Zero et Wuthering Waves importé depuis le lien du jeu ou un fichier UIGF. Profils prêts pour Genshin, Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Endfield, NIKKE et Make Drama
- **Succès** : la liste complète de Steam avec icônes et rareté, vos dates de déblocage depuis Steam, RetroAchievements, PlayStation et Xbox, séparées par DLC
- **Temps de jeu** : liez un jeu à son exécutable et Omnio compte le temps pendant qu'il tourne
- **Bonus sur ordinateur** : Discord Rich Presence, lancement avec Windows, icône dans la zone de notification et un raccourci global pour l'Ajout rapide

## Sources de métadonnées

Cliquez sur le bouton **↗** du panneau de métadonnées pour chercher, choisir et remplir automatiquement. Les clés d'API (seulement pour les sources qui en demandent) se mettent dans **Paramètres → Intégrations**. La matrice complète des champs est dans [`docs/FETCHER_FIELDS.md`](docs/FETCHER_FIELDS.md).

Les sources sont regroupées selon la bibliothèque qu'elles alimentent. Tout ce qui est marqué *Sans clé* fonctionne tout de suite.

**Jeux**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [IGDB](https://www.igdb.com/) | Métadonnées complètes et type d'origine (Remake / Remaster / Portage…) | Client ID + Secret Twitch (gratuit) |
| [SteamGridDB](https://www.steamgriddb.com/) | Jaquettes, bannières, logos, heroes | Clé d'API gratuite |
| [PCGamingWiki](https://www.pcgamingwiki.com/) | Dossiers de sauvegardes et de configuration par système | Sans clé |

**Films et séries**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [TMDb](https://www.themoviedb.org/) | Titres, distribution, équipe, fonds, durée, saisons + épisodes, où regarder | Clé d'API gratuite |
| [TVmaze](https://www.tvmaze.com/) | Prochain épisode des séries que vous regardez quand il n'y a pas de clé TMDb | Sans clé |
| [OMDb](https://www.omdbapi.com/) | Notes IMDb, Rotten Tomatoes et Metacritic | Clé d'API gratuite |

**Anime et donghua**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [AniList](https://anilist.co/) | Métadonnées complètes, tags, relations | Sans clé |
| [AniDB](https://anidb.net/) | Tags pondérés, références plus précises (collez l'AID) | Nom de client enregistré |
| [Kitsu](https://kitsu.app/) | Classification par âge quand AniList ne l'a pas | Sans clé |
| [Bangumi](https://bgm.tv/) | Le catalogue le plus complet pour le donghua ; noms chinois et japonais | Sans clé |
| [Shikimori](https://shikimori.one/) | Données avec les noms russes à côté du romaji et de l'anglais | Sans clé |

**Manga · Manhwa · Manhua · Comics occidentaux · Light novels**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [AniList](https://anilist.co/) | Métadonnées complètes pour le manga et apparentés | Sans clé |
| [MangaDex](https://mangadex.org/) | Métadonnées complètes + identifiant MangaDex pour le lien « nouveaux chapitres » | Sans clé |
| [Kitsu](https://kitsu.app/) | Solution de repli pour le manga | Sans clé |
| [Bangumi](https://bgm.tv/) et [Shikimori](https://shikimori.one/) | Manga et apparentés et light novels, surtout le manhua et les romans chinois | Sans clé |
| [MangaUpdates](https://www.mangaupdates.com/) | Nouveaux chapitres après celui où vous en êtes, éditeurs anglophones | Sans clé |
| [ComicVine](https://comicvine.gamespot.com/) | Comics occidentaux (Marvel, DC, Image, indés) | Clé d'API gratuite |
| [Metron](https://metron.cloud/) | Comics occidentaux, les sorties de la semaine et les arcs dans l'ordre de lecture | Compte gratuit |

**Musique**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [MusicBrainz](https://musicbrainz.org/) + [Cover Art Archive](https://coverartarchive.org/) | Titre, artiste, liste des pistes, producteurs, pochette, choix de l'édition | Sans clé |
| [iTunes](https://www.apple.com/itunes/) | Pochettes d'album jusqu'à 3000 px, titre, artiste, année, label, genre | Sans clé |
| [lrclib](https://lrclib.net/) | Paroles de chaque piste (synchronisées quand elles existent) | Sans clé |
| [Discogs](https://www.discogs.com/) | La valeur de vos disques | Jeton personnel |
| [Last.fm](https://www.last.fm/) | Synchronise vos albums les plus écoutés (marque les correspondances comme écoutées) | Clé d'API gratuite + nom d'utilisateur |

**Livres**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [OpenLibrary](https://openlibrary.org/) | Titre, auteurs, description, éditeur, ISBN, couverture | Sans clé |
| [Google Books](https://books.google.com/) | Plus d'éditions, surtout en espagnol et dans d'autres langues | Clé gratuite facultative |
| [Hardcover](https://hardcover.app/) | Série, traducteur, genres, couverture et votre bibliothèque Hardcover | Jeton personnel |

**Visual novels**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [VNDB](https://vndb.org/) | Description, autres noms, moteur, tags, captures, personnages + équipe, couvertures par région, relations, traductions | Sans clé |

**Jeux de société**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [BoardGameGeek](https://boardgamegeek.com/) | Joueurs, durée, poids, auteurs, mécaniques, catégories, couverture ; votre collection et vos parties | Jeton personnel |

**Cartes à collectionner**

| Source | Ce qu'elle remplit | Accès |
| --- | --- | --- |
| [Scryfall](https://scryfall.com/) | Magic: The Gathering, chaque impression avec son prix | Sans clé |
| [Pokémon TCG](https://pokemontcg.io/) | Cartes Pokémon par extension, avec les prix TCGplayer et Cardmarket | Sans clé |
| [YGOPRODeck](https://ygoprodeck.com/) | Cartes Yu-Gi-Oh! par extension, avec leurs prix | Sans clé |

Les figurines se saisissent à la main : aucune base de données de figurines ne propose d'API gratuite.

## Stockage

Votre bibliothèque vit dans deux dossiers du répertoire de données d'applications du système (ou à côté de l'exécutable pour la version portable) :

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
  backups/1..5/          ← 5 copies tournantes
cache/                   ← recherches de métadonnées et téléchargements, supprimable
assets/
  <Library>/<Title>/<Kind>/<file>
  Games/A Hat in Time/Covers/A Hat in Time cover.png
```

Chaque bibliothèque est son propre JSON : modifier un jeu ne réécrit que `games.json`, donc si un fichier est corrompu, les autres restent intacts. Les jaquettes, DLC, éditions, sauvegardes et captures de chaque élément sont réunies dans un dossier à son nom, si bien que parcourir `assets/` dans l'Explorateur / le Finder reste parlant.

## Raccourcis clavier

- **Ctrl+K** : recherche globale dans toutes les bibliothèques
- **Ctrl+F** : recherche dans la bibliothèque actuelle
- **Ctrl+Z / Ctrl+Maj+Z** (ou **Ctrl+Y**) : annuler / rétablir
- **Ctrl+H** : aller à l'Accueil
- **F5** : recharger les données depuis le disque
- **?** : liste complète des raccourcis
- **Clic droit** : actions rapides sur n'importe quelle carte
- **Maj+clic** : sélection multiple
- **Échap** : fermer la fenêtre / le panneau

Chaque raccourci peut être modifié ou désactivé dans **Paramètres → Raccourcis clavier**.

## Confidentialité

- **Pas de compte, pas de télémétrie, pas d'analytique.** Rien n'est envoyé où que ce soit.
- **Des connexions uniquement pour ce que vous utilisez** : les recherches de métadonnées quand vous cherchez, la vérification des mises à jour sur GitHub Releases au démarrage et, tant qu'Omnio est ouvert, une requête toutes les 15 minutes à AniList (et à TMDb si vous avez ajouté votre clé) pour le prochain épisode des séries en cours de diffusion de votre bibliothèque. Les vérifications que vous activez vous-même (prix de la liste de souhaits, nouveaux chapitres, captures Steam, statut Discord) ne tournent que lorsqu'elles sont activées, et Discord est contacté sur votre propre ordinateur, pas en ligne.
- **Les clés d'API** que vous collez dans Paramètres → Intégrations restent dans `data/settings.json` sur votre disque et ne servent qu'aux requêtes de cette source.
- **Aucun traqueur tiers** dans l'application ni dans le site HTML exporté.

## Crédits

- **Arcade → mode Grille** est une réimplémentation de [doopu/1ccTracker](https://github.com/doopu/1ccTracker) : même langage visuel et même vocabulaire de marques par case (1cc / no-miss / no-bomb / pacifist / all-clear / extra-clear), intégré au modèle de données d'Omnio.
- **Gacha → modèles animés** viennent des projets de fans qui les maintiennent : [Make Drama: MAD database](https://mad.altterisk.cc/), [Nikke-db](https://github.com/Nikke-db/Nikke-db.github.io) et [Ark-Models](https://github.com/isHarryh/Ark-Models), avec les noms de skins anglais d'Arknights tirés d'[ArknightsGameData_YoStar](https://github.com/Kengxxiao/ArknightsGameData_YoStar). Ils tournent dans les [Spine Runtimes](https://github.com/EsotericSoftware/spine-runtimes) sous la [Spine Runtimes License](http://esotericsoftware.com/spine-runtimes-license).

## Licence

[MIT](LICENSE) : libre à vous de forker, modifier et distribuer.

---

<div align="center">

**Si Omnio vous est utile, une ⭐ sur le dépôt aide d'autres personnes à le trouver.**

</div>

- Bugs / demandes de fonctionnalités → [issues](https://github.com/TonyMontania/Omnio/issues)
- Envie de contribuer ? → [CONTRIBUTING.md](CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Sécurité → [SECURITY.md](SECURITY.md)
- Référence complète champ par champ → [`docs/FIELDS.md`](docs/FIELDS.md)
- Historique des changements → [CHANGELOG.md](CHANGELOG.md) · [page des versions](https://github.com/TonyMontania/Omnio/releases)
