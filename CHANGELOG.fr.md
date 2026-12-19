# Historique des modifications

Version française des notes de chaque version, celle qu'Omnio affiche quand l'interface est en français. La référence est le [CHANGELOG.md](CHANGELOG.md), qui est aussi le texte de chaque [version sur GitHub](https://github.com/TonyMontania/Omnio/releases).

## v0.6.2 — 2026-12-18

Récupérer les métadonnées réunit en un seul endroit toutes les sources de chaque bibliothèque, avec VGMdb et les crédits de chaque piste pour la musique. Les personnages du Gacha et leurs fiches ressemblent maintenant à ceux de chaque jeu, avec les matériaux pour faire progresser chaque personnage, et les succès ressemblent à ceux de la plateforme d'où ils viennent.

### Ajouts

#### Récupérer les métadonnées

- **Toutes les sources dans un seul panneau.** SteamGridDB et PCGamingWiki se trouvent maintenant à côté d'IGDB dans Récupérer les métadonnées pour les jeux, et chacun ouvre une fenêtre pour remplir sa partie : jaquettes, bannières et logos depuis SteamGridDB, dossiers de sauvegardes et de paramètres depuis PCGamingWiki. Ils restent aussi dans les onglets Images et Jeu et succès.
- **Steam, succès et speedrun.com pour les jeux.** La fenêtre Steam apporte les notes Steam Deck et ProtonDB et liste vos nouvelles captures Steam à importer. La fenêtre des succès les importe ou les synchronise depuis Steam, Xbox, PlayStation ou RetroAchievements. La fenêtre speedrun.com ajoute vos records personnels et signale ceux que vous avez déjà.
- **VGMdb pour la musique.** VGMdb s'ouvre dans sa propre fenêtre, en cherchant déjà l'album. Ouvrez l'album et cliquez sur Utiliser cet album dans Omnio : le titre, le titre japonais, les compositeurs, la date de sortie, le label, les disques, la liste des pistes en anglais et la pochette en pleine taille arrivent. Les crédits que VGMdb indique par piste (compositeur, arrangeur, paroles, chant, instruments) s'affichent sous chaque morceau, et l'interprète ou le compositeur devient l'artiste de ce morceau.
- **Plus de sources pour les mangas et la musique.** Éditeurs en anglais et en espagnol (MangaUpdates et Wikipédia) pour les mangas, paroles de chaque piste (LRCLIB) et recherche de pochettes sur Apple Music, Deezer, Bandcamp et d'autres boutiques (Music Hoarders) pour la musique.
- **Des résultats en grille de jaquettes, le plus proche en premier.** Les sources qui renvoient des images affichent leurs résultats en grille, classés selon leur correspondance avec ce que vous avez tapé, avec un badge de correspondance exacte. Chaque source renvoie maintenant jusqu'à 40 résultats, et ajouter l'année entre parenthèses, comme dans « Berserk (2016) », choisit le bon.
- **Un logo sur chaque source,** pour parcourir vite une longue liste de sources.
- **Des erreurs qui s'expliquent.** Quand une source échoue, Omnio dit ce qui s'est passé, pourquoi et quoi faire, dans votre langue : pas de connexion, la source a mis trop de temps, une clé refusée ou manquante, trop de requêtes, la source en difficulté, et plus encore. Le message d'origine reste dans Détails.

#### Gacha

- **Des cartes comme dans le jeu.** Chaque carte de personnage suit son jeu : Arknights affiche la classe, la rareté, la phase d'élite, le potentiel et l'anneau de niveau ; Endfield sa classe, son potentiel, son élément et son niveau ; Genshin Impact, Honkai: Star Rail, Wuthering Waves et Zenless Zone Zero l'élément (avec la voie ou la spécialité), la constellation, l'eidolon, la séquence ou le mindscape et la bande de niveau de chaque jeu. Les noms longs passent sur deux lignes, et les boutons de la carte apparaissent au survol.
- **Des fiches de personnage dans le style du jeu.** Le haut de la fiche affiche l'illustration officielle, la rareté, les icônes de classe et d'élément, ainsi que le niveau, la phase d'élite ou d'ascension et les doublons, modifiables directement.
- **Changez l'image de la carte.** Choisissez n'importe quelle tenue officielle d'un opérateur d'Arknights, ou n'importe quelle image de la galerie avec Utiliser comme image, et revenez à l'originale quand vous voulez. Une image à vous peut être déplacée et agrandie dans Image de la carte, et la carte comme la page gardent ce cadrage.
- **Des matériaux pour tout.** L'onglet Matériaux additionne ce dont un personnage a besoin, réparti entre ascension, montée de niveau et compétences : talents dans Genshin Impact, traces dans Honkai: Star Rail, compétences et forte dans Wuthering Waves, promotion, compétences et compétence principale dans Zenless Zone Zero, promotions d'élite, niveaux de compétence et maîtrises dans Arknights, et compétences, talents et compétences de base dans Endfield. Les personnages déjà chargés se mettent à jour une fois pour les inclure. Chaque liste commence par la monnaie, suit l'ordre de l'inventaire du jeu et encadre chaque objet de la couleur de sa rareté.
- **Une barre du haut comme dans les autres bibliothèques.** Recherche (Ctrl+F), Filtres (possédés ou manquants, rareté, élément et classe), un engrenage avec le tri et ce qu'affichent chaque carte et l'en-tête du jeu, et un menu avec les actions du jeu.
- **Plus de champs pour chaque jeu.** Choisissez ce qu'affichent la carte du jeu et son en-tête : tirages, niveau du joueur, monnaie, tickets, tirages disponibles, meilleurs tirages, pity moyen, bilan du 50/50, nombre de personnages, comptes et dernier tirage. Les mêmes choix se trouvent dans Paramètres, Champs de la bibliothèque.
- **Des tickets spéciaux dans le planificateur.** Les tickets supplémentaires de chaque jeu (Destins de la rencontre, Passes de Star Rail, Boopons, Marées lumineuses, les permis de dix tirages et Kernel d'Arknights, et d'autres) peuvent être comptés, et vous pouvez ajouter les vôtres, comme des tickets d'événement, avec le nombre de tirages que vaut chacun.

#### Succès

- **Les succès ressemblent à leur plateforme.** Les trophées PlayStation sont en bronze, argent, or et platine, avec le nombre de chacun et la progression des trophées du jeu ; Xbox affiche le gamerscore avec son G ; Steam affiche les succès obtenus sur le total, avec une barre de rareté pour chacun et un éclat sur les plus rares ; RetroAchievements affiche les points, les RetroPoints et le type de succès.

#### Bibliothèque et fiche

- **Supprimer depuis la fiche.** Le menu Plus d'actions de la fiche de toutes les bibliothèques propose maintenant Supprimer, avec la confirmation habituelle.
- **Les web novels ont leur place.** Paramètres, Bibliothèques et la bibliothèque Light novels vide indiquent que les web novels y vont aussi, et l'éditeur explique le choix du Format.
- **Les artistes de l'album en puces.** Le champ Artiste d'un album prend un artiste par puce. Les albums avec beaucoup d'artistes affichent les deux premiers et le nombre restant sur les cartes et dans l'en-tête de la fiche (« Keiichi Okabe, Keigo Hoashi +5 »), avec tous les noms au survol et en puces dans l'Aperçu.

### Corrections

- **Les bandes originales gardent leur liste de pistes.** Les albums de type OST masquaient la liste des pistes et le label dans l'éditeur, et perdaient les pistes, le label et les genres à l'enregistrement.
- **Les albums gardent leur nombre de disques.** Il n'était enregistré qu'avec le format Physique ou Les deux, donc la liste des pistes d'un album numérique de plusieurs disques restait d'un seul bloc. Le nombre de disques de MusicBrainz ou de VGMdb est maintenant importé aussi.
- **La liste des pistes garde ses titres dans une fenêtre étroite.** La colonne du titre pouvait rétrécir jusqu'à disparaître ; le tableau défile maintenant sur le côté.
- **Les téléchargements de pochettes suivent le réglage du proxy,** comme toutes les autres requêtes.
- **Les opérateurs d'Arknights ont la bonne rareté,** comme Pramanix the Prerita en 6 étoiles, et les bonnes données quand deux opérateurs partagent une partie de leur nom.
- **Les images du Gacha se chargent toujours.** Les icônes de compétences, de talents et de matériaux d'Endfield qui manquaient s'affichent maintenant, et le tableau des bannières ne coupe plus les colonnes de rareté max et de spark. Les tenues d'Arknights absentes de la source d'images habituelle se chargent depuis une seconde, et les cartes d'Endfield utilisent l'illustration en buste du jeu au lieu d'un visage zoomé.

### Aide et retours

- **Un bug ou une idée ?** Signalez les bugs avec un [rapport de bug](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) et envoyez vos suggestions avec une [demande de fonctionnalité](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), toutes deux sur GitHub.

## v0.6.1 — 2026-12-13

Une petite version avec deux corrections.

### Corrections

- **Les nouvelles bibliothèques s'affichent pour tout le monde.** Si vous aviez déjà activé ou désactivé une bibliothèque dans les Paramètres, ou choisi vos bibliothèques sur l'écran d'accueil, Light novels, Jeux de société, Figurines et Cartes à collectionner restaient masquées, dans la barre latérale comme dans Déplacer vers une bibliothèque. Elles s'activent maintenant une fois lors de la mise à jour ; si vous en désactivez une, elle le reste. Donghua peut aussi être désactivé maintenant qu'Anime est activé.
- **Modifier un texte sur la carte d'une franchise conserve le reste de la carte.** Renommer une flèche pouvait supprimer les cartes de la carte, et modifier une étiquette de texte pouvait supprimer ses flèches. Un double-clic sur la carte ne la zoome plus non plus.

### Aide et retours

- **Un bug ou une idée ?** Signalez les bugs avec un [rapport de bug](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) et envoyez vos suggestions avec une [demande de fonctionnalité](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), toutes deux sur GitHub.
- **Désolé pour cette mise à jour soudaine.** La 0.6.0 est sortie il y a quelques heures à peine, mais ces deux bugs pouvaient masquer vos nouvelles bibliothèques ou effacer une partie de la carte d'une franchise : ils ne pouvaient pas attendre.

## v0.6.0 — 2026-12-13

Omnio 0.6.0 est la plus grosse version à ce jour. Elle ajoute quatre bibliothèques, une section Gacha complète, le portugais et le français, les succès de quatre plateformes, plus de vingt nouveaux importateurs, ainsi qu'un éditeur et des Paramètres plus clairs. L'essentiel vient d'abord ; ensuite, chaque ajout, changement et correction, regroupés par domaine.

### Points forts

- **Quatre nouvelles bibliothèques.** Light novels (aussi pour les web novels, que vous pouvez marquer comme telles), Jeux de société, Figurines et Cartes à collectionner rejoignent la barre latérale. Les jeux de société gardent chaque partie avec ses joueurs et son gagnant et se remplissent depuis BoardGameGeek. Les figurines suivent fabricant, gamme, échelle, sculpteur et précommandes. Les cartes se cherchent par impression dans Magic, Pokémon et Yu-Gi-Oh! et additionnent la valeur de votre collection.
- **Gacha.** Pity par bannière, votre effectif, des pages de personnages et d'armes avec compétences, matériaux, histoires et modèles animés, un planificateur de tirages, un calendrier des bannières et événements, des statistiques de chance et votre historique de tirages importé du jeu, pour Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Arknights: Endfield, NIKKE et Make Drama: MAD.
- **Succès de Steam, RetroAchievements, PlayStation et Xbox,** avec la date de chaque déblocage, séparés entre le jeu de base et chaque DLC. Liez un jeu à son exécutable et Omnio compte aussi votre temps de jeu.
- **Portugais et français.** Toute l'interface est disponible en portugais du Brésil et en français, en plus de l'anglais et de l'espagnol.
- **Un éditeur et des Paramètres plus clairs.** Chaque section de l'éditeur est une carte avec son titre et une courte explication, les étiquettes ont des coins droits, les choix Oui / Non forment un seul contrôle, et vous choisissez les champs affichés par chaque bibliothèque. Chaque page des Paramètres est regroupée par thème, avec une option par ligne à côté de son contrôle.
- **Arcade, repensé.** Des tableaux comme ceux que partagent les joueurs, des grilles Touhou prêtes à ajouter, des parties remplies à partir des replays Touhou, les records du monde à côté de votre meilleur score et une vidéo pour chaque partie.
- **Apportez votre bibliothèque d'où qu'elle vienne.** Nouveaux importateurs pour Kitsu, Shikimori, Playnite, GOG Galaxy, Plex, Jellyfin et Kodi, Calibre, Kobo et KOReader, Hardcover, Apple Music, Komga et Kavita, Mihon et Tachiyomi, BoardGameGeek, BG Stats, Yamtrack, Tonkatsu Box, Goodreads, Obsidian et Notion, et listes par nom d'utilisateur depuis MyAnimeList, AniList et VNDB.
- **Bien plus rapide avec les grandes bibliothèques.** Les cartes s'affichent une page à la fois et les images se chargent en petites copies : une bibliothèque de 1 500 jeux s'ouvre environ dix fois plus vite.

### Ajouts

#### Nouvelles bibliothèques et collection

- **Bibliothèque Jeux de société.** Joueurs, durée, poids, auteurs et mécaniques, un journal de chaque partie avec joueurs et gagnant, ce que vous avez payé, les détails de BoardGameGeek avec votre propre jeton, et l'import de votre collection BoardGameGeek ou d'un export BG Stats.
- **Bibliothèque Figurines.** Personnage, œuvre d'origine, fabricant, gamme, échelle, hauteur, sculpteur et code-barres, si elle est encore en boîte, les précommandes avec leur date de sortie, et ce que vous avez payé et dépensé au total.
- **Bibliothèque Cartes à collectionner.** Cherchez dans Magic (Scryfall), Pokémon TCG et Yu-Gi-Oh! (YGOPRODeck) par impression pour remplir extension, numéro, rareté, type, illustrateur, texte, image et prix du marché. Suivez exemplaires, foil, état et langue, mettez à jour le prix d'une carte depuis sa page, et voyez ce que vaut votre collection.
- **Paramètres pour les bibliothèques de collection.** Jeux de société, Figurines et Cartes à collectionner ont leurs propres champs de carte dans les Paramètres (titre, statut, détails, note, étiquettes), se trient par statut et par valeur (prix payé, ou valeur de marché pour les cartes), et Au hasard peut choisir un jeu de société que vous possédez sans y avoir joué. L'importateur Excel / CSV lit leur statut, prix payé, boutique, exemplaires, extension et fabricant.
- **Bibliothèque Light novels.** Pour les light novels et les web novels, suivies comme les mangas : volumes, chapitres, auteurs, statut de publication et relectures. AniList (en ne cherchant que les romans) et Kitsu les remplissent, le remplissage automatique d'AniList et la vérification des nouveaux chapitres de MangaUpdates fonctionnent aussi pour elles, et importer depuis MyAnimeList ou AniList amène vos light novels ici au lieu de les laisser de côté. À l'export pour MyAnimeList, elles vont dans la liste de mangas.
- **Light novel ou web novel.** Chaque entrée de Light novels peut être marquée comme l'une ou l'autre ; les web novels l'indiquent sur leur carte.
- **Collection physique de jeux.** Les jeux ont une liste d'Exemplaires physiques (Détails, Possession) : une ligne par exemplaire en boîte, avec sa console, sa région (NTSC-U, PAL, NTSC-J…), son format, ce qu'il contient (scellé, complet en boîte, en vrac…) et l'état de la boîte. Collection physique, dans le menu de la bibliothèque Jeux, montre chaque exemplaire étagère par étagère, un groupe par console. Le champ peut être désactivé dans Champs de la bibliothèque.
- **Volumes physiques pour les mangas, manhwa, manhua, comics et light novels.** Touchez les volumes de votre étagère ou saisissez des plages, ajoutez l'éditeur et le prix de l'édition, et voyez ce qui manque. La vue Volumes physiques liste chaque série avec ses trous, comme une liste de courses.
- **Valeur des disques.** Voyez ce que valent vos disques sur Discogs. Les albums sont liés à votre collection Discogs et estimés au prix de l'exemplaire le moins cher en vente, avec le total et l'estimation de Discogs pour toute votre collection.
- **Catalogue PDF.** Paramètres, Données peut enregistrer votre collection en PDF : tout, ce que vous possédez ou seulement les exemplaires physiques, pour une bibliothèque ou une liste. La mise en page inventaire liste la couverture, le format, l'état, la date d'achat et le prix de chaque exemplaire avec les totaux à la fin (pratique pour l'assurance) ; la mise en page galerie montre les couvertures. Choisissez « Enregistrer en PDF » dans la fenêtre d'impression.

#### Jeux

- **Succès de Steam et RetroAchievements.** Importez la liste complète des succès d'un jeu depuis Steam, avec les noms dans votre langue, les icônes et la rareté de chacun. Avec votre compte Steam ou RetroAchievements lié dans Paramètres, Intégrations, les déblocages arrivent avec leur date et leur heure exactes. Les succès se répartissent entre le jeu de base et chaque DLC, et la page du jeu les affiche en liste, en grille d'icônes ou en lignes compactes. Les succès cachés restent masqués jusqu'à ce que vous les débloquiez ou les touchiez.
- **Trophées PlayStation et succès Xbox.** La liste d'un jeu peut aussi venir de votre compte PlayStation ou Xbox, avec la date de chaque déblocage : choisissez le jeu de votre compte dans Jeu et succès, Liste des succès. Les trophées montrent leur grade (platine, or, argent, bronze) et leur rareté, et la liste se met à jour quand vous ouvrez le jeu. PlayStation utilise le jeton NPSSO de votre session playstation.com (Sony n'a pas d'API publique, c'est donc non officiel et cela peut cesser de fonctionner), Xbox une clé OpenXBL gratuite.
- **Temps de jeu depuis l'exécutable.** Liez un jeu à son .exe et Omnio compte le temps pendant qu'il tourne. Omnio ne lance jamais le jeu.
- **Éditions de jeux et couvertures supplémentaires.** Un jeu peut avoir plusieurs éditions, chacune avec sa couverture, garder des couvertures en plus de la principale, et ses DLC et extensions s'affichent avec leurs couvertures en grille ou en liste.
- **Prix de la liste de souhaits.** Marquez un jeu Dans ma liste de souhaits et, une fois par jour tant qu'Omnio est ouvert, il récupère le meilleur prix actuel, le plus bas historique et un lien vers l'offre ; vous recevez une notification sur le bureau quand le prix baisse. Les prix viennent de CheapShark en dollars américains, ou d'IsThereAnyDeal dans la devise de votre pays avec sa clé gratuite. Le widget « Bons plans jeux » de l'Accueil montre d'abord votre liste de souhaits, et la notification peut être désactivée dans Paramètres, Comportement.
- **Records personnels en speedrun.** Ajoutez votre nom d'utilisateur speedrun.com dans Paramètres, Intégrations, et l'onglet Jeu et succès d'un jeu peut importer vos records personnels : catégorie, temps, place au classement et date, chacun avec un lien vers la run. Mettre à jour depuis speedrun.com remplace par les temps plus récents. Seul le nom d'utilisateur est envoyé.
- **Steam Deck et ProtonDB, remplis pour vous.** Un jeu avec un lien vers la boutique Steam reçoit un bouton Vérifier sur Steam et ProtonDB à côté de ses champs de compatibilité : il définit d'un coup la catégorie Deck Verified de Valve et le niveau communautaire ProtonDB. Seul l'identifiant Steam du jeu est envoyé.
- **Captures Steam dans la galerie du jeu.** Un jeu avec un lien vers la boutique Steam reçoit un bouton Importer depuis Steam dans sa galerie de captures, qui copie les captures que Steam a prises (F12) et qui n'y sont pas encore. Cela peut aussi se faire tout seul à l'ouverture d'un jeu (Paramètres, Intégrations). Application de bureau uniquement.
- **Import depuis Playnite.** Exportez votre bibliothèque Playnite avec son module Library Exporter Advanced et choisissez le CSV : temps de jeu, statut de complétion, votre note, sources, plateformes, genres, étiquettes et favoris suivent. Les jeux déjà dans votre bibliothèque commencent décochés.
- **Import depuis GOG Galaxy.** Lit la bibliothèque que GOG Galaxy 2 garde sur votre ordinateur, avec toutes les boutiques que vous y avez connectées. Un jeu acheté sur plusieurs boutiques arrive une seule fois, avec son temps de jeu additionné, vos étiquettes et votre note, et un lien vers la boutique Steam s'il y en a un. Application de bureau uniquement ; rien n'est envoyé nulle part.

#### Films et séries

- **Où regarder.** Avec une clé TMDb, les pages de films et de séries montrent où chaque titre est en streaming, gratuit, à louer ou à acheter, avec un choix de pays mémorisé. Données de TMDb et JustWatch.
- **Bandes-annonces.** Les pages de films et de séries ont un bouton Bande-annonce qui l'ouvre sur YouTube : l'officielle dans votre langue avec une clé TMDb, ou une recherche YouTube sans clé.
- **Notes IMDb, Rotten Tomatoes et Metacritic.** Avec une clé OMDb gratuite dans Intégrations, films et séries affichent les notes de la critique dans la vue détaillée, actualisées une fois par mois.
- **Filmographies.** L'onglet Liés d'un film a une section Filmographie pour son réalisateur et ses acteurs principaux : choisissez une personne pour voir combien de ses films vous avez vus (« 4 films sur 13 réalisés par Stanley Kubrick vus »), les autres étant à un clic d'être ajoutés. Il faut une clé TMDb ; sans elle, la section montre les autres films de votre bibliothèque qui créditent cette personne.
- **Collections TMDb complètes.** L'onglet Liés d'un film montre tous les films de sa collection TMDb, combien vous en avez, et ajoute ceux qui manquent d'un clic.
- **Graphique des notes de saisons et d'épisodes.** L'onglet Saisons d'une série montre une barre par saison et une grille de vos notes d'épisodes. Une saison sans note propre utilise la moyenne de ses épisodes notés. Les anime et donghua ont la grille d'épisodes dans leur onglet Épisodes. Les deux peuvent être masqués dans Champs de la bibliothèque.
- **Dates de diffusion des séries sans clé TMDb.** Les séries que vous regardez récupèrent leur prochain épisode depuis TVmaze quand il n'y a pas de clé TMDb : le compte à rebours, le programme de la semaine et les notifications de nouvel épisode marchent d'emblée.
- **Billets de cinéma dans le journal des visionnages.** Un visionnage marqué Cinéma enregistre aussi la salle (IMAX, 3D, Dolby Cinema, 4DX…), votre siège et le prix du billet. Le journal s'affiche sur la page du film, dans un onglet Historique à côté des revisionnages.
- **Synchronisation depuis Plex, Jellyfin ou Kodi.** Lit les films et séries que vous avez regardés sur votre propre serveur multimédia : les films sont marqués comme vus avec leur date et leur note, les séries reçoivent les épisodes que vous avez vus, et les titres que vous n'avez pas encore peuvent être ajoutés. Rien ne change sur le serveur, et vous choisissez ce qui s'applique.

#### Anime, manga et comics

- **Openings et endings.** Les pages d'anime et de donghua ont un onglet Openings et endings qui liste chaque thème avec sa chanson, ses artistes et ses épisodes, depuis AnimeThemes. Chacun peut être regardé sur place ; les vidéos sont diffusées depuis leur site et rien n'est enregistré.
- **Ordre de la franchise pour les anime et donghua.** L'onglet Liés liste chaque saison, film, OVA et spécial de la franchise par ordre de sortie, à partir d'AniList. Les entrées que vous avez ouvrent leur page ou s'affichent comme vues, les autres s'ajoutent d'un clic, et les OVA et spéciaux peuvent être masqués.
- **Œuvres du même studio et moyennes par studio.** L'onglet Liés des anime et donghua montre les autres entrées de votre bibliothèque du même studio, avec la note moyenne du studio. Dans Statistiques, Studios principaux montre la moyenne de chaque studio, et une liste des studios les mieux notés classe ceux qui ont au moins deux entrées notées.
- **Bangumi comme source de métadonnées.** Anime, donghua, manga, manhwa, manhua et light novels peuvent récupérer leurs détails sur Bangumi (bgm.tv), le catalogue le plus complet pour les donghua, manhua et romans chinois. Pas besoin de clé ; cherchez avec le nom chinois ou japonais.
- **Shikimori comme source de métadonnées et import de listes.** Les mêmes bibliothèques peuvent se remplir depuis Shikimori, gratuit et sans clé, avec les noms russes à côté du romaji et de l'anglais. Votre liste Shikimori publique peut être importée par nom d'utilisateur, avec statuts, notes, progression, revisionnages et notes personnelles.
- **Nouveaux chapitres via MangaUpdates.** Les manga, manhwa et manhua que vous lisez montrent combien de chapitres sont sortis après celui où vous en êtes, la vue détaillée affiche le dernier chapitre avec un lien vers ses sorties, et le réglage de notification de nouvel épisode couvre aussi les nouveaux chapitres.
- **Qui publie une série en anglais et en espagnol.** Rechercher remplit les éditeurs anglais depuis MangaUpdates et l'édition de chaque pays hispanophone depuis Wikipédia en espagnol, et vous pouvez les ajouter ou les corriger à la main. Ils s'affichent sur la page de la série.
- **Metron pour les Comics occidentaux.** Avec un compte Metron gratuit : titre, description, couverture, numéros, statut, genres, scénaristes, artistes et éditeur. La série est liée par son identifiant Metron.
- **Liste hebdomadaire pour les Comics occidentaux.** Les nouveaux numéros qui sortent chaque mercredi pour les séries que vous suivez via Metron, semaine après semaine, avec les couvertures. Copiez-la comme liste de courses.
- **Ordres de lecture pour les événements et arcs de comics.** Récupérez les numéros d'un arc dans l'ordre depuis Metron ou collez votre propre liste, cochez chaque numéro au fil de la lecture, et voyez le suivant.
- **Les séries en cours de diffusion gardent leurs totaux à jour.** La vérification régulière des anime, donghua et séries que vous suivez augmente aussi le total d'épisodes quand une saison s'allonge, et remplit la date de fin quand un anime se termine.
- **Import depuis Kitsu.** Votre bibliothèque Kitsu publique arrive par nom d'utilisateur, anime et manga, avec couvertures, statuts, notes, progression, dates, revisionnages et notes personnelles. Les manhwa, manhua et romans vont dans leurs propres bibliothèques.
- **Import d'une liste MyAnimeList ou AniList par nom d'utilisateur.** Ses listes d'anime et de manga arrivent avec statut, note, progression, notes personnelles et couvertures (et les dates depuis AniList). Les mangas de Corée et de Chine vont dans Manhwa et Manhua.
- **Import depuis Komga ou Kavita** avec l'adresse du serveur et une clé d'API : chaque série va dans Manga, Manhwa, Manhua ou Comics occidentaux selon sa bibliothèque sur le serveur, avec auteurs, genres, éditeur, statut et les livres que vous avez lus.
- **Import d'une sauvegarde Mihon ou Tachiyomi (.tachibk).** Votre bibliothèque arrive avec ses catégories en étiquettes, auteurs, genres, couvertures, où vous en êtes, et la note et les dates d'un tracker lié.

#### Livres

- **Onglet Série.** Les livres d'une série listent toute la saga dans l'ordre des tomes, avec le statut de chaque livre et les numéros de tome absents de votre bibliothèque. Les livres peuvent aussi être triés par série.
- **Sessions de lecture.** Notez le jour, les minutes et, si vous voulez, les pages. Les livres montrent votre temps total et les pages par heure, et un Journal de lecture dans Livres rassemble les 30 derniers jours, chaque mois et chaque livre.
- **Synchronisation depuis une Kobo ou KOReader.** Statut et progression de lecture, temps passé à lire et surlignages, sans rien modifier sur l'appareil. Les livres déjà dans votre bibliothèque avancent et les autres peuvent être ajoutés.
- **Import de votre bibliothèque Calibre.** Auteurs, série et numéro, étiquettes, note, description, ISBN, formats et couvertures, copiés dans Omnio pour que la bibliothèque reste portable. La bibliothèque Calibre est seulement lue, jamais modifiée.
- **Google Books comme source,** avec plus d'éditions en espagnol et dans d'autres langues : titre, auteurs, éditeur, description, année, pages, ISBN, genres et la plus grande couverture disponible. Une clé gratuite est facultative.
- **Hardcover comme source et importateur.** Série, traducteur, genres et couverture, et votre bibliothèque Hardcover avec statut, note, dates, critique et notes privées. Utilise un jeton personnel en lecture seule.
- **Un import Goodreads dédié.** Chaque livre arrive avec son statut, sa note, ses dates, sa critique, ses notes privées, son éditeur, son format, ses pages et son année ; vos étagères deviennent des étiquettes et la série indiquée dans un titre devient la saga et le numéro du livre.

#### Musique

- **Import de votre bibliothèque Apple Music,** depuis le Library.xml qu'exporte l'app Musique ou iTunes, ou depuis la demande de données d'Apple. Les morceaux sont regroupés en albums avec leur liste de pistes, année, genres et note d'album.
- **Reconnaissance par le son dans l'analyse du dossier musical.** Les albums rangés dans des dossiers aux noms peu clairs sont identifiés par le son de leurs morceaux (AcoustID), ce qui corrige artiste, titre et année avant l'import. Utilise une clé AcoustID gratuite.
- **iTunes comme source.** Des pochettes jusqu'à 3000 px, sans clé, qui remplissent aussi titre, artiste, année, label et genre.
- **Synchronisation des écoutes depuis ListenBrainz** avec juste votre nom d'utilisateur : vos albums les plus écoutés sur une période sont associés à votre bibliothèque Musique, marqués comme écoutés et annotés avec leur nombre d'écoutes.
- **Concerts à venir** des artistes de votre bibliothèque Musique, mois par mois, dans votre pays ou partout, avec un lien vers les billets. Utilise une clé Ticketmaster gratuite.
- **Concerts avec la vraie setlist.** Avec une clé setlist.fm gratuite, le journal des concerts d'un artiste retrouve le concert par sa date et remplit la salle, la ville et les morceaux joués, rappels compris.
- **Profils d'artistes depuis MusicBrainz, Wikidata et Wikipédia,** remplis en un clic.
- **Les EP sur la chronologie d'un groupe,** et **les disques :** le nombre de disques se trouve avec la liste des morceaux et répartit les morceaux par disque, sorties numériques comprises.

#### Visual novels

- **Onglet Routes.** Dessine les routes et les fins que vous suivez : la route commune, chaque route et ses fins, avec celles que vous avez vues remplies. Cliquez sur une fin pour la marquer comme vue.
- **Traductions par langue.** Sortie officielle, traduction de fans ou traduction automatique, complète ou partielle, sortie ou annoncée. Vérifiez-les sur VNDB depuis la page de la visual novel, et vérifiez à nouveau quand vous voulez.

#### Arcade

- **La grille 1cc ressemble aux tableaux que partagent les joueurs,** avec une légende, des interrupteurs pour no-bomb, no-miss et d'autres conditions, un ordre au choix, les cases qu'un jeu n'a pas, des couleurs pour les cases, et le tableau enregistré en image. Les grilles Touhou sont prêtes à ajouter.
- **Couvertures, bannières et vue en cartes.** Les jeux d'Arcade ont une couverture, une bannière et une vue en cartes comme dans Jeux, sont regroupés par franchise et ouvrent une fenêtre de détails. La barre latérale compte les jeux d'Arcade.
- **Parties depuis les replays Touhou.** Choisissez le fichier .rpy et le score, le personnage, la difficulté, la date et le clear se remplissent tout seuls. Fonctionne avec Embodiment of Scarlet Devil, Imperishable Night, Phantasmagoria of Flower View et tous les jeux principaux depuis Mountain of Faith.
- **Records du monde pour Touhou.** Un onglet Records du monde montre le record de score vérifié pour chaque personnage et difficulté, avec le joueur, la date et un lien vers la vidéo, à côté de votre meilleur score. Les records viennent de maribelhearn.com.
- **Une vidéo pour chaque partie.** Collez un lien YouTube ou autre en enregistrant une partie, ou ajoutez-le plus tard depuis le tableau des parties ou la case de la grille.

#### Gacha

- **Jeux et comptes.** Chaque jeu s'ouvre sur un en-tête à ses couleurs et à son illustration, votre total de tirages, vos tirages max, votre pity moyen et votre bilan 50/50, et des onglets Bannières, Effectif, Planificateur, Calendrier et Statistiques. Gacha s'ouvre sur vos jeux en grille de couvertures. Si vous jouez sur plusieurs serveurs, ajoutez un compte pour chacun, avec son identifiant et son code ami ; chaque compte garde ses propres tirages, effectif et plan.
- **Les bannières et règles de chaque jeu, telles que le jeu les a,** du recrutement Kernel et limité d'Arknights aux émissions de l'Arsenal d'Endfield, en passant par les limit breaks et Cores de NIKKE et les rangs de Zenless Zone Zero. Les bannières sans pity comptent plutôt le cumul vers le personnage mis en avant. Les jeux sans armes n'affichent d'armes nulle part.
- **Compteurs de pity** dessinés en anneau avec la marque du soft pity, avec la garantie du 50/50, le spark et les bannières dont le pity repart à chaque cycle, plus un journal de vos tirages max.
- **Étoiles avec fragments, niveaux de compétence et niveau du joueur.** Les partenaires de Make Drama montent de leur rareté jusqu'à 5★ avec leurs propres Souvenirs, en montrant ce qu'il faut pour l'étoile suivante et pour le maximum, et n'importe quel jeu peut faire évoluer ses personnages ainsi (comme dans Blue Archive). Les compétences ont un niveau dans la plage de chaque jeu, modifiable par jeu, sans les passifs et avec des maximums plus bas là où le jeu en a (le Burst de Make Drama s'arrête à 5). Chaque compte garde son niveau de joueur (Adventure Rank, Trailblaze Level…), jusqu'au plafond du jeu ou sans plafond là où le jeu n'en a pas.
- **Statistiques.** Total des tirages et leur équivalent dans la monnaie du jeu, où vos tirages max sont tombés sur l'échelle de pity et les tirages par mois, avec une chronologie de chaque tirage max où chacun peut garder une note et une capture. Enregistrez le résumé en image ou copiez-le.
- **Effectif.** Chaque personnage et arme avec son illustration, ses exemplaires et son niveau de doublon, rempli à partir de vos tirages, avec des portraits du wiki de chaque jeu. Genshin Impact, Honkai: Star Rail et Zenless Zone Zero chargent les personnages de votre vitrine en jeu depuis votre UID. Les noms viennent de la liste du jeu lui-même, et les personnages qui ont plusieurs versions vous laissent choisir laquelle.
- **Pages de personnages et d'armes** avec des onglets pour le résumé, les compétences, les talents, les doublons, les matériaux et l'histoire, les bannières où ils sont apparus et leur anniversaire. Les pages Arknights montrent les modules et potentiels. Les pages d'armes montrent leur passif, leurs raffinements et leur histoire.
- **Galerie et modèles animés.** Splash arts, tenues et skins, illustrations promotionnelles, fiches de personnage et animations depuis le wiki du jeu. Les personnages de Make Drama, NIKKE et Arknights jouent leurs modèles animés, qu'on peut zoomer et déplacer. Tout est enregistré sur votre ordinateur au fil du chargement, donc les pages fonctionnent hors ligne.
- **Liste de souhaits, planificateur de tirages et calendrier.** Marquez les personnages que vous voulez ; saisissez votre monnaie et vos tickets pour voir combien de tirages vous avez face à chaque bannière ; suivez bannières, événements et défis avec leur illustration et le temps restant, remplis tout seuls pour la plupart des jeux et à la main pour n'importe lequel. Les anniversaires s'affichent dans le calendrier et sur l'Accueil.
- **Import de votre historique de tirages** depuis Genshin Impact, Honkai: Star Rail, Zenless Zone Zero et Wuthering Waves grâce au lien qu'ouvre le jeu, qu'Omnio trouve tout seul sur votre PC, ou depuis un fichier UIGF ou SRGF. Les imports suivants n'ajoutent que les nouveaux tirages.
- **Plusieurs wikis par jeu.** Les portraits sont cherchés sur chacun dans l'ordre ; le champ du wiki accepte l'adresse de n'importe laquelle de ses pages et fonctionne avec des wikis hors de Fandom et wiki.gg.

#### Accueil, recherche et vues

- **Tier lists.** Classez les titres d'une bibliothèque (ou de toutes) en rangées, de S à D par défaut, avec des noms et des couleurs modifiables. Glissez les titres à leur place, ou laissez « Remplir selon les notes » placer ceux qui sont notés. Enregistrez le résultat en PNG ou copiez-le.
- **Comparer deux titres.** Sélectionnez deux titres et cliquez sur Comparer pour les voir côte à côte, avec les genres et étiquettes en commun mis en évidence.
- **Vue partagée.** Un titre peut s'ouvrir dans un panneau à droite pendant que la bibliothèque reste à gauche (Paramètres, Apparence).
- **La suite, à un clic.** Chaque carte de Reprendre où vous en étiez a un bouton de coche qui marque l'épisode, le chapitre ou la page suivants comme faits sans ouvrir le titre.
- **Nouveaux widgets d'Accueil.** En attente de sortie, Bons plans jeux, Anniversaires des personnages (désormais avec ceux des visual novels), Ajoutés récemment et d'autres.
- **Guide de démarrage.** Les nouvelles bibliothèques ont une courte liste de premiers pas en haut de l'Accueil, qui se cochent toutes seules au fur et à mesure.
- **Commandes dans Ctrl+K.** La palette de recherche lance aussi des commandes par leur nom : n'importe quel importateur, les outils de maintenance, chaque vue et bibliothèque, l'ajout d'un élément et des réglages rapides. Tapez `>` pour toutes les lister.
- **Les bibliothèques vides montrent la voie,** avec les importateurs adaptés à chacune.
- **Parcourez une bibliothèque au clavier.** Les flèches passent d'un titre à l'autre, Entrée en ouvre un, Espace le sélectionne et la touche Menu ouvre son menu.
- **Glissez pour réordonner** les playlists, vos propres statuts et les champs personnalisés.
- **Couvertures depuis une page web.** Copiez une image ou son adresse dans votre navigateur et collez-la avec Ctrl+V sur un emplacement de couverture ou de bannière dans l'éditeur.
- **Choisissez quoi garder quand les métadonnées récupérées diffèrent.** Les sources de métadonnées montrent chaque champ qu'elles apportent, et vous choisissez champ par champ avant que quoi que ce soit change.

#### Import, export et sauvegardes

- **Import depuis Yamtrack et Tonkatsu Box,** avec statut, note, notes personnelles, dates, progression et couverture pour chaque titre.
- **Import de pages Obsidian et Notion.** L'importateur Excel / CSV lit un dossier de notes Markdown ; chaque note devient un titre et ses propriétés deviennent des colonnes à associer.
- **Sauvegardes chiffrées.** Exportez votre sauvegarde verrouillée par un mot de passe (AES-256), sûre à garder sur Dropbox, Drive ou une clé USB.
- **Export Markdown et Obsidian.** Une note par titre, dans un dossier par bibliothèque, avec ses propriétés, sa couverture, sa critique, ses notes et des liens vers les titres liés.
- **Export vers Letterboxd et Goodreads** dans leurs CSV d'import, avec notes, dates, étiquettes et critiques.
- **Flux RSS de ce que vous terminez,** enregistré avec l'export du site HTML.
- **Partagez une image** d'un seul titre, d'un mois de titres terminés ou de votre top 10 par bibliothèque et année, en PNG ou dans le presse-papiers.

#### Paramètres, apparence et accessibilité

- **Choisissez les champs affichés par chaque bibliothèque.** Les champs masqués quittent l'éditeur et la page de détail, et les onglets restés vides disparaissent.
- **Vos propres statuts par bibliothèque,** comme « En train de rejouer » ou « En attente de la suite », qui comptent comme l'un des statuts de la bibliothèque pour que les statistiques, le Kanban et la progression continuent de fonctionner.
- **Échelle de notes par bibliothèque :** 5 étoiles avec demi-étoiles, 5 étoiles entières, de 1 à 10 ou de 1 à 100. Les notes sont stockées de la même façon en dessous, donc changer ne fait rien perdre.
- **Tri et vue par bibliothèque,** et une **page de démarrage au choix,** y compris une bibliothèque précise, Calendrier, Statistiques, Playlists, Arcade ou Gacha.
- **L'Ajout rapide remplit les détails** depuis AniList, Open Library, TMDb ou IGDB quand un résultat porte exactement ce titre, sans remplacer ce que vous avez saisi.
- **Flouter les couvertures pour adultes** et **masquer les spoilers** des épisodes et chapitres que vous n'avez pas encore atteints.
- **CSS personnalisé, n'importe quelle couleur d'accent, taille du texte et de l'interface** de 90 % à 140 %, **premier jour de la semaine et format de date.**
- **Curseur de taille** pour les cartes de la grille.
- **Accessibilité.** Une option Plus de contraste, des fenêtres annoncées qui gardent le focus clavier, des champs et boutons étiquetés, des messages lus à voix haute et un lien Aller au contenu.
- **Prise en charge des manettes,** avec la croix ou le stick pour se déplacer, A pour sélectionner et B pour revenir.
- **Interface entièrement en portugais et en français.**

#### Bureau

- **Discord Rich Presence.** Votre profil Discord peut afficher le jeu auquel vous jouez, ou aussi le titre ouvert. Les titres marqués 18+ ne sont jamais affichés. Désactivé par défaut.
- **Verrouillage par code PIN** à l'ouverture d'Omnio et après un moment d'inactivité, avec Ctrl+L pour verrouiller tout de suite.
- **Démarrer avec Windows,** en fenêtre ou réduit.
- **Zone de notification et raccourci pour l'Ajout rapide** qui fait apparaître Omnio depuis n'importe quelle autre application.

### Modifications

- **L'éditeur montre chaque section sous forme de carte** avec son titre et une courte explication, comme les pages des Paramètres.
- **Étiquettes à coins droits et Oui / Non segmenté dans les éditeurs.** Les étiquettes ont des coins droits et la police normale, avec un bouton de suppression qui devient rouge au survol ; les choix Oui / Non forment un seul contrôle segmenté, et les suggestions de plateformes ont un bord en pointillés.
- **Arcade et Gacha rejoignent les autres bibliothèques,** par ordre alphabétique, dans la barre latérale et dans Paramètres, Bibliothèques.
- **Des Paramètres plus clairs.** Chaque page est regroupée en cartes par thème, avec chaque option sur une ligne à côté de son contrôle. Chaque service indique s'il est prêt ou s'il lui manque une clé, les clés restent masquées jusqu'à ce que vous choisissiez de les afficher, et les importateurs sont triés par bibliothèque.
- **Les grilles se chargent et défilent plus vite avec de grandes couvertures.** Les cartes, les widgets de l'Accueil et les listes montrent une petite copie de chaque image ; l'image complète s'ouvre toujours dans le détail et la visionneuse.
- **Les grandes bibliothèques s'ouvrent bien plus vite.** Les cartes s'affichent une page à la fois au fil du défilement.
- **Les téléchargements qu'Omnio garde pour gagner du temps** vivent dans un dossier de cache à part, donc restaurer une sauvegarde ne les copie plus.
- **Un dossier par élément.** Les couvertures, DLC, éditions, sauvegardes et autres fichiers de chaque élément sont réunis dans un dossier à son nom, dans la langue de l'interface.
- **Les images se zooment dans la visionneuse plein format** avec la molette, un double clic ou les boutons.
- **Les onglets de l'éditeur portent le nom de leur contenu :** Morceaux, Épisodes, Chapitres, Jeu et succès, etc.
- **Le glisser-déposer accepte n'importe quel fichier sur le bureau,** et les boutons Ajouter des sauvegardes et captures ouvrent le sélecteur de fichiers du système.
- **Cases à cocher, interrupteurs et tous les boutons suivent le thème de l'application,** et des icônes au trait remplacent les derniers symboles textuels.

### Corrections

- **Les noms longs dans la chronologie des membres d'un artiste** ne sont plus coupés ; la colonne des noms s'adapte au plus long.
- **Importer un fichier Excel / CSV dans Visual novels** n'oublie plus la colonne de statut.
- **« Enregistrer comme modèle », « Délier » et « Tout effacer »** utilisent le style de bouton de l'application au lieu du gris du système.
- **Les onglets de l'éditeur sans champs pour une bibliothèque** sont masqués.
- **Les noms longs de bibliothèques dans la barre latérale** (« Cartas Coleccionables », « Quadrinhos ocidentais », « Cartes à collectionner ») ne sont plus coupés.
- **Les onglets de statut qui ne tiennent pas dans la barre du haut** s'estompent sur le bord pour montrer qu'il y en a d'autres, défilent avec la molette et gagnent de la place dans les fenêtres étroites.
- **Les playlists et le calendrier des sorties** affichent leurs compteurs dans votre langue, et le calendrier vide s'explique avec des mots simples au lieu de noms de champs.
- **L'éditeur de Visual novels** appelle sa carte de statut Statut de jeu au lieu de Statut de lecture.
- **Les boutons Modifier et Terminé** dans Arcade, l'Accueil, les pages d'artistes et les notes de franchises utilisent les mêmes icônes au trait que le reste de l'application.
- **La maintenance connaît les nouvelles bibliothèques.** Auditer les éléments incomplets vérifie les Visual novels et le statut des jeux de société, figurines et cartes à collectionner ; le guide d'envoi d'images couvre Visual novels, Light novels, Jeux de société, Figurines, Cartes à collectionner, Arcade et Gacha ; et À propos et l'écran d'accueil citent toutes les bibliothèques.
- **Modifier le jeu n'affiche plus les doublons d'armes** pour les jeux sans armes, comme Arknights, NIKKE et Make Drama.
- **Les boutons d'import et d'export dans les Paramètres** ne coupent plus les noms longs.
- **Les couvertures et images** ne cassent plus après avoir changé de langue plusieurs fois de suite.
- **Le glisser dans l'application de bureau sous Windows** fonctionne pour réordonner les cartes, déplacer une carte vers une autre bibliothèque et arranger les widgets de l'Accueil.
- **Images du Gacha :** les icônes de compétences, potentiels et matériaux ne s'affichent plus cassées, les images d'Arknights viennent d'une source qui suit les nouveaux opérateurs, les portraits de Make Drama viennent de la base de données des fans du jeu, les modèles animés fonctionnent à nouveau avec leurs fonds alignés, les opérateurs récents d'Arknights montrent leurs détails, et les contrôles d'image ne passent plus sous les boutons de la fenêtre.
- **Petites corrections :** les libellés des cases à cocher dans les Paramètres s'affichent en texte normal ; l'aperçu de l'éditeur montre le bon statut pour les livres et les visual novels ; les longues bibliothèques ne s'arrêtent plus de charger en cours de route ; les champs masqués ne comptent plus comme incomplets dans la vérification des champs manquants ; les logos Arcade de SteamGridDB s'affichent dans les tableaux ; les erreurs de métadonnées montrent la réponse exacte du site ; remplir une liste de morceaux avec l'artiste principal garde les artistes déjà présents ; les couvertures de DLC gardent leur forme dans la grille.

### Aide et retours

- **Le portugais et le français sont nouveaux.** Si vous repérez une erreur dans l'une des deux traductions, toute aide pour la corriger est plus que bienvenue : ouvrez une [issue](https://github.com/TonyMontania/Omnio/issues) ou proposez une pull request.
- **Un bug ou une idée ?** Signalez les bugs avec un [rapport de bug](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) et envoyez vos suggestions avec une [demande de fonctionnalité](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), toutes deux sur GitHub.
