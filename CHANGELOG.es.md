# Historial de cambios

Versión en español de las notas de cada versión, la que muestra Omnio cuando la interfaz está en español. La referencia es [CHANGELOG.md](CHANGELOG.md), que también es el texto de cada [versión en GitHub](https://github.com/TonyMontania/Omnio/releases).

## v0.6.2 — 2026-12-18

Obtener metadatos reúne en un solo lugar todas las fuentes de cada biblioteca, con VGMdb y los créditos de cada canción para la música. Los personajes de Gacha y sus fichas ahora se ven como en cada juego, con los materiales para subir a cada personaje, y los logros se ven como en la plataforma de la que vienen.

### Novedades

#### Obtener metadatos

- **Todas las fuentes en un solo panel.** SteamGridDB y PCGamingWiki ahora están junto a IGDB en Obtener metadatos para juegos, y cada una abre una ventana para completar su parte: portadas, banners y logos desde SteamGridDB, y las carpetas de partidas guardadas y de configuración desde PCGamingWiki. También siguen en las pestañas Imágenes y Juego y logros.
- **Steam, logros y speedrun.com para juegos.** La ventana de Steam trae las calificaciones de Steam Deck y ProtonDB y lista tus capturas nuevas de Steam para importarlas. La ventana de logros los importa o sincroniza desde Steam, Xbox, PlayStation o RetroAchievements. La ventana de speedrun.com agrega tus mejores marcas personales y marca las que ya tienes.
- **VGMdb para música.** VGMdb se abre en una ventana propia, ya buscando el álbum. Abre el álbum y pulsa Usar este álbum en Omnio: llegan el título, el título en japonés, los compositores, la fecha de lanzamiento, el sello, los discos, la lista de canciones en inglés y la portada en tamaño completo. Los créditos que VGMdb muestra por canción (compositor, arreglista, letra, voz, instrumentos) aparecen debajo de cada canción, y quien canta o compone pasa a ser el artista de esa canción.
- **Más fuentes para manga y música.** Editoriales en inglés y en español (MangaUpdates y Wikipedia) para manga, letras de cada canción (LRCLIB) y búsqueda de portadas en Apple Music, Deezer, Bandcamp y más tiendas (Music Hoarders) para música.
- **Resultados en una grilla de portadas, el más parecido primero.** Las fuentes que devuelven imágenes muestran los resultados en una grilla, ordenados según cuánto coinciden con lo que escribiste, con una insignia de coincidencia exacta. Cada fuente ahora devuelve hasta 40 resultados, y agregar el año entre paréntesis, como en "Berserk (2016)", elige el correcto.
- **Logos en cada fuente,** para recorrer rápido una lista larga de fuentes.
- **Errores que se explican solos.** Cuando una fuente falla, Omnio dice qué pasó, por qué y qué hacer, en tu idioma: sin conexión, la fuente tardó demasiado, una clave rechazada o que falta, demasiadas solicitudes, la fuente con problemas, y más. El mensaje original queda en Detalles.

#### Gacha

- **Tarjetas que se ven como en el juego.** Cada tarjeta de personaje sigue a su juego: Arknights muestra la clase, la rareza, la fase de élite, el potencial y el anillo de nivel; Endfield su clase, potencial, elemento y nivel; Genshin Impact, Honkai: Star Rail, Wuthering Waves y Zenless Zone Zero el elemento (con la senda o la especialidad), la constelación, eidolon, secuencia o mindscape y la franja de nivel de cada juego. Los nombres largos ocupan dos líneas, y los botones de la tarjeta aparecen al pasar el mouse por encima.
- **Fichas de personaje con el estilo del juego.** La parte de arriba de la ficha muestra el arte oficial, la rareza, los íconos de clase y elemento, y el nivel, la fase de élite o de ascensión y los duplicados, que puedes cambiar ahí mismo.
- **Cambia la imagen de la tarjeta.** Elige cualquier atuendo oficial de un operador de Arknights, o cualquier imagen de la galería con Usar como imagen, y vuelve a la original cuando quieras. Una imagen propia se puede arrastrar para ubicarla y hacerle zoom en Imagen de la carta, y la tarjeta y la ficha mantienen ese encuadre.
- **Materiales para todo.** La pestaña Materiales suma lo que necesita un personaje, separado en ascensión, subir de nivel y habilidades: talentos en Genshin Impact, trazas en Honkai: Star Rail, habilidades y forte en Wuthering Waves, promoción, habilidades y habilidad principal en Zenless Zone Zero, promociones de élite, niveles de habilidad y maestrías en Arknights, y habilidades, talentos y habilidades de base en Endfield. Los personajes que ya cargaste se actualizan una vez para sumarlos. Cada lista empieza por la moneda, sigue el orden del inventario del juego y enmarca cada objeto con el color de su rareza.
- **Una barra de arriba como en las demás bibliotecas.** Búsqueda (Ctrl+F), Filtros (los que tienes o te faltan, rareza, elemento y clase), una tuerca con el orden y lo que muestran cada tarjeta y el encabezado del juego, y un menú con las acciones del juego.
- **Más campos para cada juego.** Elige qué muestran la tarjeta del juego y su encabezado: tiradas, nivel del jugador, moneda, tickets, tiradas disponibles, tiradas top, pity promedio, historial del 50/50, cantidad de personajes, cuentas y la última tirada. Las mismas opciones están en Configuración, Campos de la biblioteca.
- **Tickets especiales en el planificador.** Puedes contar los tickets extra de cada juego (Destinos Conocidos, Pases de Star Rail, Boopons, Mareas Brillantes, los permisos de diez tiradas y Kernel de Arknights, y más), y agregar los tuyos, como los tickets de eventos, con cuántas tiradas vale cada uno.

#### Logros

- **Los logros se ven como en su plataforma.** Los trofeos de PlayStation vienen en bronce, plata, oro y platino, con la cantidad de cada uno y el progreso de trofeos del juego; Xbox muestra el gamerscore con su G; Steam muestra los obtenidos sobre el total, con una barra de rareza por logro y un brillo en los raros; RetroAchievements muestra los puntos, los RetroPoints y el tipo de logro.

#### Biblioteca y ficha

- **Eliminar desde la ficha.** El menú Más acciones de la ficha de todas las bibliotecas ahora tiene Eliminar, con la confirmación de siempre.
- **Las web novels tienen su lugar.** Configuración, Bibliotecas y la biblioteca de Novelas Ligeras vacía avisan que las web novels también van ahí, y el editor explica la opción de Formato.
- **Artistas del álbum como chips.** El campo Artista de un álbum lleva un artista por chip. Los álbumes con muchos artistas muestran los dos primeros y la cantidad restante en las tarjetas y en el encabezado de la ficha ("Keiichi Okabe, Keigo Hoashi +5"), con todos al pasar el mouse y como chips en el Resumen.

### Correcciones

- **Las bandas sonoras conservan su lista de canciones.** Los álbumes de tipo OST ocultaban la lista de canciones y el sello en el editor, y perdían las canciones, el sello y los géneros al guardar.
- **Los álbumes conservan su cantidad de discos.** Solo se guardaba si el formato era Físico o Ambos, así que la lista de canciones de un álbum digital de varios discos quedaba en un solo bloque. La cantidad de discos de MusicBrainz o VGMdb ahora también se carga.
- **La lista de canciones conserva sus títulos en una ventana angosta.** La columna del título podía achicarse hasta desaparecer; ahora la tabla se desplaza hacia los costados.
- **Las descargas de portadas respetan la configuración del proxy,** como cualquier otra solicitud.
- **Los operadores de Arknights tienen la rareza correcta,** como Pramanix the Prerita con 6 estrellas, y los datos correctos cuando dos operadores comparten parte del nombre.
- **Las imágenes de Gacha siempre cargan.** Ahora aparecen los íconos de habilidades, talentos y materiales de Endfield que faltaban, y la tabla de banners ya no corta las columnas de rareza top y spark. Los atuendos de Arknights que faltan en la fuente habitual de imágenes cargan desde una segunda, y las tarjetas de Endfield usan el arte de medio cuerpo del juego en lugar de una cara con zoom.

### Ayuda y comentarios

- **¿Encontraste un error o tienes una idea?** Reporta los errores con un [reporte de error](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) y envía tus sugerencias con una [solicitud de función](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), las dos en GitHub.

## v0.6.1 — 2026-12-13

Una versión pequeña con dos correcciones.

### Correcciones

- **Las bibliotecas nuevas aparecen para todos.** Si alguna vez activaste o desactivaste una biblioteca en Configuración, o elegiste tus bibliotecas en la pantalla de bienvenida, Novelas Ligeras, Juegos de Mesa, Figuras y Cartas Coleccionables quedaban ocultas, tanto en la barra lateral como en Mover a otra biblioteca. Ahora se activan una vez al actualizar; si desactivas alguna que no quieres, queda desactivada. Además, ya puedes desactivar Donghua aunque Anime esté activada.
- **Editar un texto en el mapa de una franquicia conserva el resto del mapa.** Cambiarle el nombre a una flecha podía borrar las tarjetas del mapa, y editar una etiqueta de texto podía borrar sus flechas. Además, hacer doble clic en el mapa ya no lo acerca.

### Ayuda y comentarios

- **¿Encontraste un error o tienes una idea?** Reporta los errores con un [reporte de error](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) y envía tus sugerencias con una [solicitud de función](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), las dos en GitHub.
- **Perdón por la actualización repentina.** La 0.6.0 salió hace apenas unas horas, pero estos dos errores podían ocultar tus bibliotecas nuevas o borrar parte del mapa de una franquicia, así que no podían esperar.

## v0.6.0 — 2026-12-13

Omnio 0.6.0 es la versión más grande hasta ahora. Suma cuatro bibliotecas, una sección Gacha completa, portugués y francés, logros de cuatro plataformas, más de veinte importadores nuevos y un editor y una Configuración más claros. Primero lo más importante; después, cada novedad, cambio y corrección, agrupados por área.

### Lo más importante

- **Cuatro bibliotecas nuevas.** Novelas Ligeras (también para novelas web, que puedes marcar como tales), Juegos de Mesa, Figuras y Cartas Coleccionables se suman a la barra lateral. Los juegos de mesa guardan cada partida con sus jugadores y su ganador y se completan desde BoardGameGeek. Las figuras registran fabricante, línea, escala, escultor y reservas. Las cartas se buscan por impresión en Magic, Pokémon y Yu-Gi-Oh! y suman lo que vale tu colección.
- **Gacha.** Pity por banner, tu plantel, páginas de personajes y armas con habilidades, materiales, historias y modelos animados, un planificador de tiradas, un calendario de banners y eventos, estadísticas de suerte y tu historial de tiradas importado del juego, para Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Arknights: Endfield, NIKKE y Make Drama: MAD.
- **Logros de Steam, RetroAchievements, PlayStation y Xbox,** con la fecha de cada desbloqueo, separados entre el juego base y cada DLC. Vincula un juego a su ejecutable y Omnio también cuenta tu tiempo de juego.
- **Portugués y francés.** Toda la interfaz está disponible en portugués de Brasil y en francés, además de inglés y español.
- **Un editor y una Configuración más claros.** Cada sección del editor es una tarjeta con su título y una explicación corta, las etiquetas tienen bordes rectos, las opciones Sí / No son un solo control, y eliges qué campos muestra cada biblioteca. Cada página de Configuración está agrupada por tema, con una opción por línea al lado de su control.
- **Arcade, rehecho.** Planillas como las que comparten los jugadores, tableros de Touhou listos para agregar, partidas completadas desde replays de Touhou, récords mundiales al lado de tu mejor marca y un video para cada partida.
- **Trae tu biblioteca desde cualquier lado.** Importadores nuevos para Kitsu, Shikimori, Playnite, GOG Galaxy, Plex, Jellyfin y Kodi, Calibre, Kobo y KOReader, Hardcover, Apple Music, Komga y Kavita, Mihon y Tachiyomi, BoardGameGeek, BG Stats, Yamtrack, Tonkatsu Box, Goodreads, Obsidian y Notion, y listas por usuario de MyAnimeList, AniList y VNDB.
- **Mucho más rápido con bibliotecas grandes.** Las tarjetas se dibujan de a una página y las imágenes se cargan como copias chicas, así que una biblioteca de 1.500 juegos abre unas diez veces más rápido.

### Novedades

#### Bibliotecas nuevas y colecciones

- **Biblioteca de Juegos de Mesa.** Jugadores, duración, peso, diseñadores y mecánicas, un registro de cada partida con jugadores y ganador, lo que pagaste, datos de BoardGameGeek con tu propio token, e importación de tu colección de BoardGameGeek o de una exportación de BG Stats.
- **Biblioteca de Figuras.** Personaje, obra de origen, fabricante, línea, escala, altura, escultor y código de barras, si sigue en su caja, reservas con su fecha de salida, y lo que pagaste y gastaste en total.
- **Biblioteca de Cartas Coleccionables.** Busca cartas de Magic (Scryfall), Pokémon TCG y Yu-Gi-Oh! (YGOPRODeck) por impresión, y se completan edición, número, rareza, tipo, ilustrador, texto, imagen y precio de mercado. Anota copias, foil, estado e idioma, actualiza el precio de una carta desde su ficha y mira cuánto vale tu colección.
- **Configuración para las bibliotecas de colección.** Juegos de Mesa, Figuras y Cartas Coleccionables tienen sus propios campos de tarjeta en Configuración (título, estado, detalles, puntuación, etiquetas), se ordenan por estado y por valor (precio pagado, o valor de mercado en las cartas), y Aleatorio puede elegir un juego de mesa que tienes pero no jugaste. El importador de Excel / CSV lee su estado, precio pagado, tienda, copias, edición y fabricante.
- **Biblioteca de Novelas Ligeras.** Para novelas ligeras y novelas web, que se siguen como el manga: volúmenes, capítulos, autores, estado de publicación y relecturas. AniList (buscando solo novelas) y Kitsu las completan, el autocompletado de AniList y los avisos de capítulos nuevos de MangaUpdates también funcionan con ellas, e importar desde MyAnimeList o AniList trae tus novelas ligeras aquí en lugar de dejarlas afuera. Al exportar para MyAnimeList van en la lista de manga.
- **Novela ligera o novela web.** Cada entrada de Novelas Ligeras se puede marcar como una u otra; las novelas web lo muestran en su tarjeta.
- **Colección física de juegos.** Los juegos tienen una lista de Copias físicas (Detalles, Propiedad): una fila por copia en caja, con su consola, región (NTSC-U, PAL, NTSC-J…), formato, qué incluye (sellado, completo en caja, suelto…) y el estado de la caja. Colección física, en el menú de la biblioteca de Juegos, muestra cada copia estante por estante, un grupo por consola. El campo se puede apagar en Campos de la biblioteca.
- **Tomos físicos de manga, manhwa, manhua, cómics y novelas ligeras.** Toca los tomos que tienes en el estante o escribe rangos, agrega la editorial y el precio de la edición, y mira qué te falta. La vista Tomos físicos lista cada serie con sus huecos, como una lista de compras.
- **Valor de tus discos.** Mira cuánto valen tus discos en Discogs. Los álbumes se vinculan a tu colección de Discogs y se valúan al precio de la copia más barata a la venta, con el total y la estimación de Discogs para toda tu colección.
- **Catálogo en PDF.** Configuración, Datos puede guardar tu colección como PDF: todo, lo que tienes o solo las copias físicas, de una biblioteca o lista. El diseño de inventario muestra la portada, formato, estado, fecha de compra y precio de cada copia con los totales al final (útil para el seguro); el de galería muestra las portadas. Elige "Guardar como PDF" en la ventana de impresión.

#### Juegos

- **Logros de Steam y RetroAchievements.** Importa la lista completa de logros de un juego desde Steam, con los nombres en tu idioma, íconos y qué tan raro es cada uno. Con tu cuenta de Steam o RetroAchievements vinculada en Configuración, Integraciones, los desbloqueos llegan con su fecha y hora exactas. Los logros se separan entre el juego base y cada DLC, y la página del juego los muestra como lista, cuadrícula de íconos o líneas compactas. Los logros ocultos quedan tapados hasta que los desbloqueas o los tocas.
- **Trofeos de PlayStation y logros de Xbox.** La lista de un juego también puede venir de tu cuenta de PlayStation o Xbox, con la fecha de cada desbloqueo: elige el juego de tu cuenta en Juego y logros, Lista de logros. Los trofeos muestran su grado (platino, oro, plata, bronce) y rareza, y la lista se actualiza al abrir el juego. PlayStation usa el token NPSSO de tu sesión de playstation.com (Sony no tiene API pública, así que esta es no oficial y puede dejar de funcionar), Xbox una clave gratuita de OpenXBL.
- **Tiempo de juego desde el ejecutable.** Vincula un juego a su .exe y Omnio cuenta el tiempo mientras está abierto. Omnio nunca abre el juego.
- **Ediciones de juegos y portadas extra.** Un juego puede tener varias ediciones, cada una con su portada, guardar portadas extra además de la principal, y sus DLC y expansiones se muestran con portada en cuadrícula o en lista.
- **Precios de la lista de deseos.** Marca un juego como En mi lista de deseos y, una vez al día mientras Omnio está abierto, obtiene su mejor precio actual, su mínimo histórico y un enlace a la oferta; recibes una notificación cuando baja. Los precios vienen de CheapShark en dólares, o de IsThereAnyDeal en la moneda de tu país con su clave gratuita. El widget "Ofertas de juegos" del Inicio muestra primero tu lista de deseos, y la notificación se puede apagar en Configuración, Comportamiento.
- **Mejores marcas de speedrun.** Agrega tu usuario de speedrun.com en Configuración, Integraciones, y la pestaña Juego y logros puede importar tus mejores marcas en ese juego: categoría, tiempo, puesto y fecha, cada una con enlace a la partida. Actualizar desde speedrun.com trae los tiempos nuevos. Solo se envía el usuario.
- **Steam Deck y ProtonDB, completados por ti.** Un juego con enlace a la tienda de Steam tiene un botón Buscar en Steam y ProtonDB al lado de sus campos de compatibilidad: completa la categoría Deck Verified de Valve y el nivel de la comunidad de ProtonDB de una vez. Solo se envía el id de la app en Steam.
- **Capturas de Steam en la galería del juego.** Un juego con enlace a la tienda de Steam tiene un botón Traer desde Steam en su galería de capturas que copia las capturas que Steam le sacó (F12) y que todavía no están. También puede pasar solo al abrir un juego (Configuración, Integraciones). Solo en la app de escritorio.
- **Importar desde Playnite.** Exporta tu biblioteca de Playnite con su complemento Library Exporter Advanced y elige el CSV: vienen el tiempo de juego, el estado, tu puntaje, tiendas, plataformas, géneros, etiquetas y favoritos. Los juegos que ya tienes empiezan sin marcar.
- **Importar desde GOG Galaxy.** Lee la biblioteca que GOG Galaxy 2 guarda en tu computadora, con cada tienda que conectaste. Un juego comprado en varias tiendas entra una sola vez, con su tiempo de juego sumado, tus etiquetas y puntaje, y un enlace a la tienda de Steam cuando lo hay. Solo en la app de escritorio; no se envía nada.

#### Películas y series

- **Dónde ver.** Con una clave de TMDb, las páginas de películas y series muestran dónde se puede ver cada título en streaming, gratis, en alquiler o a la venta, con un selector de país que se recuerda. Datos de TMDb y JustWatch.
- **Tráilers.** Las páginas de películas y series tienen un botón Tráiler que abre el tráiler en YouTube: el oficial en tu idioma con una clave de TMDb, o una búsqueda en YouTube sin ella.
- **Puntajes de IMDb, Rotten Tomatoes y Metacritic.** Con una clave gratuita de OMDb en Integraciones, películas y series muestran los puntajes de la crítica en el detalle, actualizados una vez al mes.
- **Filmografías.** La pestaña Relacionados de una película tiene una sección Filmografía para su director y su reparto principal: elige una persona para ver cuántas de sus películas viste ("4 de 13 películas dirigidas por Stanley Kubrick vistas"), con el resto a un clic de agregarse. Necesita una clave de TMDb; sin ella muestra las otras películas de tu biblioteca donde figura esa persona.
- **Colecciones completas de TMDb.** La pestaña Relacionados de una película muestra cada película de su colección de TMDb, cuántas tienes, y agrega las que faltan con un clic.
- **Gráfico de puntajes por temporada y episodio.** La pestaña Temporadas de una serie muestra una barra por temporada y una cuadrícula con tus puntajes de episodios. Una temporada sin puntaje propio usa el promedio de sus episodios puntuados. El anime y el donghua tienen la cuadrícula en su pestaña Episodios. Ambos se pueden ocultar en Campos de la biblioteca.
- **Fechas de emisión de series sin clave de TMDb.** Las series que estás viendo obtienen su próximo episodio de TVmaze cuando no hay clave de TMDb, así que la cuenta regresiva, el horario semanal y las notificaciones de episodios nuevos funcionan de entrada.
- **Entradas de cine en el registro de vistas.** Una vista marcada como Cine también guarda la sala (IMAX, 3D, Dolby Cinema, 4DX…), tu asiento y el precio de la entrada. El registro de vistas aparece en la página de la película, en una pestaña Registro de vistas al lado de sus revisiones.
- **Sincronizar desde Plex, Jellyfin o Kodi.** Lee qué películas y series viste en tu propio servidor: las películas quedan como vistas con su fecha y puntaje, las series reciben los episodios que viste, y los títulos que no tienes se pueden agregar. No cambia nada en el servidor, y eliges qué aplicar.

#### Anime, manga y cómics

- **Openings y endings.** Las páginas de anime y donghua tienen una pestaña Openings y endings con cada tema, su canción, artistas y episodios, desde AnimeThemes. Se pueden ver ahí mismo; los videos se reproducen desde su sitio y no se guarda nada.
- **Orden de visionado de la franquicia para anime y donghua.** La pestaña Relacionados lista cada temporada, película, OVA y especial de la franquicia en orden de estreno, armada desde AniList. Las entradas que tienes abren su página o aparecen como vistas, el resto se agrega con un clic, y las OVA y especiales se pueden ocultar.
- **Obras del mismo estudio y promedios por estudio.** La pestaña Relacionados del anime y el donghua muestra las otras entradas de tu biblioteca del mismo estudio, con el promedio del estudio. En Estadísticas, Mejores estudios muestra el promedio de cada uno, y la lista Estudios mejor puntuados ordena los estudios con al menos dos entradas puntuadas.
- **Bangumi como fuente de metadatos.** Anime, donghua, manga, manhwa, manhua y novelas ligeras pueden traer sus datos de Bangumi (bgm.tv), el catálogo más completo de donghua, manhua y novelas chinas. No necesita clave; busca con el nombre en chino o japonés.
- **Shikimori como fuente de metadatos e importación de listas.** Las mismas bibliotecas se pueden completar desde Shikimori, gratis y sin clave, con nombres en ruso junto al romaji y el inglés. Tu lista pública de Shikimori se puede importar por usuario, con estados, puntajes, progreso, revisiones y notas.
- **Capítulos nuevos desde MangaUpdates.** El manga, manhwa y manhua que estás leyendo muestran cuántos capítulos salieron después del que vas, el detalle muestra el último capítulo con un enlace a sus lanzamientos, y la notificación de episodios nuevos también cubre los capítulos nuevos.
- **Quién publica una serie en inglés y en español.** Buscar completa las editoriales en inglés desde MangaUpdates y la edición de cada país hispanohablante desde Wikipedia en español, y puedes agregarlas o corregirlas a mano. Aparecen en la página de la serie.
- **Metron para Cómics Occidentales.** Con una cuenta gratuita de Metron: título, descripción, portada, números, estado, géneros, guionistas, dibujantes y editorial. La serie queda vinculada por su ID de Metron.
- **Lista semanal de Cómics Occidentales.** Los números nuevos que salen cada miércoles de las series que sigues en Metron, semana a semana, con portadas. Cópiala como lista de compras.
- **Órdenes de lectura de eventos y arcos.** Trae los números de un arco en orden desde Metron o pega tu propia lista, marca cada número al leerlo y mira cuál sigue.
- **Las series en emisión mantienen sus totales al día.** El control periódico del anime, donghua y series que sigues también sube el total de episodios cuando crece una temporada, y completa la fecha de fin cuando termina un anime.
- **Importar desde Kitsu.** Tu biblioteca pública de Kitsu llega por usuario, anime y manga, con portadas, estados, puntajes, progreso, fechas, revisiones y notas. Los manhwa, manhua y novelas van a sus propias bibliotecas.
- **Importar una lista de MyAnimeList o AniList por usuario.** Llegan sus listas de anime y manga, con estado, puntaje, progreso, notas y portadas (y fechas desde AniList). El manga de Corea y China va a Manhwa y Manhua.
- **Importar desde Komga o Kavita** con la dirección del servidor y una clave de API: cada serie va a Manga, Manhwa, Manhua o Cómics Occidentales según su biblioteca en el servidor, con autores, géneros, editorial, estado y los libros que leíste.
- **Importar una copia de Mihon o Tachiyomi (.tachibk).** Tu biblioteca llega con sus categorías como etiquetas, autores, géneros, portadas, hasta dónde leíste, y el puntaje y las fechas de un tracker vinculado.

#### Libros

- **Pestaña Saga.** Los libros de una saga listan la saga completa en orden de tomo, con el estado de cada libro y los números de tomo que no están en tu biblioteca. Los libros también se pueden ordenar por saga.
- **Sesiones de lectura.** Anota el día, los minutos y, si quieres, las páginas. Los libros muestran tu tiempo total y páginas por hora, y un Registro de lectura en Libros reúne los últimos 30 días, cada mes y cada libro.
- **Sincronizar desde un Kobo o KOReader.** Estado y progreso de lectura, tiempo leyendo y subrayados, sin cambiar nada en el dispositivo. Los libros que ya tienes avanzan y el resto se puede agregar.
- **Importar tu biblioteca de Calibre.** Autores, saga y número, etiquetas, puntaje, descripción, ISBN, formatos y portadas, copiados a Omnio para que la biblioteca siga siendo portátil. La biblioteca de Calibre solo se lee, nunca se cambia.
- **Google Books como fuente,** con más ediciones en español y otros idiomas: título, autores, editorial, descripción, año, páginas, ISBN, géneros y la portada más grande disponible. La clave gratuita es opcional.
- **Hardcover como fuente e importador.** Saga, traductor, géneros y portada, y tu biblioteca de Hardcover con estado, puntaje, fechas, reseña y notas privadas. Usa un token personal de solo lectura.
- **Importación propia de Goodreads.** Cada libro llega con su estado, puntaje, fechas, reseña, notas privadas, editorial, formato, páginas y año; tus estantes se vuelven etiquetas y la saga en un título pasa a ser la saga y el número del libro.

#### Música

- **Importar tu biblioteca de Apple Music,** desde el Library.xml que exporta la app Música o iTunes o desde la solicitud de datos de Apple. Las canciones se agrupan en álbumes con su lista de temas, año, géneros y puntaje del álbum.
- **Reconocer por sonido al escanear la carpeta de música.** Los álbumes en carpetas con nombres poco claros se identifican por cómo suenan sus canciones (AcoustID), corrigiendo artista, título y año antes de importar. Usa una clave gratuita de AcoustID.
- **iTunes como fuente.** Portadas de álbum de hasta 3000 px, sin clave, que también completa título, artista, año, sello y género.
- **Sincronizar reproducciones desde ListenBrainz** con solo tu usuario: tus álbumes más escuchados de un período se cruzan con tu biblioteca de Música, se marcan como escuchados y anotan cuántas veces los escuchaste.
- **Próximos conciertos** de los artistas de tu biblioteca de Música, mes a mes, en tu país o en cualquier lado, con un enlace a las entradas. Usa una clave gratuita de Ticketmaster.
- **Conciertos con el setlist real.** Con una clave gratuita de setlist.fm, el registro de conciertos de un artista encuentra el show por su fecha y completa el lugar, la ciudad y las canciones, bises incluidos.
- **Perfiles de artista desde MusicBrainz, Wikidata y Wikipedia,** completados con un clic.
- **EP en la línea de tiempo de una banda,** y **discos:** la cantidad de discos va con la lista de temas y separa las canciones por disco, también en las ediciones digitales.

#### Novelas visuales

- **Pestaña Rutas.** Dibuja las rutas y finales que sigues: la ruta común, cada ruta y sus finales, con los que viste completos. Haz clic en un final ahí para marcarlo como visto.
- **Traducciones por idioma.** Edición oficial, traducción de fans o traducción automática, completa o parcial, publicada o anunciada. Consúltalas en VNDB desde la página de la novela visual, y vuelve a consultar cuando quieras.

#### Arcade

- **La tabla de 1cc se parece a las planillas que comparten los jugadores,** con leyenda, interruptores para sin bombas, sin muertes y otras condiciones, un orden a elección, celdas que un juego no tiene, colores para las celdas y la tabla guardada como imagen. Los tableros de Touhou están listos para agregar.
- **Portadas, banners y vista de tarjetas.** Los juegos de Arcade tienen portada, banner y una vista de tarjetas como Juegos, se agrupan por franquicia y abren una ventana de detalles. La barra lateral cuenta los juegos de Arcade.
- **Partidas desde replays de Touhou.** Elige el archivo .rpy y el puntaje, personaje, dificultad, fecha y si completaste se llenan solos. Funciona con Embodiment of Scarlet Devil, Imperishable Night, Phantasmagoria of Flower View y cada juego principal desde Mountain of Faith.
- **Récords mundiales de Touhou.** Una pestaña Récords mundiales muestra el récord verificado de cada personaje y dificultad, con el jugador, la fecha y un enlace al video, al lado de tu mejor marca. Los récords vienen de maribelhearn.com.
- **Un video para cada partida.** Pega un enlace de YouTube o de cualquier otro sitio al registrar una partida, o agrégalo después desde la tabla de partidas o la celda de la cuadrícula.

#### Gacha

- **Juegos y cuentas.** Cada juego abre con un encabezado en su propio color y arte, tus tiradas totales, tiradas top, pity promedio y récord de 50/50, y pestañas para Banners, Plantel, Planificador, Calendario y Estadísticas. Gacha abre con tus juegos en una cuadrícula de portadas. Si juegas en más de un servidor, agrega una cuenta para cada uno, con su id y código de amigo; cada cuenta guarda sus propias tiradas, plantel y plan.
- **Los banners y reglas de cada juego tal como el juego los tiene,** desde el reclutamiento Kernel y limitado de Arknights hasta los Arsenal de Endfield, los límites y Cores de NIKKE y los rangos de Zenless Zone Zero. Los banners sin pity cuentan las tiradas hacia el personaje destacado. Los juegos sin armas no muestran armas en ningún lado.
- **Contadores de pity** dibujados como un anillo con la marca del soft pity, con la garantía del 50/50, el spark y banners cuyo pity se reinicia en cada ronda, más un registro de tus tiradas top.
- **Estrellas con fragmentos, niveles de habilidad y nivel de jugador.** Los personajes de Make Drama suben desde su rareza hasta 5★ con sus propios Recuerdos, mostrando lo que piden la próxima estrella y el máximo, y cualquier juego puede hacer subir a sus personajes de esta forma (como en Blue Archive). Las habilidades tienen nivel dentro del rango de cada juego, editable por juego, sin contar las pasivas y con topes más bajos donde el juego los tiene (el Burst de Make Drama llega a 5). Cada cuenta guarda su nivel de jugador (Rango de aventura, Nivel de Trazacaminos…), hasta el tope del juego o sin tope donde el juego no lo tiene.
- **Estadísticas.** Tiradas totales y cuánto suman en la moneda del juego, dónde cayeron tus tiradas top en la escala de pity y tiradas por mes, con una línea de tiempo de cada tirada top donde cada una puede guardar una nota y una captura. Guarda el resumen como imagen o cópialo.
- **Plantel.** Cada personaje y arma con su arte, copias y nivel de duplicado, completado desde tus tiradas, con retratos de la wiki de cada juego. Genshin Impact, Honkai: Star Rail y Zenless Zone Zero cargan los personajes de tu vitrina del juego desde tu UID. Los nombres vienen de la lista del propio juego, y los personajes con más de una versión te dejan elegir cuál.
- **Páginas de personajes y armas** con pestañas para el resumen, habilidades, talentos, duplicados, materiales e historia, los banners que los tuvieron y su cumpleaños. Las páginas de Arknights muestran módulos y potenciales. Las de armas muestran su pasiva, refinamientos e historia.
- **Galería y modelos animados.** Arte principal, trajes y skins, arte de promoción, fichas de personaje y animaciones desde la wiki del juego. Los personajes de Make Drama, NIKKE y Arknights reproducen sus modelos animados, que se acercan y se pueden arrastrar. Todo se guarda en tu computadora a medida que carga, así que las páginas funcionan sin conexión.
- **Deseados, planificador de tiradas y calendario.** Marca los personajes que quieres; carga tu moneda y boletos para ver cuántas tiradas tienes frente a cada banner; sigue banners, eventos y desafíos con su arte y el tiempo que les queda, completados solos en la mayoría de los juegos y a mano en cualquiera. Los cumpleaños aparecen en el calendario y en el Inicio.
- **Importar tu historial de tiradas** de Genshin Impact, Honkai: Star Rail, Zenless Zone Zero y Wuthering Waves con el enlace que abre el juego, que Omnio encuentra solo en tu PC, o desde un archivo UIGF o SRGF. Las importaciones siguientes solo agregan las tiradas nuevas.
- **Varias wikis por juego.** Los retratos se buscan en cada una en orden; el campo de la wiki acepta la dirección de cualquiera de sus páginas y funciona con wikis fuera de Fandom y wiki.gg.

#### Inicio, búsqueda y vistas

- **Tier lists.** Ordena los títulos de una biblioteca (o de todas) en filas, de S a D por defecto, con nombres y colores que puedes cambiar. Arrastra los títulos a su lugar, o deja que "Completar desde puntajes" ubique los puntuados. Guarda el resultado como PNG o cópialo.
- **Comparar dos títulos.** Selecciona dos títulos y presiona Comparar para verlos lado a lado, con los géneros y etiquetas que comparten resaltados.
- **Vista dividida.** Un título puede abrirse en un panel a la derecha mientras la biblioteca sigue a la izquierda (Configuración, Apariencia).
- **Lo que sigue, a un clic.** Cada tarjeta de Sigue donde quedaste tiene un botón para marcar el próximo episodio, capítulo o página sin abrir el título.
- **Widgets nuevos para el Inicio.** Esperando su salida, Ofertas de juegos, Cumpleaños de personajes (ahora con personajes de novelas visuales), Agregados recientemente y más.
- **Guía para empezar.** Las bibliotecas nuevas tienen una lista corta de primeros pasos arriba del Inicio que se marcan solos a medida que los haces.
- **Comandos en Ctrl+K.** La paleta de búsqueda también ejecuta comandos por nombre: cualquier importador, las herramientas de mantenimiento, cada vista y biblioteca, agregar un elemento y ajustes rápidos. Escribe `>` para verlos todos.
- **Las bibliotecas vacías muestran el camino,** con los importadores que corresponden a cada una.
- **Moverse por una biblioteca con el teclado.** Las flechas pasan de un título a otro, Enter abre uno, Espacio lo selecciona y la tecla Menú abre su menú.
- **Arrastrar para reordenar** listas, tus propios estados y campos personalizados.
- **Portadas desde una página web.** Copia una imagen o su dirección en el navegador y pégala con Ctrl+V en el lugar de la portada o el banner en el editor.
- **Elige qué conservar cuando los metadatos traídos son distintos.** Las fuentes muestran cada campo que traen, y eliges campo por campo antes de que cambie nada.

#### Importar, exportar y copias de seguridad

- **Importar desde Yamtrack y Tonkatsu Box,** con estado, puntaje, notas, fechas, progreso y portada de cada título.
- **Importar desde páginas de Obsidian y Notion.** El importador de Excel / CSV lee una carpeta de notas Markdown; cada nota se vuelve un título y sus propiedades, columnas que puedes asignar.
- **Copias de seguridad cifradas.** Exporta tu copia protegida con contraseña (AES-256), segura para guardar en Dropbox, Drive o un pendrive.
- **Exportar a Markdown y Obsidian.** Una nota por título, en una carpeta por biblioteca, con sus propiedades, portada, reseña, notas y enlaces a los títulos relacionados.
- **Exportar a Letterboxd y Goodreads** como sus CSV de importación, con puntajes, fechas, etiquetas y reseñas.
- **Feed RSS de lo que terminas,** guardado junto con la exportación del sitio HTML.
- **Compartir una imagen** de un título, un mes de títulos terminados o tu top 10 por biblioteca y año, como PNG o al portapapeles.

#### Configuración, apariencia y accesibilidad

- **Elige qué campos muestra cada biblioteca.** Los campos ocultos salen del editor y del detalle, y las pestañas que quedan vacías desaparecen.
- **Tus propios estados por biblioteca,** como "Rejugando" o "Esperando la secuela", que cuentan como uno de los estados de la biblioteca para que las estadísticas, el Kanban y el progreso sigan funcionando.
- **Escala de puntaje por biblioteca:** 5 estrellas con medias, 5 estrellas enteras, de 1 a 10 o de 1 a 100. Los puntajes se guardan igual por debajo, así que cambiar no pierde nada.
- **Orden y vista por biblioteca,** y una **página de inicio a elección,** incluida una biblioteca específica, el Calendario, Estadísticas, Listas, Arcade o Gacha.
- **Agregado rápido completa los datos** desde AniList, Open Library, TMDb o IGDB cuando un resultado tiene exactamente ese título, sin reemplazar nada de lo que escribiste.
- **Difuminar portadas para adultos** y **ocultar spoilers** de episodios y capítulos a los que todavía no llegaste.
- **CSS propio, cualquier color de acento, tamaño del texto y la interfaz** del 90% al 140%, **primer día de la semana y formato de fecha.**
- **Control de tamaño de las tarjetas** en la cuadrícula.
- **Accesibilidad.** Una opción de Más contraste, ventanas que se anuncian y conservan el foco del teclado, campos y botones con nombre, mensajes que se leen en voz alta y un enlace Saltar al contenido.
- **Soporte para gamepad,** con la cruceta o el stick para moverse, A para elegir y B para volver.
- **Interfaz en portugués y francés,** completa.

#### Escritorio

- **Discord Rich Presence.** Tu perfil de Discord puede mostrar el juego que estás jugando, o también el título que tienes abierto. Los títulos marcados +18 nunca se muestran. Apagado por defecto.
- **Bloqueo con PIN** al abrir Omnio y después de un rato sin usarlo, con Ctrl+L para bloquear al instante.
- **Iniciar con Windows,** en una ventana o minimizado.
- **Bandeja del sistema y un atajo para Agregado rápido** que trae Omnio al frente desde cualquier otra app.

### Cambios

- **El editor muestra cada sección como una tarjeta** con su título y una explicación corta, como las páginas de Configuración.
- **Etiquetas rectas y Sí / No segmentado en los editores.** Las etiquetas tienen bordes rectos y la fuente normal, con un botón para quitar que se pone rojo al pasar el mouse; las opciones Sí / No son un solo control segmentado, y las sugerencias de plataforma tienen borde punteado.
- **Arcade y Gacha están junto a las demás bibliotecas,** en orden alfabético, en la barra lateral y en Configuración, Bibliotecas.
- **Configuración más clara.** Cada página está agrupada en tarjetas por tema, con una opción por línea al lado de su control. Cada servicio muestra si está listo o si le falta una clave, las claves quedan ocultas hasta que eliges mostrarlas, y los importadores están ordenados por biblioteca.
- **Las cuadrículas cargan y se desplazan más rápido con portadas grandes.** Tarjetas, widgets del Inicio y listas muestran una copia chica de cada imagen; la imagen completa sigue abriéndose en el detalle y en el visor.
- **Las bibliotecas grandes abren mucho más rápido.** Las tarjetas se dibujan de a una página a medida que bajas.
- **Las descargas que Omnio guarda para ahorrar tiempo** están en una carpeta de caché propia, así que restaurar una copia de seguridad ya no las copia.
- **Una carpeta por elemento.** Las portadas, DLC, ediciones, partidas guardadas y demás archivos de cada elemento están juntos en una carpeta con su nombre, en el idioma de la interfaz.
- **Las imágenes se acercan en el visor a tamaño completo** con la rueda, un doble clic o los botones.
- **Las pestañas del editor se llaman según lo que tienen:** Temas, Episodios, Capítulos, Juego y logros, etc.
- **Arrastrar y soltar acepta cualquier archivo en escritorio,** y los botones Agregar de partidas guardadas y capturas abren el selector de archivos del sistema.
- **Casillas, interruptores y todos los botones siguen el tema de la app,** y los íconos de línea reemplazan los símbolos de texto que quedaban.

### Correcciones

- **Los nombres largos en la línea de tiempo de integrantes** de un artista ya no se cortan; la columna de nombres se ajusta al más largo.
- **Importar un archivo de Excel / CSV en Novelas Visuales** ya no deja afuera la columna de estado.
- **"Guardar como plantilla", "Desvincular" y "Borrar todo"** usan el estilo de botón de la app en vez del gris del sistema.
- **Las pestañas del editor sin campos para una biblioteca** se ocultan.
- **Los nombres largos de bibliotecas en la barra lateral** ("Cartas Coleccionables", "Quadrinhos ocidentais", "Cartes à collectionner") ya no se cortan.
- **Las pestañas de estado que no entran en la barra superior** se desvanecen en el borde para que se note que hay más, se desplazan con la rueda del mouse y tienen más espacio en ventanas angostas.
- **Las listas y el calendario de lanzamientos** muestran sus contadores en tu idioma, y el calendario vacío se explica con palabras simples en vez de nombres de campos.
- **El editor de Novelas Visuales** llama a su tarjeta de estado Estado de juego en vez de Estado de lectura.
- **Los botones Editar y Listo** en Arcade, Inicio, artistas y notas de franquicias usan los mismos íconos de línea que el resto de la app.
- **Mantenimiento conoce las bibliotecas nuevas.** Revisar elementos incompletos revisa las Novelas Visuales y el estado de juegos de mesa, figuras y cartas coleccionables; la guía de imágenes cubre Novelas Visuales, Novelas Ligeras, Juegos de Mesa, Figuras, Cartas Coleccionables, Arcade y Gacha; y Acerca de y la pantalla de bienvenida nombran todas las bibliotecas.
- **Editar juego ya no muestra los duplicados de armas** en juegos sin armas, como Arknights, NIKKE y Make Drama.
- **Los botones de importar y exportar en Configuración** ya no cortan los nombres largos.
- **Las portadas e imágenes** ya no se rompen después de cambiar de idioma varias veces seguidas.
- **Arrastrar en la app de escritorio en Windows** funciona para reordenar tarjetas, mover una tarjeta a otra biblioteca y acomodar los widgets del Inicio.
- **Imágenes de Gacha:** los íconos de habilidades, potenciales y materiales ya no aparecen rotos, las imágenes de Arknights vienen de una fuente que se mantiene al día con los operadores nuevos, los retratos de Make Drama vienen de la base de datos de fans del juego, los modelos animados vuelven a moverse con sus fondos alineados, los operadores recientes de Arknights muestran sus datos y los controles de las imágenes ya no quedan debajo de los botones de la ventana.
- **Correcciones menores:** las etiquetas de las casillas en Configuración se leen como texto normal; la vista previa del editor muestra el estado correcto de libros y novelas visuales; las bibliotecas largas ya no dejan de cargar a mitad de camino; los campos ocultos ya no cuentan como incompletos en la revisión de campos vacíos; los logos de Arcade de SteamGridDB se ven en las tablas; los errores de metadatos muestran la respuesta exacta del sitio; completar una lista de temas con el artista principal conserva los artistas que ya estaban; las portadas de DLC mantienen su forma en la cuadrícula.

### Ayuda y comentarios

- **El portugués y el francés son nuevos.** Si ves un error en alguna de las dos traducciones, cualquier ayuda para corregirlo es más que bienvenida: abre un [issue](https://github.com/TonyMontania/Omnio/issues) o envía un pull request.
- **¿Encontraste un error o tienes una idea?** Reporta los errores con un [reporte de error](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) y envía tus sugerencias con una [solicitud de función](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), las dos en GitHub.

## v0.5.8 — 2026-10-27

### Novedades

- **Omnio en español.** Configuración → Apariencia → Idioma cambia toda la interfaz entre inglés y español. Las bibliotecas se ordenan alfabéticamente en el idioma que elijas y las fechas siguen su formato. Omnio se recarga una vez al cambiar.
- **Las actualizaciones se instalan solas.** Cuando sale una versión nueva, Omnio descarga la que corresponde a cómo la instalaste, la verifica con el SHA-256 que GitHub publica para cada archivo, la instala y se vuelve a abrir: instalador de Windows, MSI, ZIP portable, app de macOS, AppImage, `.deb` y `.rpm`. Si la descarga no coincide, se borra y nunca se instala. Esto funciona desde la 0.5.8, así que la actualización a la 0.5.8 todavía usa el método anterior.
- **Próximo episodio de lo que está en emisión.** Las tarjetas de anime y donghua muestran el próximo episodio y cuánto falta para que salga, según AniList. El calendario de lanzamientos también muestra los próximos episodios exactos: de AniList para anime y de TMDb para series (con tu clave de TMDb).
- **Notificaciones de escritorio para episodios nuevos** de los animes, donghuas y series que estás viendo, mientras Omnio está abierto. Se activan en Configuración → Comportamiento.
- **Explorar la temporada en AniList** desde el tablero Esta temporada y agregar series directamente desde ahí.
- **Importar una lista pública de VNDB** en Novelas Visuales. Los estados salen de tus etiquetas de VNDB y los votos se convierten en estrellas; las novelas visuales que ya tienes se asocian por id de VNDB o por título y solo reciben tu estado, calificación y fechas.
- **Archivo de configuración.** Configuración → Datos → Importar y compartir exporta tu tema, el diseño del Inicio, los campos de las tarjetas, los atajos, las plantillas, los campos personalizados, el árbol de etiquetas y las listas inteligentes a un archivo que puedes importar en otra computadora. Las claves de API quedan afuera salvo que las pidas.
- **Fotos y banners de artistas desde Deezer y TheAudioDB.** "Buscar en línea" en el editor de artistas muestra las imágenes de los dos sitios y guarda la que elijas con tu biblioteca.
- **Nuevos widgets en el Inicio:** Agregados hace poco, Fijados (clic derecho en cualquier tarjeta → Fijar en el Inicio) y 1cc recientes de Arcade. Cada widget se puede limitar a las bibliotecas que elijas, y el menú Agregar widget muestra un pequeño dibujo de cada uno. El Inicio también abre con un saludo corto sobre algo de tu biblioteca.
- **Tiempo invertido por biblioteca** al principio de Estadísticas.
- **Gráfico de progreso de puntajes** para cada juego de Arcade.
- **Barra de título con el estilo de la app** en Windows y Linux: minimizar, maximizar y cerrar están en la barra superior de Omnio en lugar del marco del sistema.
- **Actualizaciones delta del AppImage.** El AppImage incluye su información de actualización y cada versión publica un archivo `.zsync`, así AppImageUpdate y Gear Lever pueden actualizarlo.

### Cambios

- **Nuevo diseño en toda la app.** Cada biblioteca tiene una barra superior de una sola fila con búsqueda, filtros por estado, opciones de vista y acciones; las tarjetas priorizan la portada y muestran un punto de estado; cada página de detalle, incluidos artistas y juegos de Arcade, abre con un banner, la portada, datos rápidos y pestañas. El editor tiene pestañas con vista previa en vivo de la tarjeta y del detalle, y **Ctrl+S** guarda desde cualquier pestaña. Inicio, Calendario de lanzamientos, Listas, Estadísticas, Al azar, Agregado rápido, Buscar, Configuración, Esta temporada, Kanban, Diario, Línea de tiempo, las ventanas de diálogo y las listas inteligentes siguen el mismo diseño.
- **Íconos de línea en lugar de emojis** en toda la interfaz.
- **Las portadas de los grupos muestran el logo completo.** Los logos anchos o altos quedan centrados con margen sobre un fondo difuminado en lugar de recortarse; las portadas cuadradas con fondo propio ocupan todo el cuadro.
- **Se quitó HowLongToBeat.** Ya no están su búsqueda, su importador, su campo en el editor ni sus opciones de orden, y se quitan los tiempos de HowLongToBeat guardados en tus juegos.

### Correcciones

- **Abrir carpeta y Mostrar en la carpeta abren la carpeta correcta en Windows.** Antes abrían Documentos en lugar de la carpeta pedida.
- **La barra de desplazamiento se ve en la densidad compacta.**
- **El borde superior del resaltado de las tarjetas** se cortaba.
- **Los números de pista y de episodio ya no se cortan** en las listas de temas y de episodios; la columna se ensancha según la cantidad de dígitos.
- **Limpiar imágenes huérfanas conserva las imágenes de artistas y grupos.**
- **La vista previa del editor muestra valores legibles** ("Propio", "Original", "T (Adolescentes)") en lugar de los valores internos.
- **La pantalla de bienvenida explica dónde se guardan tus datos** para cada tipo de instalación.
