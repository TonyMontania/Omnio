<div align="center">

<img src="public/omnio-logo.svg" width="96" alt="Logo de Omnio">

# Omnio

[English](README.md) · **Español**

**Todos tus pasatiempos en una sola app que vive en tu computadora.**

Juegos · Música · Películas · Series · Anime · Donghua · Manga · Manhwa · Manhua · Cómics · Novelas Ligeras · Libros · Novelas Visuales · Juegos de Mesa · Figuras · Cartas Coleccionables · Arcade · Gacha

[![Descargar](https://img.shields.io/badge/Descargar-última%20versión-c9a227?style=for-the-badge)](https://github.com/TonyMontania/Omnio/releases/latest)

[![Última versión](https://img.shields.io/github/v/release/TonyMontania/Omnio?color=c9a227&label=versión)](https://github.com/TonyMontania/Omnio/releases/latest)
[![Fecha](https://img.shields.io/github/release-date/TonyMontania/Omnio?color=c9a227&label=publicada)](https://github.com/TonyMontania/Omnio/releases/latest)
[![Descargas](https://img.shields.io/github/downloads/TonyMontania/Omnio/total?color=c9a227&label=descargas)](https://github.com/TonyMontania/Omnio/releases)
[![Tests](https://github.com/TonyMontania/Omnio/actions/workflows/test.yml/badge.svg)](https://github.com/TonyMontania/Omnio/actions/workflows/test.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-c9a227)](LICENSE)

![Plataformas: Windows · macOS · Linux · Android](https://img.shields.io/badge/plataformas-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux%20%C2%B7%20Android-informational)
![Local](https://img.shields.io/badge/local-sin%20cuenta%20%C2%B7%20sin%20telemetría-success)
[![Hecho con Tauri](https://img.shields.io/badge/hecho%20con-Tauri%202-24C8DB?logo=tauri&logoColor=white)](https://tauri.app/)
[![Estrellas en GitHub](https://img.shields.io/github/stars/TonyMontania/Omnio?style=social)](https://github.com/TonyMontania/Omnio/stargazers)

</div>

**Tu propio Letterboxd, Backloggd, MyAnimeList y Goodreads en una sola app: en tu computadora y sin cuenta.**

- **16 bibliotecas más Arcade y Gacha, una sola app**: no más un sitio distinto para cada pasatiempo.
- **Metadatos con un clic desde 20 fuentes**: portadas, descripciones, listas de temas, reparto, etiquetas, precios de cartas.
- **Pensada para coleccionistas**: logros de Steam, RetroAchievements, PlayStation y Xbox, copias físicas y estantes, juegos de mesa, figuras y cartas coleccionables con lo que valen, tabla de 1cc para juegos arcade y contador de pity para juegos gacha.
- **En tu PC y en tu teléfono**: la app de Android se sincroniza con tu computadora por Wi-Fi.
- **Tuyo y sin conexión**: sin cuentas, sin nube, sin telemetría. Tu biblioteca es una carpeta de archivos JSON que te pertenece.

https://github.com/user-attachments/assets/82b0c326-aa91-4cf0-a5a1-38c2cf101782

## Contenido

- [Cómo se ve](#cómo-se-ve)
- [Instalación](#instalación)
- [¿Por qué Omnio?](#por-qué-omnio)
- [Funciones](#funciones)
- [Fuentes de metadatos](#fuentes-de-metadatos)
- [Almacenamiento](#almacenamiento)
- [Atajos de teclado](#atajos-de-teclado)
- [Privacidad](#privacidad)
- [Créditos](#créditos)
- [Licencia](#licencia)

## Cómo se ve

<table>
<tr><td colspan="2" valign="top"><img src="docs/screenshots/home.jpg" alt="Inicio de Omnio"><br><sub>Inicio: un tablero de widgets que puedes arrastrar, cambiar de tamaño y reordenar: lo que tienes en curso, un carrusel de portadas, números grandes, algo para elegir de tus pendientes y más.</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screenshots/library.jpg" alt="Biblioteca de Omnio"><br><sub>Biblioteca: navegación por portadas con filtros por estado, búsqueda, orden, agrupación y acciones en lote.</sub></td><td width="50%" valign="top"><img src="docs/screenshots/detail.jpg" alt="Página de detalle de Omnio"><br><sub>Página de detalle: banner, portada, tus datos de un vistazo y todo lo que completaron las fuentes de metadatos.</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screenshots/editor.jpg" alt="Editor de Omnio"><br><sub>Editor: pestañas para cada parte del elemento, vista previa en vivo de la tarjeta y del detalle, y metadatos con un clic desde 20 fuentes.</sub></td><td width="50%" valign="top"><img src="docs/screenshots/stats.jpg" alt="Estadísticas de Omnio"><br><sub>Estadísticas: tiempo invertido por biblioteca, distribución por estado, actividad de finalización y tus desarrolladores, distribuidoras y plataformas más frecuentes.</sub></td></tr>
</table>

## Instalación

| Sistema | La forma más rápida |
| --- | --- |
| **Windows** | [Instalador `-setup.exe`](https://github.com/TonyMontania/Omnio/releases/latest), o el `.zip` portable |
| **macOS** | [`.dmg`](https://github.com/TonyMontania/Omnio/releases/latest): `aarch64` para Apple Silicon, `x64` para Intel |
| **Linux** | [`.AppImage`](https://github.com/TonyMontania/Omnio/releases/latest), `.deb` o `.rpm` |
| **Android** | [`.apk`](https://github.com/TonyMontania/Omnio/releases/latest): se actualiza sola con cada versión |

Las versiones no están firmadas, así que Windows SmartScreen y macOS Gatekeeper muestran un aviso la primera vez que abres la app. Abajo están los detalles de cada paquete.

<details>
<summary><b>Windows: todos los paquetes</b></summary>

| Paquete | Archivo | Comando | Notas |
| --- | --- | --- | --- |
| **Instalador NSIS** | `Omnio_<version>_x64-setup.exe` | doble clic | Por usuario, sin permisos de administrador. La opción recomendada. |
| **Instalador MSI** | `Omnio_<version>_x64_en-US.msi` | `msiexec /i Omnio_<version>_x64_en-US.msi /qb` | Para despliegues con directivas de grupo / SCCM / Intune. |
| **ZIP portable** | `Omnio_<version>_windows-portable.zip` | descomprimir y ejecutar `omnio.exe` | Windows 10 21H2+ y todos los Windows 11 ya traen WebView2. En versiones más viejas instala una vez el [runtime Evergreen](https://developer.microsoft.com/microsoft-edge/webview2/); si no, `omnio.exe` se cierra enseguida sin abrir ninguna ventana. |

Los datos se guardan en `%APPDATA%\com.omnio.app\` (la versión portable los guarda junto a `omnio.exe`).

</details>

<details>
<summary><b>macOS: todos los paquetes</b></summary>

| Paquete | Archivo | Comando | Notas |
| --- | --- | --- | --- |
| **DMG (Apple Silicon)** | `Omnio_<version>_aarch64.dmg` | arrastrar a Aplicaciones | Para Macs M1 / M2 / M3 / M4. |
| **DMG (Intel)** | `Omnio_<version>_x64.dmg` | arrastrar a Aplicaciones | Para Macs anteriores a Apple Silicon. |

La primera vez en macOS 14 Sonoma o anterior: clic derecho en **Abrir** → **Abrir**. En macOS 15 Sequoia ese atajo ya no existe, así que ejecuta una vez desde la Terminal:

```bash
xattr -cr /Applications/Omnio.app
open /Applications/Omnio.app
```

`xattr -cr` quita la marca de cuarentena que Gatekeeper le pone a la descarga. El mismo comando sirve en versiones anteriores de macOS si prefieres no usar el clic derecho.

Los datos se guardan en `~/Library/Application Support/com.omnio.app/`.

</details>

<details>
<summary><b>Linux: todos los paquetes</b></summary>

| Paquete | Archivo | Comando | Notas |
| --- | --- | --- | --- |
| **AppImage** | `omnio_<version>_amd64.AppImage` | `chmod +x omnio_<version>_amd64.AppImage && ./omnio_<version>_amd64.AppImage` | Universal. Debian / Ubuntu 22.04+ necesitan `libfuse2` (`sudo apt install libfuse2`). ¿Sin FUSE? Ejecútalo con `./omnio_<version>_amd64.AppImage --appimage-extract-and-run`. |
| **Paquete Debian** | `omnio_<version>_amd64.deb` | `sudo dpkg -i omnio_<version>_amd64.deb` | Debian, Ubuntu, Mint, Pop!_OS, elementary. |
| **Paquete RPM** | `omnio-<version>-1.x86_64.rpm` | `sudo dnf install ./omnio-<version>-1.x86_64.rpm` | Fedora, RHEL, CentOS Stream, Rocky, Alma, openSUSE. |

Los datos se guardan en `~/.local/share/com.omnio.app/`.

</details>

¿Quieres compilarla tú? Mira [CONTRIBUTING.md → Running locally](CONTRIBUTING.md#running-locally).

## ¿Por qué Omnio?

| | Sitios de seguimiento | Planillas | **Omnio** |
| --- | :---: | :---: | :---: |
| Todos tus pasatiempos en un lugar | Un sitio por pasatiempo | ✓ | ✓ |
| Portadas y metadatos completados automáticamente | ✓ | — | ✓ |
| Funciona sin conexión | — | ✓ | ✓ |
| No necesita cuenta | — | ✓ | ✓ |
| Tus datos quedan en tu disco | — | ✓ | ✓ |
| Importa desde MAL, AniList, Steam, Letterboxd, Goodreads… | En parte | — | ✓ |
| Gratis y de código abierto | Depende | — | ✓ |

## Funciones

<table>
<tr>
<td width="33%" valign="top">

**Registrar**

- **16 bibliotecas**: Juegos · Música · Películas · Series · Anime · Donghua · Manga · Manhwa · Manhua · Cómics Occidentales · Novelas Ligeras · Libros · Novelas Visuales · Juegos de Mesa · Figuras · Cartas Coleccionables, con Arcade y Gacha en la misma lista
- **Editor con pestañas**, una tarjeta por sección y vista previa en vivo de la tarjeta y del detalle; elige qué campos muestra cada biblioteca y las pestañas vacías desaparecen
- **Vistas**: cuadrícula, lista, compacta, Kanban por estado, línea de tiempo por año de lanzamiento y un diario de lo que agregaste y terminaste
- **Campos personalizados** por biblioteca, en el editor y, si quieres, como etiqueta en la tarjeta
- **Acciones en lote**: selecciona varias tarjetas para cambiar estado, calificación, etiquetas o grupos, o moverlas a otra biblioteca
- **Jerarquía de etiquetas**: anida etiquetas (`jrpg → turn-based`); filtrar por la madre incluye todas sus descendientes
- **Puntuación a tu manera**: 5 estrellas con medias, 5 estrellas enteras, de 1 a 10 o de 1 a 100, por biblioteca
- **Tus propios estados** por biblioteca, como "Rejugando" o "Esperando la secuela"
- **Tier lists**: ordena una biblioteca en filas de S a D y guárdalas como imagen
- **Plantillas de elementos**: guarda los valores que quieres precargados en cada categoría
- **Listas**: listas ordenadas que mezclan elementos de todas las bibliotecas

</td>
<td width="33%" valign="top">

**Descubrir**

- **Metadatos y portadas con un clic** desde 20 fuentes (ver abajo), eligiendo campo por campo qué conservar. Se guardan en caché local por 24 h
- **Agregado rápido** desde la barra lateral, o pega una URL de IGDB / TMDb / AniList / VNDB / Steam en el campo del título y el buscador se abre con los datos cargados
- **Búsqueda global (Ctrl+K)** en todas las bibliotecas, con operadores (`favorite:true`, `year:>2020`, `status:playing`)
- **Panel de inicio con widgets**: Sigue donde quedaste, En emisión, Esta semana, Carrusel de portadas, Números grandes, Un día como hoy, Distribución de calificaciones, Lo mejor del año, Géneros destacados, Elegir de tus pendientes y más. Arrastra, cambia el tamaño y agrega rápido desde la barra lateral
- **Calendario de lanzamientos**: próximos lanzamientos y fechas de emisión, exportable a iCal
- **Lo que está en emisión**: cuenta regresiva al próximo episodio en las tarjetas de anime, explorador de temporada en AniList y notificaciones de escritorio opcionales para episodios nuevos
- **Elegir al azar**: deja que Omnio elija lo próximo de tus pendientes
- **Dónde ver, tráilers y puntajes de la crítica** para películas y series, openings y endings para el anime
- **Línea de tiempo de franquicias** entre bibliotecas, por secciones o como diagrama libre
- **Estadísticas**: distribución por categoría + mapa de actividad, matriz de géneros entre bibliotecas, gráfico mensual de agregados y terminados, lo mejor calificado / artistas / géneros / sellos / desarrolladores / distribuidoras / plataformas
- **Comparar dos títulos** lado a lado, y abrir títulos al costado de la lista en vista dividida

</td>
<td width="33%" valign="top">

**Tus datos son tuyos**

- **Totalmente local**: sin cuentas, sin telemetría, sin analíticas
- **Importar**: MAL / AniList (archivo o usuario), Kitsu, Shikimori, VNDB, Steam, Playnite, GOG Galaxy, juegos instalados de Steam / GOG / Epic, Letterboxd, IMDb, Trakt.tv, Plex / Jellyfin / Kodi, Backloggd, Serializd, Yamtrack, Tonkatsu Box, Spotify, Apple Music, RateYourMusic, Last.fm, ListenBrainz, Discogs, carpetas de música, Goodreads, StoryGraph, Hardcover, Calibre, Kobo / KOReader, subrayados de Kindle, Komga / Kavita, Mihon / Tachiyomi, BoardGameGeek, BG Stats, Obsidian, Notion, Excel / CSV / TXT
- **Exportar**: sitio HTML estático con feed RSS, notas Markdown / bóveda de Obsidian, XML de MAL, CSV para Letterboxd y Goodreads, catálogo PDF de tu colección, iCal del calendario de lanzamientos, CSV por categoría, imágenes para compartir y Resumen del año
- **Copias de seguridad rotativas**: 5 instantáneas automáticas por guardado, restaura la que quieras; copia programada opcional a una carpeta (Dropbox, OneDrive…) y copias protegidas con contraseña
- **Herramientas de limpieza**: buscar duplicados, unificar variantes de géneros y roles, revisar campos vacíos, arreglar portadas rotas, revisar qué álbumes te faltan de la discografía de un artista
- **Se actualiza sola**: descarga la versión que corresponde a cómo instalaste Omnio, verifica su SHA-256, la instala y se vuelve a abrir
- **Interfaz en inglés, español, portugués de Brasil y francés**
- **Proxy HTTP** para todas las solicitudes salientes
- **11 temas × 8 colores de acento** (o el color que elijas): Dark / Light / AMOLED / Nord / Tokyo Night / Solarized / Dracula / Catppuccin / Rosé Pine / Gruvbox / Everforest, más tu propio CSS
- **Bloqueo con PIN, opciones de accesibilidad y control con gamepad**

</td>
</tr>
</table>

**Para coleccionistas**

- **Juegos de Mesa**: jugadores, duración, peso, diseñadores y mecánicas, un registro de cada partida con su ganador, datos de BoardGameGeek e importación de tu colección de BGG o de BG Stats
- **Figuras**: fabricante, línea, escala, escultor, reservas con su fecha de salida y lo que gastaste
- **Cartas Coleccionables**: Magic, Pokémon y Yu-Gi-Oh! por impresión, con copias, foil, estado y valor de mercado desde Scryfall, Pokémon TCG y YGOPRODeck
- **Copias físicas**: juegos en caja por consola y región, tomos de manga en tu estante con lo que falta, y cuánto valen tus discos en Discogs
- **Arcade**: registro de puntajes y 1cc para shmups y juegos arcade, con planillas como las que comparten los jugadores, tableros de Touhou listos para agregar, partidas completadas desde replays de Touhou, récords mundiales al lado de tu mejor marca, videos de cada partida y la tabla como imagen
- **Gacha**: pity por banner con el 50/50 y el spark, fichas con copias y nivel de duplicado, páginas de personajes y armas con habilidades e historias, deseados, un planificador de tiradas, un calendario de banners, eventos y cumpleaños, estadísticas de suerte con una línea de tiempo de tiradas top, e importación del historial de tiradas de Genshin Impact, Honkai: Star Rail, Zenless Zone Zero y Wuthering Waves desde el enlace del juego o un archivo UIGF. Perfiles listos para Genshin, Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Endfield, NIKKE y Make Drama
- **Logros**: la lista completa de Steam con íconos y rareza, tus fechas de desbloqueo desde Steam, RetroAchievements, PlayStation y Xbox, separadas por DLC
- **Tiempo de juego**: vincula un juego a su ejecutable y Omnio cuenta el tiempo mientras está abierto
- **App de Android**: pantallas pensadas para el tacto, sincronización por Wi-Fi con tu PC registro por registro y actualizaciones con cada versión
- **Extras de escritorio**: Discord Rich Presence, iniciar con Windows, ícono en la bandeja y un atajo global para Agregado rápido

## Fuentes de metadatos

Haz clic en el botón **↗** del panel "Obtener metadatos" para buscar, elegir y completar automáticamente. Las claves de API (solo para las fuentes que las piden) van en **Configuración → Integraciones**. La tabla completa de qué campo completa cada fuente está en [`docs/FETCHER_FIELDS.md`](docs/FETCHER_FIELDS.md).

Las fuentes están agrupadas por la biblioteca que alimentan. Lo marcado como *Sin clave* funciona de entrada.

**Juegos**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [IGDB](https://www.igdb.com/) | Metadatos completos + tipo de obra deducido (Remake / Remaster / Port…) | Client ID + Secret de Twitch (gratis) |
| [SteamGridDB](https://www.steamgriddb.com/) | Portadas, banners, logos, imágenes principales | Clave de API gratuita |
| [PCGamingWiki](https://www.pcgamingwiki.com/) | Rutas de partidas guardadas y configuración por sistema | Sin clave |

**Películas y series**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [TMDb](https://www.themoviedb.org/) | Títulos, reparto, equipo, fondos, duración, temporadas + episodios, dónde ver | Clave de API gratuita |
| [TVmaze](https://www.tvmaze.com/) | Próximo episodio de las series que estás viendo cuando no hay clave de TMDb | Sin clave |
| [OMDb](https://www.omdbapi.com/) | Puntajes de IMDb, Rotten Tomatoes y Metacritic | Clave de API gratuita |

**Anime y donghua**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [AniList](https://anilist.co/) | Metadatos completos, etiquetas, relaciones | Sin clave |
| [AniDB](https://anidb.net/) | Etiquetas con peso, referencias más precisas (pega el AID) | Nombre de cliente registrado |
| [Kitsu](https://kitsu.app/) | Clasificación por edad cuando AniList no la tiene | Sin clave |
| [Bangumi](https://bgm.tv/) | El catálogo más completo de donghua; nombres en chino y japonés | Sin clave |
| [Shikimori](https://shikimori.one/) | Datos con nombres en ruso junto al romaji y el inglés | Sin clave |

**Manga · Manhwa · Manhua · Cómics Occidentales · Novelas Ligeras**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [AniList](https://anilist.co/) | Metadatos completos para manga y similares | Sin clave |
| [MangaDex](https://mangadex.org/) | Metadatos completos + ID de MangaDex para el enlace a "capítulos nuevos" | Sin clave |
| [Kitsu](https://kitsu.app/) | Alternativa para manga | Sin clave |
| [Bangumi](https://bgm.tv/) y [Shikimori](https://shikimori.one/) | Manga y similares y novelas ligeras, sobre todo manhua y novelas chinas | Sin clave |
| [MangaUpdates](https://www.mangaupdates.com/) | Capítulos nuevos después del que vas, editoriales en inglés | Sin clave |
| [ComicVine](https://comicvine.gamespot.com/) | Cómics Occidentales (Marvel, DC, Image, independientes) | Clave de API gratuita |
| [Metron](https://metron.cloud/) | Cómics Occidentales, los lanzamientos de la semana y arcos en orden de lectura | Cuenta gratuita |

**Música**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [MusicBrainz](https://musicbrainz.org/) + [Cover Art Archive](https://coverartarchive.org/) | Título, artista, lista de temas, productores, portada, selector de edición | Sin clave |
| [iTunes](https://www.apple.com/itunes/) | Portadas de álbum de hasta 3000 px, título, artista, año, sello, género | Sin clave |
| [lrclib](https://lrclib.net/) | Letra de cada tema (sincronizada cuando existe) | Sin clave |
| [Discogs](https://www.discogs.com/) | Cuánto valen tus discos | Token personal |
| [Last.fm](https://www.last.fm/) | Sincroniza tus álbumes más escuchados (marca como escuchados los que coinciden) | Clave de API gratuita + usuario |

**Libros**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [OpenLibrary](https://openlibrary.org/) | Título, autores, descripción, editorial, ISBN, portada | Sin clave |
| [Google Books](https://books.google.com/) | Más ediciones, sobre todo en español y otros idiomas | Clave gratuita opcional |
| [Hardcover](https://hardcover.app/) | Saga, traductor, géneros, portada y tu biblioteca de Hardcover | Token personal |

**Novelas Visuales**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [VNDB](https://vndb.org/) | Descripción, alias, motor, etiquetas, capturas, personajes + equipo, portadas por región, relaciones, traducciones | Sin clave |

**Juegos de Mesa**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [BoardGameGeek](https://boardgamegeek.com/) | Jugadores, duración, peso, diseñadores, mecánicas, categorías, portada; tu colección y partidas | Token personal |

**Cartas Coleccionables**

| Fuente | Qué completa | Acceso |
| --- | --- | --- |
| [Scryfall](https://scryfall.com/) | Magic: The Gathering, cada impresión con su precio | Sin clave |
| [Pokémon TCG](https://pokemontcg.io/) | Cartas de Pokémon por edición, con precios de TCGplayer y Cardmarket | Sin clave |
| [YGOPRODeck](https://ygoprodeck.com/) | Cartas de Yu-Gi-Oh! por edición, con precios | Sin clave |

Las figuras se cargan a mano: ninguna base de datos de figuras ofrece una API gratuita.

## Almacenamiento

Tu biblioteca vive en dos carpetas dentro de la carpeta de datos de la app del sistema (o junto al ejecutable en la versión portable):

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
  backups/1..5/          ← 5 instantáneas rotativas
cache/                   ← búsquedas de metadatos y descargas, se puede borrar
assets/
  <Biblioteca>/<Título>/<Tipo>/<archivo>
  Juegos/A Hat in Time/Portadas/A Hat in Time cover.png
```

Cada biblioteca es su propio JSON: editar un juego solo reescribe `games.json`, así que si un archivo se daña, los demás quedan intactos. Las portadas, DLC, ediciones, partidas guardadas y capturas de cada elemento están juntas en una carpeta con su nombre, y las carpetas de biblioteca y de tipo van en el idioma de la interfaz, así que `assets/` se entiende al abrirla en el Explorador / Finder.

## Atajos de teclado

- **Ctrl+K**: búsqueda global en todas las bibliotecas
- **Ctrl+F**: buscar en la biblioteca actual
- **Ctrl+Z / Ctrl+Shift+Z** (o **Ctrl+Y**): deshacer / rehacer
- **Ctrl+H**: ir al Inicio
- **F5**: recargar los datos desde el disco
- **?**: guía completa de atajos
- **Clic derecho**: acciones rápidas en cualquier tarjeta
- **Shift + clic**: selección múltiple
- **Esc**: cerrar ventana / panel

Todos los atajos se pueden cambiar o desactivar en **Configuración → Atajos de teclado**.

## Privacidad

- **Sin cuentas, sin telemetría, sin analíticas.** No se envía nada a ningún servidor propio.
- **Solo se conecta para lo que usas**: búsquedas de metadatos cuando buscas, la búsqueda de actualizaciones en GitHub Releases al abrir la app y, mientras Omnio está abierto, una consulta cada 15 minutos a AniList (y a TMDb, si cargaste tu clave) por el próximo episodio de las series en emisión de tu biblioteca. Las consultas que activas tú (precios de la lista de deseos, capítulos nuevos, capturas de Steam, estado en Discord) solo corren mientras están encendidas, y Discord se contacta en tu propia computadora, no por internet.
- **Las claves de API** que pegas en Configuración → Integraciones se guardan en `data/settings.json` en tu disco y solo se usan para las solicitudes a esa fuente.
- **Sin rastreadores de terceros** ni en la app ni en el sitio HTML exportado.

## Créditos

- **Arcade → modo cuadrícula** es una reimplementación de [doopu/1ccTracker](https://github.com/doopu/1ccTracker): el mismo lenguaje visual y las mismas marcas por celda (1cc / sin perder vidas / sin bombas / pacifista / todo completado / extra completado), integrado al modelo de datos de Omnio.

## Licencia

[MIT](LICENSE): puedes hacer forks, modificarla y distribuirla libremente.

---

<div align="center">

**Si Omnio te resulta útil, una ⭐ en el repositorio ayuda a que otras personas lo encuentren.**

</div>

- Errores / pedidos de funciones → [issues](https://github.com/TonyMontania/Omnio/issues)
- ¿Quieres colaborar? → [CONTRIBUTING.md](CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Seguridad → [SECURITY.md](SECURITY.md)
- Referencia completa de cada campo → [`docs/FIELDS.md`](docs/FIELDS.md)
- Historial de cambios → [CHANGELOG.md](CHANGELOG.md) · [página de versiones](https://github.com/TonyMontania/Omnio/releases)
