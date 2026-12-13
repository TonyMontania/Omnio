<div align="center">

<img src="public/omnio-logo.svg" width="96" alt="Logo do Omnio">

# Omnio

[English](README.md) · [Español](README.es.md) · **Português** · [Français](README.fr.md)

**Todos os hobbies que você acompanha, em um app que fica no seu computador.**

Jogos · Música · Filmes · Séries · Anime · Donghua · Mangá · Manhwa · Manhua · Quadrinhos · Light Novels · Livros · Visual Novels · Jogos de Tabuleiro · Figures · Cartas Colecionáveis · Arcade · Gacha

[![Download](https://img.shields.io/badge/Download-%C3%BAltima%20vers%C3%A3o-c9a227?style=for-the-badge)](https://github.com/TonyMontania/Omnio/releases/latest)

[![Última versão](https://img.shields.io/github/v/release/TonyMontania/Omnio?color=c9a227&label=vers%C3%A3o)](https://github.com/TonyMontania/Omnio/releases/latest)
[![Data da versão](https://img.shields.io/github/release-date/TonyMontania/Omnio?color=c9a227&label=lan%C3%A7ada)](https://github.com/TonyMontania/Omnio/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/TonyMontania/Omnio/total?color=c9a227)](https://github.com/TonyMontania/Omnio/releases)
[![Testes](https://github.com/TonyMontania/Omnio/actions/workflows/test.yml/badge.svg)](https://github.com/TonyMontania/Omnio/actions/workflows/test.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-c9a227)](LICENSE)

![Plataformas: Windows · macOS · Linux](https://img.shields.io/badge/plataformas-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-informational)
![Local primeiro](https://img.shields.io/badge/local-sem%20conta%20%C2%B7%20sem%20telemetria-success)
[![Feito com Tauri](https://img.shields.io/badge/feito%20com-Tauri%202-24C8DB?logo=tauri&logoColor=white)](https://tauri.app/)
[![Estrelas no GitHub](https://img.shields.io/github/stars/TonyMontania/Omnio?style=social)](https://github.com/TonyMontania/Omnio/stargazers)

</div>

**Seu próprio Letterboxd, Backloggd, MyAnimeList e Goodreads em um só app, no seu computador e sem conta.**

- **16 bibliotecas, mais Arcade e Gacha, em um só app**: chega de um site diferente para cada hobby.
- **Metadados com um clique de 20 fontes**: capas, descrições, faixas, elenco, tags, preços de cartas.
- **Feito para colecionadores**: conquistas da Steam, RetroAchievements, PlayStation e Xbox, cópias físicas e estantes, jogos de tabuleiro, figures e cartas colecionáveis com quanto valem, tabela de 1cc para jogos de arcade e contador de pity para jogos gacha.
- **Seu, offline**: sem contas, sem nuvem, sem telemetria. Sua biblioteca é uma pasta de arquivos JSON que pertence a você.

https://github.com/user-attachments/assets/82b0c326-aa91-4cf0-a5a1-38c2cf101782

## Conteúdo

- [Veja em ação](#veja-em-ação)
- [Instalação](#instalação)
- [Por que o Omnio](#por-que-o-omnio)
- [Recursos](#recursos)
- [Fontes de metadados](#fontes-de-metadados)
- [Armazenamento](#armazenamento)
- [Atalhos de teclado](#atalhos-de-teclado)
- [Privacidade](#privacidade)
- [Créditos](#créditos)
- [Licença](#licença)

## Veja em ação

<table>
<tr><td colspan="2" valign="top"><img src="docs/screenshots/home.jpg" alt="Início do Omnio"><br><sub>Início: um painel de widgets que você pode arrastar, redimensionar e reorganizar: o que você está acompanhando, um carrossel de capas, números grandes, algo para escolher do seu backlog e mais.</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screenshots/library.jpg" alt="Grade da biblioteca do Omnio"><br><sub>Biblioteca: navegação pelas capas com filtros de status, busca, ordenação, agrupamento e ações em massa.</sub></td><td width="50%" valign="top"><img src="docs/screenshots/detail.jpg" alt="Página de detalhes do Omnio"><br><sub>Página de detalhes: banner, capa, suas estatísticas num relance e tudo o que as fontes de metadados preencheram.</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screenshots/editor.jpg" alt="Editor do Omnio"><br><sub>Editor: abas para cada parte do item, prévia ao vivo do card e da página de detalhes, e metadados com um clique de 20 fontes.</sub></td><td width="50%" valign="top"><img src="docs/screenshots/stats.jpg" alt="Estatísticas do Omnio"><br><sub>Estatísticas: tempo investido por biblioteca, distribuição por status, atividade de conclusão e seus desenvolvedores, publicadoras e plataformas mais frequentes.</sub></td></tr>
</table>

## Instalação

| Sistema | Jeito mais rápido |
| --- | --- |
| **Windows** | [instalador `-setup.exe`](https://github.com/TonyMontania/Omnio/releases/latest), ou o `.zip` portátil |
| **macOS** | [`.dmg`](https://github.com/TonyMontania/Omnio/releases/latest): `aarch64` para Apple Silicon, `x64` para Intel |
| **Linux** | [`.AppImage`](https://github.com/TonyMontania/Omnio/releases/latest), `.deb` ou `.rpm` |

As versões não são assinadas, então o SmartScreen do Windows e o Gatekeeper do macOS mostram um aviso na primeira vez que você abre o app. Os detalhes de cada pacote estão abaixo.

<details>
<summary><b>Windows: todos os pacotes</b></summary>

| Pacote | Arquivo | Comando | Observações |
| --- | --- | --- | --- |
| **Instalador NSIS** | `Omnio_<version>_x64-setup.exe` | clique duas vezes | Por usuário, sem administrador. O recomendado. |
| **Instalador MSI** | `Omnio_<version>_x64_en-US.msi` | `msiexec /i Omnio_<version>_x64_en-US.msi /qb` | Para implantações por política de grupo / SCCM / Intune. |
| **ZIP portátil** | `Omnio_<version>_windows-portable.zip` | extraia e abra `omnio.exe` | O Windows 10 21H2+ e todo Windows 11 já têm o WebView2. Em versões mais antigas, instale o [runtime Evergreen](https://developer.microsoft.com/microsoft-edge/webview2/) uma vez; sem ele, `omnio.exe` fecha na hora sem abrir janela. |

Os dados ficam em `%APPDATA%\com.omnio.app\` (a versão portátil os guarda ao lado de `omnio.exe`).

</details>

<details>
<summary><b>macOS: todos os pacotes</b></summary>

| Pacote | Arquivo | Comando | Observações |
| --- | --- | --- | --- |
| **DMG (Apple Silicon)** | `Omnio_<version>_aarch64.dmg` | arraste para Aplicativos | Para Macs M1 / M2 / M3 / M4. |
| **DMG (Intel)** | `Omnio_<version>_x64.dmg` | arraste para Aplicativos | Para Macs anteriores ao Apple Silicon. |

Primeira abertura no macOS 14 Sonoma ou anterior: clique com o botão direito em **Abrir** → **Abrir**. No macOS 15 Sequoia esse atalho não existe mais, então rode uma vez no Terminal:

```bash
xattr -cr /Applications/Omnio.app
open /Applications/Omnio.app
```

O `xattr -cr` remove a marca de quarentena que o Gatekeeper colocou no download. O mesmo comando funciona em versões mais antigas do macOS, se preferir pular o clique direito.

Os dados ficam em `~/Library/Application Support/com.omnio.app/`.

</details>

<details>
<summary><b>Linux: todos os pacotes</b></summary>

| Pacote | Arquivo | Comando | Observações |
| --- | --- | --- | --- |
| **AppImage** | `omnio_<version>_amd64.AppImage` | `chmod +x omnio_<version>_amd64.AppImage && ./omnio_<version>_amd64.AppImage` | Universal. Debian / Ubuntu 22.04+ precisam de `libfuse2` (`sudo apt install libfuse2`). Sem FUSE? Rode com `./omnio_<version>_amd64.AppImage --appimage-extract-and-run`. |
| **Pacote Debian** | `omnio_<version>_amd64.deb` | `sudo dpkg -i omnio_<version>_amd64.deb` | Debian, Ubuntu, Mint, Pop!_OS, elementary. |
| **Pacote RPM** | `omnio-<version>-1.x86_64.rpm` | `sudo dnf install ./omnio-<version>-1.x86_64.rpm` | Fedora, RHEL, CentOS Stream, Rocky, Alma, openSUSE. |

Os dados ficam em `~/.local/share/com.omnio.app/`.

</details>

Quer compilar a partir do código? Veja [CONTRIBUTING.md → Running locally](CONTRIBUTING.md#running-locally).

## Por que o Omnio

| | Sites de acompanhamento | Planilhas | **Omnio** |
| --- | :---: | :---: | :---: |
| Todos os hobbies em um só lugar | Um site por hobby | ✓ | ✓ |
| Capas e metadados preenchidos para você | ✓ | — | ✓ |
| Funciona offline | — | ✓ | ✓ |
| Não precisa de conta | — | ✓ | ✓ |
| Seus dados ficam no seu disco | — | ✓ | ✓ |
| Importa de MAL, AniList, Steam, Letterboxd, Goodreads… | Em parte | — | ✓ |
| Gratuito e de código aberto | Depende | — | ✓ |

## Recursos

<table>
<tr>
<td width="33%" valign="top">

**Acompanhe**

- **16 bibliotecas**: Jogos · Música · Filmes · Séries · Anime · Donghua · Mangá · Manhwa · Manhua · Quadrinhos Ocidentais · Light Novels · Livros · Visual Novels · Jogos de Tabuleiro · Figures · Cartas Colecionáveis, com Arcade e Gacha na mesma lista
- **Editor com abas**, um card por seção e prévia ao vivo do card e da página de detalhes; escolha quais campos cada biblioteca mostra, e as abas que ficam vazias somem
- **Visualizações**: grade, lista, compacta, Kanban por status, linha do tempo por ano de lançamento e um diário do que você adicionou e terminou
- **Campos personalizados** por biblioteca, no editor e, se quiser, como etiqueta no card
- **Ações em massa**: selecione vários cards para mudar status, nota, tags, grupos ou mover entre bibliotecas
- **Hierarquia de tags**: aninhe tags (`jrpg → por turnos`); filtrar pela tag pai inclui todas as filhas
- **Notas do seu jeito**: 5 estrelas com meias, 5 estrelas inteiras, de 1 a 10 ou de 1 a 100, por biblioteca
- **Seus próprios status** por biblioteca, como "Rejogando" ou "Esperando a sequência"
- **Tier lists**: classifique uma biblioteca em fileiras de S a D e salve como imagem
- **Modelos de item**: salve os valores que você quer pré-preenchidos por categoria
- **Playlists**: listas ordenadas que misturam itens de todas as bibliotecas

</td>
<td width="33%" valign="top">

**Descubra**

- **Metadados e capas com um clique** de 20 fontes (veja abaixo), escolhendo campo por campo o que manter. Guardados em cache local por 24 h
- **Adição rápida** pela barra lateral, ou cole uma URL do IGDB / TMDb / AniList / VNDB / Steam no campo do título e a busca abre já preenchida
- **Busca global (Ctrl+K)** em todas as bibliotecas, com operadores (`favorite:true`, `year:>2020`, `status:playing`)
- **Painel de widgets no Início**: Continue de onde parou, Em exibição, Lançamentos desta semana, Carrossel de capas, Números grandes, Neste dia, Distribuição de notas, Melhores do ano, Gênero em destaque, Escolha do seu backlog e mais. Arraste e solte, redimensione e adicione rápido pela barra lateral
- **Calendário de lançamentos**: próximos lançamentos e datas de exibição, exportável para iCal
- **Séries em exibição**: contagem regressiva do próximo episódio nos cards de anime, navegador de temporadas do AniList e notificações opcionais de episódios novos
- **Sorteio**: deixe o Omnio escolher o próximo item do seu backlog
- **Onde assistir, trailers e notas da crítica** para filmes e séries, aberturas e encerramentos para anime
- **Linha do tempo da franquia** entre bibliotecas, por seções ou como um diagrama livre
- **Estatísticas**: distribuição por categoria e mapa de atividade, matriz de gêneros entre bibliotecas, gráfico mensal de adicionados vs. terminados, mais bem avaliados / artistas / gêneros / gravadoras / desenvolvedores / publicadoras / plataformas
- **Compare dois títulos** lado a lado, e abra títulos ao lado da lista em tela dividida

</td>
<td width="33%" valign="top">

**Seus dados são seus**

- **Totalmente local**: sem contas, sem telemetria, sem analytics
- **Importar**: MAL / AniList (arquivo ou usuário), Kitsu, Shikimori, VNDB, Steam, Playnite, GOG Galaxy, jogos instalados da Steam / GOG / Epic, Letterboxd, IMDb, Trakt.tv, Plex / Jellyfin / Kodi, Backloggd, Serializd, Yamtrack, Tonkatsu Box, Spotify, Apple Music, RateYourMusic, Last.fm, ListenBrainz, Discogs, pastas de música, Goodreads, StoryGraph, Hardcover, Calibre, Kobo / KOReader, destaques do Kindle, Komga / Kavita, Mihon / Tachiyomi, BoardGameGeek, BG Stats, Obsidian, Notion, Excel / CSV / TXT
- **Exportar**: site HTML estático com feed RSS, notas Markdown / cofre do Obsidian, XML do MAL, CSV para Letterboxd e Goodreads, catálogo em PDF da sua coleção, iCal do calendário de lançamentos, CSV por categoria, imagens para compartilhar e Retrospectiva do ano
- **Backups rotativos**: 5 cópias automáticas a cada salvamento, restaure qualquer uma; cópia agendada opcional para uma pasta (Dropbox, OneDrive…) e backups protegidos por senha
- **Ferramentas de limpeza**: encontre duplicados, junte variações de gêneros e funções, revise campos faltando, conserte capas quebradas, confira a discografia de um artista para achar álbuns que faltam
- **Atualiza sozinho**: baixa a versão que corresponde a como você instalou o Omnio, confere o SHA-256, instala e reabre
- **Interface em inglês, espanhol, português do Brasil e francês**
- **Suporte a proxy HTTP** em todas as requisições
- **11 temas × 8 cores de destaque** (ou a cor que você escolher): Dark / Light / AMOLED / Nord / Tokyo Night / Solarized / Dracula / Catppuccin / Rosé Pine / Gruvbox / Everforest, mais o seu próprio CSS
- **Bloqueio por PIN, opções de acessibilidade e suporte a controle**

</td>
</tr>
</table>

**Para colecionadores**

- **Jogos de Tabuleiro**: jogadores, duração, peso, designers e mecânicas, um registro de cada partida com o vencedor, dados do BoardGameGeek e importação da sua coleção do BGG ou do BG Stats
- **Figures**: fabricante, linha, escala, escultor, pré-vendas com a data de lançamento e quanto você gastou
- **Cartas Colecionáveis**: Magic, Pokémon e Yu-Gi-Oh! por impressão, com cópias, foil, estado e valor de mercado do Scryfall, Pokémon TCG e YGOPRODeck
- **Cópias físicas**: jogos em caixa por console e região, volumes de mangá na sua estante com o que falta, e quanto valem seus discos no Discogs
- **Arcade**: registro de pontuações e 1cc para shmups e jogos de arcade, com tabelas como as que os jogadores compartilham, tabelas de Touhou prontas para adicionar, partidas preenchidas a partir de replays de Touhou, recordes mundiais ao lado do seu melhor, vídeos de cada partida e a tabela como imagem
- **Gacha**: pity por banner com o 50/50 e o spark, contas por servidor com id e código de amigo, um elenco com cópias e níveis de duplicata, páginas de personagens e armas com abas de habilidades, duplicatas, materiais, histórias e uma galeria de artes, skins e modelos animados que você pode reproduzir e ampliar, lista de desejos, planejador de tiros, calendário de banners, eventos e aniversários, estatísticas de sorte com uma linha do tempo dos melhores tiros, e o histórico de tiros de Genshin Impact, Honkai: Star Rail, Zenless Zone Zero e Wuthering Waves importado pelo link do jogo ou por um arquivo UIGF. Perfis prontos para Genshin, Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Endfield, NIKKE e Make Drama
- **Conquistas**: a lista completa da Steam com ícones e raridade, suas datas de desbloqueio da Steam, RetroAchievements, PlayStation e Xbox, separadas por DLC
- **Tempo de jogo**: vincule um jogo ao executável e o Omnio conta o tempo enquanto ele está aberto
- **Extras de desktop**: Discord Rich Presence, iniciar com o Windows, ícone na bandeja e um atalho global para a Adição rápida

## Fontes de metadados

Clique no botão **↗** do painel de metadados para buscar, escolher e preencher automaticamente. As chaves de API (só nas fontes que pedem) vão em **Configurações → Integrações**. A matriz completa de campos está em [`docs/FETCHER_FIELDS.md`](docs/FETCHER_FIELDS.md).

As fontes estão agrupadas pela biblioteca que alimentam. Tudo o que diz *Sem chave* funciona de cara.

**Jogos**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [IGDB](https://www.igdb.com/) | Metadados completos e tipo de origem (Remake / Remaster / Port…) | Client ID + Secret da Twitch (grátis) |
| [SteamGridDB](https://www.steamgriddb.com/) | Capas, banners, logos, heroes | Chave de API grátis |
| [PCGamingWiki](https://www.pcgamingwiki.com/) | Pastas de saves e configurações por sistema | Sem chave |

**Filmes e Séries**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [TMDb](https://www.themoviedb.org/) | Títulos, elenco, equipe, fundos, duração, temporadas + episódios, onde assistir | Chave de API grátis |
| [TVmaze](https://www.tvmaze.com/) | Próximo episódio das séries que você está vendo quando não há chave do TMDb | Sem chave |
| [OMDb](https://www.omdbapi.com/) | Notas do IMDb, Rotten Tomatoes e Metacritic | Chave de API grátis |

**Anime e Donghua**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [AniList](https://anilist.co/) | Metadados completos, tags, relações | Sem chave |
| [AniDB](https://anidb.net/) | Tags com peso, referências mais precisas (cole o AID) | Nome de cliente registrado |
| [Kitsu](https://kitsu.app/) | Classificação etária quando o AniList não tem | Sem chave |
| [Bangumi](https://bgm.tv/) | O catálogo mais completo de donghua; nomes em chinês e japonês | Sem chave |
| [Shikimori](https://shikimori.one/) | Dados com nomes em russo junto ao romaji e ao inglês | Sem chave |

**Mangá · Manhwa · Manhua · Quadrinhos Ocidentais · Light Novels**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [AniList](https://anilist.co/) | Metadados completos para mangá e afins | Sem chave |
| [MangaDex](https://mangadex.org/) | Metadados completos + ID do MangaDex para o link de "capítulos novos" | Sem chave |
| [Kitsu](https://kitsu.app/) | Alternativa para mangá | Sem chave |
| [Bangumi](https://bgm.tv/) e [Shikimori](https://shikimori.one/) | Mangá e afins e light novels, principalmente manhua e novels chinesas | Sem chave |
| [MangaUpdates](https://www.mangaupdates.com/) | Capítulos novos depois do que você está, editoras em inglês | Sem chave |
| [ComicVine](https://comicvine.gamespot.com/) | Quadrinhos Ocidentais (Marvel, DC, Image, independentes) | Chave de API grátis |
| [Metron](https://metron.cloud/) | Quadrinhos Ocidentais, os lançamentos da semana e arcos em ordem de leitura | Conta grátis |

**Música**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [MusicBrainz](https://musicbrainz.org/) + [Cover Art Archive](https://coverartarchive.org/) | Título, artista, faixas, produtores, capa, escolha de edição | Sem chave |
| [iTunes](https://www.apple.com/itunes/) | Capas de álbum de até 3000 px, título, artista, ano, gravadora, gênero | Sem chave |
| [lrclib](https://lrclib.net/) | Letra de cada faixa (sincronizada quando existe) | Sem chave |
| [Discogs](https://www.discogs.com/) | Quanto valem seus discos | Token pessoal |
| [Last.fm](https://www.last.fm/) | Sincroniza seus álbuns mais ouvidos (marca os encontrados como ouvidos) | Chave de API grátis + usuário |

**Livros**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [OpenLibrary](https://openlibrary.org/) | Título, autores, descrição, editora, ISBN, capa | Sem chave |
| [Google Books](https://books.google.com/) | Mais edições, principalmente em espanhol e outros idiomas | Chave grátis opcional |
| [Hardcover](https://hardcover.app/) | Série, tradutor, gêneros, capa e sua biblioteca do Hardcover | Token pessoal |

**Visual Novels**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [VNDB](https://vndb.org/) | Descrição, nomes alternativos, engine, tags, capturas, personagens + equipe, capas por região, relações, traduções | Sem chave |

**Jogos de Tabuleiro**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [BoardGameGeek](https://boardgamegeek.com/) | Jogadores, duração, peso, designers, mecânicas, categorias, capa; sua coleção e partidas | Token pessoal |

**Cartas Colecionáveis**

| Fonte | O que preenche | Acesso |
| --- | --- | --- |
| [Scryfall](https://scryfall.com/) | Magic: The Gathering, cada impressão com seu preço | Sem chave |
| [Pokémon TCG](https://pokemontcg.io/) | Cartas de Pokémon por coleção, com preços do TCGplayer e Cardmarket | Sem chave |
| [YGOPRODeck](https://ygoprodeck.com/) | Cartas de Yu-Gi-Oh! por coleção, com preços | Sem chave |

As figures são cadastradas à mão: nenhum banco de dados de figures oferece uma API gratuita.

## Armazenamento

Sua biblioteca fica em duas pastas dentro do diretório de dados de apps do sistema (ou ao lado do executável na versão portátil):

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
  backups/1..5/          ← 5 cópias rotativas
cache/                   ← buscas de metadados e downloads, pode apagar
assets/
  <Library>/<Title>/<Kind>/<file>
  Games/A Hat in Time/Covers/A Hat in Time cover.png
```

Cada biblioteca é seu próprio JSON: editar um jogo só reescreve `games.json`, então se um arquivo se corromper, os outros continuam intactos. As capas, DLC, edições, saves e capturas de cada item ficam juntos numa pasta com o nome dele, então navegar por `assets/` no Explorer / Finder continua fazendo sentido.

## Atalhos de teclado

- **Ctrl+K**: busca global em todas as bibliotecas
- **Ctrl+F**: busca dentro da biblioteca atual
- **Ctrl+Z / Ctrl+Shift+Z** (ou **Ctrl+Y**): desfazer / refazer
- **Ctrl+H**: ir para o Início
- **F5**: recarregar os dados do disco
- **?**: lista completa de atalhos
- **Clique direito**: ações rápidas em qualquer card
- **Shift+clique**: seleção múltipla
- **Esc**: fechar janela / painel

Todo atalho pode ser mudado ou desativado em **Configurações → Atalhos de teclado**.

## Privacidade

- **Sem contas, sem telemetria, sem analytics.** Nada é enviado para servidor nenhum.
- **Conexões só para o que você usa**: buscas de metadados quando você pesquisa, a verificação de atualizações no GitHub Releases ao abrir o app e, enquanto o Omnio está aberto, uma consulta a cada 15 minutos ao AniList (e ao TMDb, se você colocou sua chave) pelo próximo episódio das séries em exibição na sua biblioteca. As verificações que você mesmo ativa (preços da lista de desejos, capítulos novos, capturas da Steam, status no Discord) só rodam enquanto estão ligadas, e o Discord é acessado no seu próprio computador, não pela internet.
- **As chaves de API** que você cola em Configurações → Integrações ficam em `data/settings.json` no seu disco e só são usadas nas requisições daquela fonte.
- **Nenhum rastreador de terceiros** no app nem no site HTML exportado.

## Créditos

- **Arcade → modo Grade** é uma reimplementação de [doopu/1ccTracker](https://github.com/doopu/1ccTracker): mesma linguagem visual e o mesmo vocabulário de marcas por célula (1cc / no-miss / no-bomb / pacifist / all-clear / extra-clear), integrado ao modelo de dados do Omnio.
- **Gacha → modelos animados** vêm dos projetos de fãs que os mantêm: [Make Drama: MAD database](https://mad.altterisk.cc/), [Nikke-db](https://github.com/Nikke-db/Nikke-db.github.io) e [Ark-Models](https://github.com/isHarryh/Ark-Models), com os nomes de skins em inglês de Arknights de [ArknightsGameData_YoStar](https://github.com/Kengxxiao/ArknightsGameData_YoStar). Eles rodam no [Spine Runtimes](https://github.com/EsotericSoftware/spine-runtimes) sob a [Spine Runtimes License](http://esotericsoftware.com/spine-runtimes-license).

## Licença

[MIT](LICENSE): fique à vontade para fazer fork, modificar e distribuir.

---

<div align="center">

**Se o Omnio for útil para você, uma ⭐ no repositório ajuda outras pessoas a encontrá-lo.**

</div>

- Bugs / pedidos de recursos → [issues](https://github.com/TonyMontania/Omnio/issues)
- Quer contribuir? → [CONTRIBUTING.md](CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Segurança → [SECURITY.md](SECURITY.md)
- Referência completa campo por campo → [`docs/FIELDS.md`](docs/FIELDS.md)
- Histórico de mudanças → [CHANGELOG.md](CHANGELOG.md) · [página de versões](https://github.com/TonyMontania/Omnio/releases)
