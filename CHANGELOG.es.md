# Historial de cambios

Versión en español de las notas de cada versión, la que muestra Omnio cuando la interfaz está en español. La referencia es [CHANGELOG.md](CHANGELOG.md), que también es el texto de cada [versión en GitHub](https://github.com/TonyMontania/Omnio/releases).

## v0.6.0 — 2026-12-02

### Novedades

- **Widgets nuevos en el inicio.** "Esperando su estreno" muestra los títulos pendientes que todavía no salieron, primero los más cercanos. "Ofertas de juegos" consulta, solo cuando lo pides, el mejor precio actual de los juegos pendientes que todavía no tienes (precios de CheapShark; solo se envían los títulos). El widget de cumpleaños ahora es "Cumpleaños de personajes" e incluye a los personajes de novelas visuales traídas desde VNDB (vuelve a traer la novela visual para obtenerlos).
- **Arrastrar para reordenar.** Las playlists, tus propios estados y los campos personalizados se reordenan arrastrando el asa junto a cada entrada, o con las flechas arriba y abajo sobre ella.
- **Portadas desde una página web.** Copia una imagen (o su dirección) en el navegador y pégala con Ctrl+V en el espacio de la portada o el banner del editor; Omnio la descarga por ti. Donde la ventana acepta un enlace arrastrado, soltar una imagen desde una página también funciona.
- **Compara dos títulos.** Selecciona dos títulos (Shift+clic) y toca Comparar para verlos lado a lado: biblioteca, estado, puntuación, año, quién los hizo, progreso y fechas, con los géneros y etiquetas que comparten resaltados. Haz clic en cualquiera para abrirlo.
- **Vista dividida.** Activa Ajustes → Apariencia → Abrir los títulos junto a la lista y cada título se abre en un panel a la derecha mientras la biblioteca queda a la izquierda; haz clic en el siguiente para cambiarlo. Página completa vuelve a la vista de siempre y Esc cierra el panel.
- **Recorre una biblioteca con el teclado.** Entra a la grilla o la lista con Tab; las flechas te mueven entre títulos, Inicio y Fin saltan al primero y al último, Enter abre uno, Espacio lo selecciona y la tecla Menú (o Shift+F10) abre su menú.
- **CSS propio.** En Ajustes → Apariencia hay un cuadro para tus propias reglas de estilo, que se aplican encima del tema al tocar Aplicar. Si una regla oculta algo que necesitas, Ctrl+Shift+U activa o desactiva tu CSS desde cualquier lugar.
- **Cualquier color de acento.** Junto a los acentos predefinidos, en Ajustes → Apariencia, El tuyo abre un selector de color; los botones, enlaces y resaltados lo siguen, y Omnio te avisa si es demasiado oscuro para leer el texto de los botones.
- **Tamaño del texto y la interfaz.** En Ajustes → Apariencia → Diseño puedes escalar juntos el texto, los íconos y los espacios, del 90 % al 140 %, en la app de escritorio. La opción de Animaciones ahora explica qué hace, y Omnio ya reduce el movimiento cuando tu sistema lo pide.
- **Elige el primer día de la semana y el formato de fecha.** En Ajustes → Apariencia → Fechas eliges si la semana empieza el lunes, el domingo o el sábado (el calendario de lanzamientos y las grillas semanales de emisión lo siguen) y si las fechas cortas se escriben 31/01/2026, 01/31/2026 o 2026-01-31. Ambos siguen tu idioma hasta que los cambies.
- **Bloqueo con PIN.** En Ajustes → Comportamiento puedes pedir un PIN de 4 a 8 dígitos al abrir Omnio y que se vuelva a bloquear tras un rato sin usarse (también cuenta el tiempo con la computadora suspendida). Ctrl+L lo bloquea al instante. Solo se guarda una copia cifrada del PIN, que no viaja en los archivos de ajustes ni en la sincronización, y cinco intentos fallidos te hacen esperar 30 segundos. Evita que otras personas en tu computadora entren; no cifra tus archivos.
- **Iniciar con Windows.** Omnio puede abrirse al iniciar sesión en Windows, en una ventana o minimizado (en la bandeja si el ícono de la bandeja está activado). Está en Ajustes > Comportamiento, aplica solo a tu usuario de Windows y sigue a la copia portable si la mueves a otra carpeta. Si lo desactivas en el Administrador de tareas, Omnio también lo muestra.
- **Bandeja del sistema y un atajo para el Agregado rápido.** Omnio puede dejar un ícono en la bandeja del sistema: al cerrar la ventana sigue abierto ahí, así que los avisos de episodios nuevos y el tiempo de juego siguen funcionando, y el menú del ícono abre Omnio, abre el Agregado rápido o sale. También puedes grabar un atajo de todo el sistema (por ejemplo Ctrl+Alt+A) que trae Omnio con el Agregado rápido abierto desde cualquier otra app. Las dos opciones están en Ajustes > Comportamiento, en la app de escritorio.
- **Lo que está en emisión mantiene sus totales al día.** La revisión periódica de los animes, donghuas y series que sigues ahora también sube el total de episodios cuando una temporada crece, y completa la fecha de fin cuando un anime termina.
- **El Agregado rápido completa los datos.** Un título agregado con el Agregado rápido (desde la barra lateral o el widget de Inicio) se busca en AniList, Open Library, TMDb o IGDB y, cuando un resultado tiene exactamente ese título, Omnio completa la portada, la descripción y todos los campos que sigan vacíos. No reemplaza nada de lo que escribiste, y se puede apagar en Ajustes > Comportamiento. Las películas, series y juegos necesitan tu clave de TMDb o IGDB.
- **Tus propios estados por biblioteca.** Agrega estados como "Rejugando" o "Esperando la secuela" a cualquier biblioteca salvo Películas y Música (Ajustes > Comportamiento). Cada uno cuenta como uno de los estados de la biblioteca, así que las estadísticas, el Kanban y el progreso siguen funcionando, y el editor, las tarjetas, las fichas y una pestaña arriba de la biblioteca muestran tu nombre.
- **Escala de puntuación por biblioteca.** Cada biblioteca puede mostrar y cargar las puntuaciones como 5 estrellas con medias, 5 estrellas enteras, del 1 al 10 o del 1 al 100 (Ajustes > Comportamiento). Las tarjetas, las fichas, Inicio, el Diario, el Kanban y las Estadísticas la respetan. Por dentro se guardan igual, así que cambiar de escala no pierde nada.
- **Importar desde Obsidian y páginas de Notion.** El importador de Excel / CSV ahora lee una carpeta de notas Markdown: una bóveda de Obsidian o páginas de Notion exportadas como Markdown. Cada nota se convierte en un título y sus propiedades en columnas que puedes asignar. Una columna de biblioteca manda cada título a su biblioteca, y también se traen los enlaces de portada y las fechas en que lo terminaste. Una bóveda exportada desde Omnio vuelve a entrar tal como salió.
- **Copias de seguridad cifradas.** En Ajustes > Datos puedes exportar tu copia protegida con contraseña (AES-256), segura para guardar en Dropbox, Drive o un pendrive. Importar copia de seguridad la reconoce y te pide la contraseña. Sin la contraseña no hay forma de abrirla, así que guárdala en un lugar seguro.
- **Catálogo en PDF.** En Ajustes > Datos puedes guardar tu colección como PDF: todo, lo que tienes o solo las copias físicas, de una biblioteca o una lista. El diseño de inventario muestra portada, formato, estado, fecha y precio de compra de cada copia con los totales al final (útil para el seguro); el de galería muestra las portadas. En la ventana de impresión elige "Guardar como PDF".
- **Compartir una imagen.** Crea una imagen lista para publicar de un título (portada, puntuación, estado y el comienzo de tu reseña), un collage de todo lo que terminaste en un mes o tu top 10 por biblioteca y año. Guárdala como PNG o cópiala al portapapeles. Haz clic derecho en un título y elige Compartir una imagen, o búscalo en Ajustes > Datos y en la paleta Ctrl+K.
- **Exportar a Markdown y Obsidian.** En Ajustes > Datos ahora puedes guardar tu biblioteca como notas Markdown: una por título, en una carpeta por biblioteca, con sus propiedades (estado, puntuación, fechas, personas, etiquetas), portada, reseña, notas y enlaces a títulos relacionados. Abre la carpeta en Obsidian y funciona como bóveda.
- **Feed RSS de lo que terminas.** Al exportar como sitio HTML también se guarda feed.xml con tus 50 últimos títulos terminados (biblioteca, puntuación y el comienzo de tu reseña), para seguirlos desde cualquier lector de feeds.
- **Exportar a Letterboxd y Goodreads.** Ajustes → Datos guarda tus películas vistas como CSV para importar en Letterboxd y tus libros como CSV para importar en Goodreads, con puntajes, fechas, etiquetas y reseñas.
- **Comandos en Ctrl+K.** La paleta de búsqueda también ejecuta comandos por su nombre, en español o en inglés: cualquier importador, las herramientas de mantenimiento, cada vista y biblioteca, agregar un elemento y ajustes rápidos como ocultar spoilers. Escribe `>` para verlos todos.
- **Las bibliotecas vacías muestran por dónde empezar.** Una biblioteca vacía muestra, además del botón para agregar, los importadores que le sirven (Steam y Backloggd para Juegos, Letterboxd e IMDb para Películas, Spotify y Discogs para Música…).
- **Tamaño de tarjeta deslizable.** Las tarjetas de la grilla cambian de tamaño con un deslizador en Apariencia o en las opciones de vista de la biblioteca, en lugar de cuatro tamaños fijos.
- **Página de inicio a elección.** Además del Inicio, la última biblioteca o la primera, Omnio puede abrir en una biblioteca concreta o en el Calendario, Estadísticas, Playlists, Arcade o Gacha.
- **Orden y vista por biblioteca.** En los ajustes de Comportamiento, cada biblioteca puede abrir con su propio orden y vista (Juegos en Kanban por tiempo jugado, Música como lista…).
- **Desenfocar portadas de contenido adulto.** Un ajuste en Comportamiento mantiene desenfocadas en toda la app las portadas y banners de los títulos marcados como 18+, Solo adultos o NC-17 hasta que pasas el mouse por encima.
- **Ocultar spoilers.** Un ajuste en Comportamiento difumina los títulos de los episodios de anime y series y de los capítulos de manga a los que todavía no llegaste; haz clic en uno para mostrarlo.
- **Recitales con la lista de temas real.** Con una clave gratuita de setlist.fm en Integraciones, el registro de recitales de un artista encuentra el show por su fecha y completa el lugar, la ciudad y los temas que se tocaron, bises incluidos; los recitales ya cargados también pueden traer su lista.
- **Colecciones completas de TMDb.** La pestaña Relacionados de una película muestra todas las de su colección en TMDb, cuántas tienes, y agrega las que faltan con un clic (con tu clave de TMDb configurada).
- **Puntajes de IMDb, Rotten Tomatoes y Metacritic.** Con una clave gratuita de OMDb en Integraciones, las películas y series muestran los puntajes de la crítica en el detalle, actualizados una vez al mes.
- **Capítulos nuevos desde MangaUpdates.** Los manga, manhwa y manhua que estás leyendo muestran cuántos capítulos salieron después del que vas, el detalle muestra el último capítulo con un enlace a sus publicaciones, y el ajuste de notificaciones de episodios nuevos ahora también avisa de capítulos nuevos.
- **Importador propio de Goodreads.** La exportación de la biblioteca trae cada libro con su estado, puntaje, fechas de lectura y de alta, reseña, notas privadas, editorial, formato, páginas y año; tus estantes pasan a ser etiquetas (un estante como "dnf" u "on-hold" marca el estado) y la serie del título pasa a ser la saga y el número del libro.
- **Importar desde Yamtrack y Tonkatsu Box.** La exportación en CSV de Yamtrack y las colecciones completas de Tonkatsu Box (.xcollx) traen cada título a su biblioteca con estado, puntaje, notas, fechas, avance y portada; los episodios cuentan para su serie y los cómics de Corea y China van a Manhwa y Manhua.
- **Importar una lista de MyAnimeList o AniList con el nombre de usuario.** Escribes el nombre de un perfil público y se traen sus listas de anime y manga, con estado, puntaje, avance, notas y portadas (y las fechas, desde AniList). Los manga de Corea y China van a Manhwa y Manhua.
- **Omnio en Android.** La app del teléfono tiene barra inferior, una pestaña de Bibliotecas, un Inicio con filas que se deslizan, editores a pantalla completa con campos cómodos para el pulgar, ajustes en pantallas propias y menús y diálogos que suben desde abajo. El gesto de volver de Android cierra lo que está encima antes de salir. La app se actualiza sola con cada versión.
- **Sincronización entre la PC y el teléfono por Wi-Fi.** Configuración → Sincronización en la PC permite que el teléfono la encuentre en tu red, verifica un código de 6 dígitos y combina las dos bibliotecas registro por registro: gana la edición más reciente y un borrado gana sobre ediciones anteriores. Las imágenes que le faltan a cada lado se copian. Un teléfono nuevo puede traer toda la biblioteca desde la pantalla de bienvenida.
- **Gacha.** Un extra nuevo para juegos gacha, con perfiles listos para Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Arknights: Endfield, Goddess of Victory: NIKKE y Make Drama: MAD:
  - Cada juego abre con una cabecera con su color y su arte, tus tiradas totales, tiradas top, pity promedio y récord de 50/50, y cinco pestañas: Banners, Fichas, Planificador, Calendario y Estadísticas. El nombre del juego abre la lista de tus juegos, así queda ordenado aunque agregues muchos.
  - Cada juego se agrega una sola vez. Si lo juegas en más de un servidor, agrega una cuenta para cada uno, con su servidor, su ID con el nombre que le da el juego (que se revisa con su formato) y, en juegos como Arknights donde los amigos te buscan con otro dato, su código de amigo; cada cuenta tiene sus propias tiradas, fichas y plan.
  - Los banners y las reglas de cada juego tal como son: en Arknights el reclutamiento estándar, Kernel, limitado, especial y de colaboración, con Focused Selection y el operador limitado tras 300 tiradas; en Endfield el reclutamiento Chartered, RE-Factor y básico y las emisiones de arsenal; en NIKKE el reclutamiento Pick Up y ordinario, con SSR, SR y R y los duplicados como límites de rotura y Cores; en Make Drama la invocación destacada y la estándar; en Zenless Zone Zero los rangos S, A y B. Los banners sin pity, como los destacados de NIKKE y Make Drama, cuentan el millaje hasta el personaje destacado. Los juegos sin armas, como Arknights, no muestran armas en ningún lado.
  - Contador de pity por banner, dibujado como un anillo con la marca del soft pity, con la garantía del 50/50, el spark y banners cuyo pity se reinicia en cada ronda.
  - Registro de tus mejores tiradas y de tu récord de 50/50.
  - Una pestaña de Estadísticas: tiradas totales y cuánto suman en la moneda del juego, dónde cayeron tus tiradas top en la escala de pity, cuántas llegaron antes del soft pity y tiradas por mes. Una línea de tiempo de cada tirada top, donde cada una puede guardar una nota y una captura.
  - Guarda el resumen como imagen, o cópialo al portapapeles.
  - Fichas de cada personaje y arma con su arte, sus copias y su nivel de duplicado, completadas a partir de tus tiradas. Los Bangboo de Zenless Zone Zero tienen su propia pestaña y su propio canal.
  - Retratos desde la wiki de cada juego, para todas las fichas de una vez o a medida que anotas tiradas.
  - Genshin Impact, Honkai: Star Rail y Zenless Zone Zero cargan en las fichas los personajes de la vitrina de tu perfil del juego a partir de tu UID, con su nivel, su nivel de duplicado y su arma.
  - Al anotar una tirada o agregar a las fichas, los nombres salen de la lista del propio juego. Los personajes con más de una versión, como Ch'en o Amiya en Arknights o el Viajero en Genshin Impact, te dejan elegir cuál.
  - Las páginas de personaje se abren como una página propia, con una pestaña para el resumen, las habilidades, los talentos, los duplicados, los materiales y la historia. Muestran el elemento, la clase, el arma y la facción del juego, las habilidades con sus íconos, lo que desbloquea cada duplicado (marcado hasta el nivel que tienes) y las historias del personaje. Los agentes de Zenless Zone Zero incluyen sus habilidades y sus informes, los operadores de Endfield sus potenciales, las Nikkes de NIKKE sus habilidades, su burst y su historia, y las compañeras de Make Drama sus habilidades y su perfil. Las fichas se pueden filtrar por elemento y clase, y ordenar por rareza, copias, más recientes, nombre o elemento.
  - Marca los personajes y armas que deseas, aunque todavía no los tengas. Sus banners aparecen primero entre las fechas del planificador y se destacan en el calendario.
  - Materiales de ascensión en las páginas de personajes y armas, sumados en todos los niveles, y el cumpleaños del personaje.
  - Las páginas de personaje muestran los banners del calendario que lo destacaron, con el último y el próximo.
  - Pestaña Galería en las páginas de personaje con el arte del personaje que guarda la wiki del juego, en las mismas secciones de la wiki: arte principal, atuendos y skins, arte de élite y de ascenso, hojas de personaje, sprites animados y animaciones de reposo, arte promocional y de festividades. Las imágenes se abren en grande y las animadas se reproducen ahí. Las compañeras de Make Drama muestran cada skin por categoría, y cada uno reproduce su modelo animado: queda en reposo, reacciona al tocarlo y puede pasar por cualquiera de sus animaciones, en la versión de Google Play o la de ONE store. Las Nikkes de NIKKE reproducen su modelo animado y el de cada skin, y los operadores de Arknights sus chibis y sus ilustraciones dinámicas, base y skins. Los modelos se acercan con la rueda o los botones y se pueden arrastrar.
  - Cumpleaños de los personajes de tus fichas en el calendario, y en Inicio con el widget Cumpleaños de gacha.
  - También páginas de armas: conos de luz, W-Engines y armas con su tipo, su pasiva, lo que da cada nivel de refinamiento y su historia.
  - El arte y los íconos de estas páginas se guardan con tu biblioteca, así se ven sin conexión.
  - Un planificador de tiradas: anota tu moneda y tus boletos, y si quieres lo que ganas por día hasta una fecha, para ver cuántas tiradas tienes frente a lo que le falta a cada banner para un top seguro y para el destacado.
  - Un calendario de banners, eventos y desafíos con el arte de cada uno y cuánto le queda. Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Arknights, Arknights: Endfield, NIKKE y Make Drama lo completan solos, con los horarios del servidor de tu cuenta; cualquier juego puede tener entradas agregadas a mano, con una imagen tuya.
  - Importación de todo tu historial de tiradas de Genshin Impact, Honkai: Star Rail, Zenless Zone Zero y Wuthering Waves desde el enlace que abre el juego. Omnio encuentra el enlace solo en tu PC, y en Wuthering Waves puedes indicarle la carpeta del juego si está en otro lugar. Las importaciones siguientes solo agregan las tiradas nuevas.
  - Genshin Impact, Honkai: Star Rail y Zenless Zone Zero también pueden importar un archivo UIGF o SRGF de otro tracker de tiradas, y guardar su registro como archivo UIGF.
- **Logros de Steam y RetroAchievements.** Importa la lista completa de logros de un juego desde Steam, con los nombres en tu idioma, los íconos y qué tan raro es cada uno. Con tu cuenta de Steam o de RetroAchievements vinculada en Configuración → Datos → Integraciones, los desbloqueos llegan con su fecha y hora exactas. Los logros se separan en el juego base y cada DLC, y la página del juego los muestra en lista, en grilla de íconos o en líneas compactas. Los logros ocultos quedan tapados hasta que los desbloqueas o los tocas.
- **Tiempo de juego desde el ejecutable.** Vincula un juego a su `.exe` y Omnio cuenta el tiempo mientras está abierto. Omnio nunca abre el juego.
- **Ediciones de juegos y portadas extra.** Un juego puede tener varias ediciones, cada una con su portada, guardar portadas además de la principal, y sus DLC y expansiones se muestran con portada en grilla o en lista.
- **Elige qué campos muestra cada biblioteca.** Los campos ocultos salen del editor y de la página de detalle, y las pestañas que quedan vacías desaparecen.
- **Arcade renovado.**
  - La grilla de 1cc se ve como las planillas que comparten los jugadores, con leyenda, interruptores para sin bombas, sin muertes y otras condiciones, orden a elección y celdas que un juego no tiene.
  - Los tableros de Touhou están listos para agregar.
  - Las celdas pueden llevar colores y la tabla se puede guardar como imagen.
  - Los juegos tienen portada, banner y una vista de tarjetas como Juegos, se agrupan por franquicia y abren un diálogo de detalles.
  - La barra lateral cuenta los juegos de Arcade.
- **Perfiles de artista desde MusicBrainz, Wikidata y Wikipedia**, completados con un clic.
- **Elige qué conservar cuando los datos descargados difieren.** Las fuentes muestran todos los campos que traen y eliges campo por campo antes de que cambie nada.
- **EPs en la línea de tiempo de una banda.**
- **Discos en la música.** La cantidad de discos está junto a la lista de canciones y las separa por disco, también en ediciones digitales.

### Cambios

- **Ajustes de Comportamiento e Integraciones más claros.** Las dos páginas ahora están agrupadas por tema (al agregar y terminar, bibliotecas, spoilers, notificaciones, la app de escritorio; juegos, películas y series, anime y cómics, música), con cada opción en una línea y su interruptor al lado. Cada servicio muestra si está listo o si le falta la clave, las claves quedan ocultas hasta que elijas mostrarlas y arriba aparecen las fuentes que no necesitan clave. El orden, la vista y la escala de puntuación por biblioteca ahora son una tabla prolija.
- **El resto de Ajustes sigue el mismo diseño.** Apariencia, bibliotecas, campos, atajos, copias de seguridad, sincronización y mantenimiento ahora están agrupados en tarjetas por tema, con cada opción en una línea junto a su control. Los importadores están ordenados por biblioteca (juegos, películas y series, libros, música…) en vez de ser una sola fila larga de botones, y la zona de peligro y Acerca de tienen su propia tarjeta.
- **Las grillas cargan y se desplazan más rápido con portadas grandes.** Las tarjetas, los widgets de Inicio y las listas muestran una copia chica de cada imagen, hecha la primera vez que aparece y guardada en la carpeta de caché; la imagen completa se sigue abriendo en el detalle y en el visor.
- **Lo que Omnio descarga para ahorrar tiempo** (la lista de títulos de AniDB, las búsquedas recientes, las tablas de los juegos) va a una carpeta de caché propia, fuera de la carpeta de datos de la biblioteca, así restaurar un respaldo ya no lo copia.
- **Las imágenes se acercan en el visor a pantalla completa**: con la rueda, un doble clic o los botones, y se arrastran una vez ampliadas.
- **Una carpeta por elemento.** Las portadas, DLC, ediciones, partidas guardadas y demás archivos de cada elemento están juntos en una carpeta con su nombre, en el idioma de la interfaz.
- **Las bibliotecas grandes abren mucho más rápido.** Las tarjetas se dibujan de a una página mientras bajas; una biblioteca de 1.500 juegos abre unas diez veces más rápido.
- **Las pestañas del editor llevan el nombre de lo que contienen:** Canciones, Episodios, Capítulos, Juego y logros, etc.
- **Arrastrar y soltar acepta cualquier archivo en escritorio**, incluidos comprimidos y partidas grandes, y los botones para agregar partidas y capturas abren el selector de archivos del sistema.
- **Casillas, interruptores y todos los botones siguen el tema de la app.**
- **Íconos de línea** en lugar de los símbolos de texto que quedaban en menús, configuración y listas de reproducción.

### Correcciones

- **Arrastrar en la app de escritorio de Windows.** Reordenar tarjetas en orden personalizado, arrastrar una tarjeta a una biblioteca de la barra lateral para moverla y reorganizar los widgets del inicio ahora funcionan también en la app de Windows. Mientras arrastras, una pequeña vista del título sigue al puntero, y Escape cancela.
- Los textos de las casillas en Ajustes ahora se ven como texto normal y no en versalitas.
- La vista previa del editor ahora muestra el estado correcto en libros y novelas visuales, en vez de siempre "Para leer".
- Las bibliotecas largas dejaban de cargar a mitad de camino al bajar.
- Los campos ocultos contaban como incompletos en la revisión de campos faltantes.
- Los logos de Arcade guardados desde SteamGridDB no se veían en las tablas.
- La sincronización con el teléfono copiaba imágenes a carpetas viejas.
- Los errores de metadatos ahora muestran la respuesta exacta del sitio.
- Completar la lista de canciones con el artista principal reemplazaba los artistas que ya estaban.
- Las portadas de DLC en la grilla perdían su forma.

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
