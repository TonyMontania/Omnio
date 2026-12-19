# Histórico de mudanças

Versão em português das notas de cada versão, a que o Omnio mostra quando a interface está em português. A referência é o [CHANGELOG.md](CHANGELOG.md), que também é o texto de cada [versão no GitHub](https://github.com/TonyMontania/Omnio/releases).

## v0.6.2 — 2026-12-18

Buscar metadados reúne num só lugar todas as fontes de cada biblioteca, com o VGMdb e os créditos de cada faixa para a música. Os personagens do Gacha e suas fichas agora ficam como em cada jogo, com os materiais para evoluir cada personagem, e as conquistas ficam como na plataforma de onde vêm.

### Adicionado

#### Buscar metadados

- **Todas as fontes num só painel.** O SteamGridDB e o PCGamingWiki agora ficam ao lado do IGDB em Buscar metadados para jogos, e cada um abre uma janela para preencher a sua parte: capas, banners e logos do SteamGridDB, e as pastas de saves e de configurações do PCGamingWiki. Eles continuam nas abas Imagens e Jogo e conquistas.
- **Steam, conquistas e speedrun.com para jogos.** A janela da Steam traz as avaliações do Steam Deck e do ProtonDB e lista suas capturas novas da Steam para importar. A janela de conquistas importa ou sincroniza da Steam, do Xbox, do PlayStation ou do RetroAchievements. A janela do speedrun.com adiciona seus recordes pessoais e marca os que você já tem.
- **VGMdb para música.** O VGMdb abre numa janela própria, já buscando o álbum. Abra o álbum e clique em Usar este álbum no Omnio: chegam o título, o título em japonês, os compositores, a data de lançamento, a gravadora, os discos, a lista de faixas em inglês e a capa em tamanho real. Os créditos que o VGMdb mostra por faixa (compositor, arranjador, letra, vocais, instrumentos) aparecem embaixo de cada música, e quem canta ou compõe vira o artista daquela música.
- **Mais fontes para mangá e música.** Editoras em inglês e em espanhol (MangaUpdates e Wikipédia) para mangá, letras de cada faixa (LRCLIB) e busca de capas na Apple Music, no Deezer, no Bandcamp e em mais lojas (Music Hoarders) para música.
- **Resultados numa grade de capas, o mais parecido primeiro.** As fontes que trazem imagens mostram os resultados numa grade, ordenados por quanto combinam com o que você digitou, com um selo de correspondência exata. Cada fonte agora traz até 40 resultados, e colocar o ano entre parênteses, como em "Berserk (2016)", escolhe o certo.
- **Logos em cada fonte,** para percorrer rápido uma lista longa de fontes.
- **Erros que se explicam.** Quando uma fonte falha, o Omnio diz o que aconteceu, por quê e o que fazer, no seu idioma: sem conexão, a fonte demorou demais, uma chave recusada ou faltando, pedidos demais, a fonte com problemas, e mais. A mensagem original fica em Detalhes.

#### Gacha

- **Cartões como no jogo.** Cada cartão de personagem segue o seu jogo: o Arknights mostra a classe, a raridade, a fase de elite, o potencial e o anel de nível; o Endfield a classe, o potencial, o elemento e o nível; Genshin Impact, Honkai: Star Rail, Wuthering Waves e Zenless Zone Zero o elemento (com o caminho ou a especialidade), a constelação, eidolon, sequência ou mindscape e a faixa de nível de cada jogo. Nomes longos ocupam duas linhas, e os botões do cartão aparecem ao passar o mouse.
- **Fichas de personagem no estilo do jogo.** O topo da ficha mostra a arte oficial, a raridade, os ícones de classe e de elemento, e o nível, a fase de elite ou de ascensão e as duplicatas, que você pode mudar ali mesmo.
- **Troque a imagem do cartão.** Escolha qualquer traje oficial de um operador do Arknights, ou qualquer imagem da galeria com Usar como imagem, e volte à original quando quiser. Uma imagem sua pode ser arrastada para o lugar e ampliada em Imagem da carta, e o cartão e a página mantêm esse enquadramento.
- **Materiais para tudo.** A aba Materiais soma o que um personagem precisa, separado em ascensão, subir de nível e habilidades: talentos no Genshin Impact, traços no Honkai: Star Rail, habilidades e forte no Wuthering Waves, promoção, habilidades e habilidade central no Zenless Zone Zero, promoções de elite, níveis de habilidade e maestrias no Arknights, e habilidades, talentos e habilidades de base no Endfield. Os personagens que você já carregou são atualizados uma vez para incluir isso. Cada lista começa pela moeda, segue a ordem do inventário do jogo e emoldura cada item com a cor da sua raridade.
- **Uma barra superior como nas outras bibliotecas.** Busca (Ctrl+F), Filtros (os que você tem ou não tem, raridade, elemento e classe), uma engrenagem com a ordenação e o que cada cartão e o cabeçalho do jogo mostram, e um menu com as ações do jogo.
- **Mais campos para cada jogo.** Escolha o que o cartão do jogo e o cabeçalho mostram: tiragens, nível do jogador, moeda, tickets, tiragens disponíveis, tiragens top, pity médio, histórico do 50/50, número de personagens, contas e a última tiragem. As mesmas opções estão em Configurações, Campos da biblioteca.
- **Tickets especiais no planejador.** Dá para contar os tickets extras de cada jogo (Destinos Conhecidos, Passes do Star Rail, Boopons, Marés Brilhantes, as permissões de dez tiragens e Kernel do Arknights, e mais) e adicionar os seus, como tickets de evento, com quantas tiragens cada um vale.

#### Conquistas

- **As conquistas ficam como na plataforma delas.** Os troféus do PlayStation vêm em bronze, prata, ouro e platina, com a quantidade de cada um e o progresso de troféus do jogo; o Xbox mostra o gamerscore com o seu G; a Steam mostra as obtidas sobre o total, com uma barra de raridade por conquista e um brilho nas raras; o RetroAchievements mostra os pontos, os RetroPoints e o tipo de conquista.

#### Biblioteca e ficha

- **Excluir pela ficha.** O menu Mais ações da ficha de todas as bibliotecas agora tem Excluir, com a confirmação de sempre.
- **As web novels têm o seu lugar.** Configurações, Bibliotecas e a biblioteca Light novels vazia avisam que as web novels também vão ali, e o editor explica a opção de Formato.
- **Artistas do álbum como chips.** O campo Artista de um álbum leva um artista por chip. Álbuns com muitos artistas mostram os dois primeiros e quantos faltam nos cartões e no cabeçalho da ficha ("Keiichi Okabe, Keigo Hoashi +5"), com todos ao passar o mouse e como chips na Visão geral.

### Corrigido

- **As trilhas sonoras mantêm a lista de faixas.** Álbuns do tipo OST escondiam a lista de faixas e a gravadora no editor e perdiam as faixas, a gravadora e os gêneros ao salvar.
- **Os álbuns mantêm o número de discos.** Ele só era salvo com o formato Físico ou Ambos, então a lista de faixas de um álbum digital com vários discos ficava num bloco só. O número de discos do MusicBrainz ou do VGMdb agora também vem.
- **A lista de faixas mantém os títulos numa janela estreita.** A coluna do título podia encolher até sumir; agora a tabela rola para os lados.
- **Os downloads de capas seguem a configuração de proxy,** como qualquer outro pedido.
- **Os operadores do Arknights têm a raridade certa,** como Pramanix the Prerita com 6 estrelas, e os dados certos quando dois operadores têm parte do nome em comum.
- **As imagens do Gacha sempre carregam.** Agora aparecem os ícones de habilidades, talentos e materiais do Endfield que faltavam, e a tabela de banners não corta mais as colunas de raridade top e spark. As roupas do Arknights que faltam na fonte habitual de imagens carregam de uma segunda, e os cartões do Endfield usam a arte de meio corpo do próprio jogo em vez de um rosto ampliado.

### Ajuda e sugestões

- **Encontrou um bug ou tem uma ideia?** Relate os bugs com um [relatório de bug](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) e envie suas sugestões com uma [solicitação de recurso](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), as duas no GitHub.

## v0.6.1 — 2026-12-13

Uma versão pequena com duas correções.

### Corrigido

- **As bibliotecas novas aparecem para todos.** Se você já tinha ativado ou desativado uma biblioteca nas Configurações, ou escolhido suas bibliotecas na tela de boas-vindas, Light novels, Jogos de tabuleiro, Figuras e Cartas colecionáveis ficavam ocultas, tanto na barra lateral quanto em Mover para a biblioteca. Agora elas são ativadas uma vez ao atualizar; se você desativar alguma que não quer, ela continua desativada. Também já dá para desativar Donghua com Anime ativado.
- **Editar um texto no mapa de uma franquia mantém o resto do mapa.** Renomear uma seta podia apagar os cartões do mapa, e editar uma etiqueta de texto podia apagar as setas. Dar um clique duplo no mapa também não aproxima mais a visão.

### Ajuda e sugestões

- **Encontrou um bug ou tem uma ideia?** Relate os bugs com um [relatório de bug](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) e envie suas sugestões com uma [solicitação de recurso](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), as duas no GitHub.
- **Desculpe pela atualização repentina.** A 0.6.0 saiu há poucas horas, mas esses dois bugs podiam ocultar suas bibliotecas novas ou apagar parte do mapa de uma franquia, então não podiam esperar.

## v0.6.0 — 2026-12-13

O Omnio 0.6.0 é a maior versão até agora. Traz quatro bibliotecas, uma seção Gacha completa, português e francês, conquistas de quatro plataformas, mais de vinte importadores novos e um editor e Configurações mais claros. Primeiro vem o mais importante; depois, cada novidade, mudança e correção, agrupadas por área.

### Destaques

- **Quatro bibliotecas novas.** Light novels (também para web novels, que você pode marcar como tal), Jogos de tabuleiro, Figuras e Cartas colecionáveis entram na barra lateral. Os jogos de tabuleiro guardam cada partida com seus jogadores e vencedor e se preenchem pelo BoardGameGeek. As figuras registram fabricante, linha, escala, escultor e pré-vendas. As cartas são buscadas por impressão em Magic, Pokémon e Yu-Gi-Oh! e somam quanto vale a sua coleção.
- **Gacha.** Pity por banner, seu elenco, páginas de personagens e armas com habilidades, materiais, histórias e modelos animados, um planejador de tiragens, um calendário de banners e eventos, estatísticas de sorte e seu histórico de tiragens importado do jogo, para Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Arknights, Arknights: Endfield, NIKKE e Make Drama: MAD.
- **Conquistas da Steam, RetroAchievements, PlayStation e Xbox,** com a data de cada desbloqueio, separadas entre o jogo base e cada DLC. Vincule um jogo ao seu executável e o Omnio também conta o seu tempo de jogo.
- **Português e francês.** Toda a interface está disponível em português do Brasil e em francês, além de inglês e espanhol.
- **Um editor e Configurações mais claros.** Cada seção do editor é um card com título e uma breve explicação, as etiquetas têm cantos retos, as escolhas Sim / Não são um só controle, e você escolhe quais campos cada biblioteca mostra. Cada página de Configurações é agrupada por tema, com uma opção por linha ao lado do seu controle.
- **Arcade, refeito.** Tabelas como as que os jogadores compartilham, quadros de Touhou prontos para adicionar, partidas preenchidas a partir dos replays de Touhou, recordes mundiais ao lado do seu melhor e um vídeo para cada partida.
- **Traga sua biblioteca de onde estiver.** Importadores novos para Kitsu, Shikimori, Playnite, GOG Galaxy, Plex, Jellyfin e Kodi, Calibre, Kobo e KOReader, Hardcover, Apple Music, Komga e Kavita, Mihon e Tachiyomi, BoardGameGeek, BG Stats, Yamtrack, Tonkatsu Box, Goodreads, Obsidian e Notion, e listas por nome de usuário do MyAnimeList, AniList e VNDB.
- **Muito mais rápido com bibliotecas grandes.** Os cards são desenhados uma página por vez e as imagens carregam como cópias pequenas, então uma biblioteca de 1.500 jogos abre cerca de dez vezes mais rápido.

### Adicionado

#### Bibliotecas novas e colecionismo

- **Biblioteca Jogos de tabuleiro.** Jogadores, duração, peso, designers e mecânicas, um registro de cada partida com jogadores e vencedor, quanto você pagou, detalhes do BoardGameGeek com o seu próprio token, e importação da sua coleção do BoardGameGeek ou de uma exportação do BG Stats.
- **Biblioteca Figuras.** Personagem, obra de origem, fabricante, linha, escala, altura, escultor e código de barras, se ainda está na caixa, pré-vendas com data de lançamento, e quanto você pagou e gastou no total.
- **Biblioteca Cartas colecionáveis.** Busque em Magic (Scryfall), Pokémon TCG e Yu-Gi-Oh! (YGOPRODeck) por impressão para preencher coleção, número, raridade, tipo, ilustrador, texto, imagem e preço de mercado. Registre cópias, foil, estado e idioma, atualize o preço de uma carta pela página dela e veja quanto vale a sua coleção.
- **Configurações para as bibliotecas de coleção.** Jogos de tabuleiro, Figuras e Cartas colecionáveis têm seus próprios campos de card em Configurações (título, status, detalhes, nota, etiquetas), ordenam por status e por valor (preço pago, ou valor de mercado para cartas), e Aleatório pode escolher um jogo de tabuleiro que você tem mas ainda não jogou. O importador de Excel / CSV lê status, preço pago, loja, cópias, coleção e fabricante.
- **Biblioteca Light novels.** Para light novels e web novels, acompanhadas como mangá: volumes, capítulos, autores, status de publicação e releituras. AniList (buscando só novels) e Kitsu as preenchem, o preenchimento automático do AniList e a verificação de capítulos novos do MangaUpdates também funcionam para elas, e importar do MyAnimeList ou do AniList traz as suas light novels para cá em vez de deixá-las de fora. Ao exportar para o MyAnimeList, vão para a lista de mangá.
- **Light novel ou web novel.** Cada entrada em Light novels pode ser marcada como uma ou outra; as web novels indicam isso no card.
- **Coleção física de jogos.** Os jogos têm uma lista de Cópias físicas (Detalhes, Posse): uma linha por cópia em caixa, com console, região (NTSC-U, PAL, NTSC-J…), formato, o que inclui (lacrado, completo na caixa, só o disco…) e o estado da caixa. Coleção física, no menu da biblioteca Jogos, mostra cada cópia prateleira por prateleira, um grupo por console. O campo pode ser desativado em Campos da biblioteca.
- **Volumes físicos de mangá, manhwa, manhua, quadrinhos e light novels.** Toque nos volumes da sua estante ou digite intervalos, adicione a editora e o preço da edição e veja o que falta. A vista Volumes físicos lista cada série com suas lacunas, como uma lista de compras.
- **Valor dos discos.** Veja quanto valem os seus discos no Discogs. Os álbuns são vinculados à sua coleção do Discogs e cotados pela cópia mais barata à venda, com o total e a estimativa do Discogs para toda a sua coleção.
- **Catálogo em PDF.** Configurações, Dados pode salvar a sua coleção como PDF: tudo, o que você tem ou só as cópias físicas, de uma biblioteca ou lista. O layout de inventário lista capa, formato, estado, data de compra e preço de cada cópia com os totais no fim (útil para o seguro); o layout de galeria mostra as capas. Escolha "Salvar como PDF" na janela de impressão.

#### Jogos

- **Conquistas da Steam e do RetroAchievements.** Importe a lista completa de conquistas de um jogo da Steam, com nomes no seu idioma, ícones e o quão rara é cada uma. Com sua conta da Steam ou do RetroAchievements vinculada em Configurações, Integrações, os desbloqueios chegam com data e hora exatas. As conquistas se dividem entre o jogo base e cada DLC, e a página do jogo as mostra como lista, grade de ícones ou linhas compactas. As conquistas ocultas ficam cobertas até você desbloqueá-las ou tocar nelas.
- **Troféus de PlayStation e conquistas de Xbox.** A lista de um jogo também pode vir da sua conta de PlayStation ou Xbox, com a data de cada desbloqueio: escolha o jogo da sua conta em Jogo e conquistas, Lista de conquistas. Os troféus mostram o grau (platina, ouro, prata, bronze) e a raridade, e a lista se atualiza ao abrir o jogo. O PlayStation usa o token NPSSO da sua sessão em playstation.com (a Sony não tem API pública, então isto é não oficial e pode parar de funcionar); o Xbox, uma chave gratuita do OpenXBL.
- **Tempo de jogo pelo executável.** Vincule um jogo ao seu .exe e o Omnio conta o tempo enquanto ele está aberto. O Omnio nunca abre o jogo.
- **Edições de jogos e capas extras.** Um jogo pode ter várias edições, cada uma com sua capa, guardar capas extras além da principal, e seus DLC e expansões aparecem com capas em grade ou lista.
- **Preços da lista de desejos.** Marque um jogo como Na minha lista de desejos e, uma vez por dia enquanto o Omnio estiver aberto, ele busca o melhor preço atual, o menor preço histórico e um link para a oferta; você recebe uma notificação na área de trabalho quando o preço cai. Os preços vêm do CheapShark em dólares, ou do IsThereAnyDeal na moeda do seu país com a chave gratuita dele. O widget "Promoções de jogos" do Início mostra primeiro a sua lista de desejos, e a notificação pode ser desativada em Configurações, Comportamento.
- **Recordes pessoais de speedrun.** Adicione seu nome de usuário do speedrun.com em Configurações, Integrações, e a aba Jogo e conquistas de um jogo pode importar seus recordes pessoais dele: categoria, tempo, posição no ranking e data, cada um com link para a run. Atualizar do speedrun.com troca pelos tempos mais novos. Só o nome de usuário é enviado.
- **Steam Deck e ProtonDB, preenchidos para você.** Um jogo com link da loja Steam ganha um botão Consultar na Steam e no ProtonDB ao lado dos campos de compatibilidade: define de uma vez a categoria Deck Verified da Valve e o nível da comunidade do ProtonDB. Só o id do app na Steam é enviado.
- **Capturas da Steam na galeria do jogo.** Um jogo com link da loja Steam ganha um botão Trazer da Steam na galeria de capturas, que copia as capturas que a Steam tirou dele (F12) e que ainda não estão lá. Também pode acontecer sozinho ao abrir um jogo (Configurações, Integrações). Só no app para computador.
- **Importar do Playnite.** Exporte sua biblioteca do Playnite com o complemento Library Exporter Advanced e escolha o CSV: tempo de jogo, status de conclusão, sua nota, fontes, plataformas, gêneros, etiquetas e favoritos vêm junto. Os jogos que já estão na sua biblioteca começam desmarcados.
- **Importar do GOG Galaxy.** Lê a biblioteca que o GOG Galaxy 2 guarda no seu computador, com todas as lojas que você conectou a ele. Um jogo comprado em várias lojas entra uma vez só, com o tempo de jogo somado, suas etiquetas e nota, e um link da loja Steam quando houver. Só no app para computador; nada é enviado para lugar nenhum.

#### Filmes e séries

- **Onde assistir.** Com uma chave do TMDb, as páginas de filmes e séries mostram onde cada título está em streaming, grátis, para alugar ou comprar, com um seletor de país que é lembrado. Dados do TMDb e do JustWatch.
- **Trailers.** As páginas de filmes e séries têm um botão Trailer que abre o trailer no YouTube: o oficial no seu idioma com uma chave do TMDb, ou uma busca por ele sem ela.
- **Notas do IMDb, Rotten Tomatoes e Metacritic.** Com uma chave gratuita do OMDb em Integrações, filmes e séries mostram as notas da crítica na vista de detalhe, atualizadas uma vez por mês.
- **Filmografias.** A aba Relacionados de um filme tem uma seção Filmografia para o diretor e o elenco principal: escolha uma pessoa para ver quantos filmes dela você já assistiu ("4 de 13 filmes dirigidos por Stanley Kubrick assistidos"), com os outros a um clique de serem adicionados. Precisa de uma chave do TMDb; sem ela, mostra os outros filmes da sua biblioteca que creditam essa pessoa.
- **Coleções inteiras do TMDb.** A aba Relacionados de um filme mostra todos os filmes da sua coleção no TMDb, quantos você tem, e adiciona os que faltam com um clique.
- **Gráfico de notas de temporadas e episódios.** A aba Temporadas de uma série mostra uma barra por temporada e uma grade com as notas dos seus episódios. Uma temporada sem nota própria usa a média dos episódios avaliados. Anime e donghua ganham a grade de episódios na aba Episódios. Ambos podem ser ocultados em Campos da biblioteca.
- **Datas de exibição de séries sem chave do TMDb.** As séries que você está assistindo pegam o próximo episódio do TVmaze quando não há chave do TMDb, então a contagem regressiva, a agenda semanal e as notificações de episódio novo funcionam desde o início.
- **Ingressos de cinema no registro de sessões.** Uma sessão de filme marcada como Cinema também guarda a sala (IMAX, 3D, Dolby Cinema, 4DX…), sua poltrona e o preço do ingresso. O registro aparece na página do filme, em uma aba Histórico ao lado das revisões.
- **Sincronizar com Plex, Jellyfin ou Kodi.** Lê quais filmes e séries você assistiu no seu próprio servidor de mídia: os filmes são marcados como assistidos com data e nota, as séries recebem os episódios que você viu, e os títulos que você ainda não tem podem ser adicionados. Nada muda no servidor, e você escolhe o que aplicar.

#### Anime, mangá e quadrinhos

- **Aberturas e encerramentos.** As páginas de anime e donghua têm uma aba Aberturas e encerramentos que lista cada tema com sua música, artistas e episódios, do AnimeThemes. Qualquer um pode ser assistido ali mesmo; os vídeos vêm do site deles e nada é salvo.
- **Ordem da franquia para anime e donghua.** A aba Relacionados lista cada temporada, filme, OVA e especial da franquia em ordem de lançamento, montada a partir do AniList. As entradas que você tem abrem a página delas ou aparecem como assistidas, as outras podem ser adicionadas com um clique, e OVAs e especiais podem ser ocultados.
- **Obras do mesmo estúdio e médias por estúdio.** A aba Relacionados de anime e donghua mostra as outras entradas da sua biblioteca do mesmo estúdio, com a nota média do estúdio. Em Estatísticas, Principais estúdios mostra a média de cada estúdio, e uma lista de estúdios mais bem avaliados ordena os que têm pelo menos duas entradas avaliadas.
- **Bangumi como fonte de metadados.** Anime, donghua, mangá, manhwa, manhua e light novels podem buscar seus detalhes no Bangumi (bgm.tv), o catálogo mais completo para donghua, manhua e romances chineses. Não precisa de chave; busque pelo nome em chinês ou japonês.
- **Shikimori como fonte de metadados e importação de listas.** As mesmas bibliotecas podem se preencher pelo Shikimori, grátis e sem chave, com nomes em russo ao lado do romaji e do inglês. Sua lista pública do Shikimori pode ser importada pelo nome de usuário, com status, notas, progresso, revisões e anotações.
- **Capítulos novos pelo MangaUpdates.** Mangá, manhwa e manhua que você está lendo mostram quantos capítulos saíram depois do que você está, a vista de detalhe mostra o último capítulo com um link para os lançamentos, e a configuração de notificação de episódio novo também cobre capítulos novos.
- **Quem publica uma série em inglês e em espanhol.** Buscar preenche as editoras em inglês pelo MangaUpdates e a edição de cada país de língua espanhola pela Wikipédia em espanhol, e você pode adicioná-las ou corrigi-las à mão. Elas aparecem na página da série.
- **Metron para Quadrinhos ocidentais.** Com uma conta gratuita do Metron: título, descrição, capa, edições, status, gêneros, roteiristas, artistas e editora. A série fica vinculada pelo seu ID do Metron.
- **Lista semanal de lançamentos para Quadrinhos ocidentais.** As edições novas que saem a cada quarta-feira das séries que você segue pelo Metron, semana a semana, com capas. Copie como lista de compras.
- **Ordens de leitura para eventos e arcos de quadrinhos.** Traga as edições de um arco em ordem pelo Metron ou cole sua própria lista, marque cada edição ao ler e veja a próxima.
- **Séries em exibição mantêm os totais em dia.** A verificação periódica dos anime, donghua e séries que você segue também aumenta o total de episódios quando uma temporada cresce, e preenche a data de término quando um anime acaba.
- **Importar do Kitsu.** Sua biblioteca pública do Kitsu chega pelo nome de usuário, anime e mangá, com capas, status, notas, progresso, datas, revisões e anotações. Manhwa, manhua e novels vão para as bibliotecas delas.
- **Importar uma lista do MyAnimeList ou do AniList pelo nome de usuário.** As listas de anime e de mangá chegam com status, nota, progresso, anotações e capas (e datas, do AniList). Mangás da Coreia e da China vão para Manhwa e Manhua.
- **Importar do Komga ou do Kavita** com o endereço do servidor e uma chave de API: cada série vai para Mangá, Manhwa, Manhua ou Quadrinhos ocidentais conforme a biblioteca do servidor, com autores, gêneros, editora, status e os livros que você leu.
- **Importar um backup do Mihon ou do Tachiyomi (.tachibk).** Sua biblioteca chega com as categorias como etiquetas, autores, gêneros, capas, até onde você leu, e a nota e as datas de um rastreador vinculado.

#### Livros

- **Aba Série.** Os livros de uma série listam a saga inteira em ordem de volume, com o status de cada livro e os números de volume que não estão na sua biblioteca. Os livros também podem ser ordenados por série.
- **Sessões de leitura.** Registre o dia, os minutos e, se quiser, as páginas. Os livros mostram seu tempo total e as páginas por hora, e um Registro de leitura em Livros reúne os últimos 30 dias, cada mês e cada livro.
- **Sincronizar com um Kobo ou KOReader.** Status e progresso de leitura, tempo lendo e destaques, sem mudar nada no aparelho. Os livros que já estão na sua biblioteca avançam e os outros podem ser adicionados.
- **Importar sua biblioteca do Calibre.** Autores, série e número, etiquetas, nota, descrição, ISBN, formatos e capas, copiados para o Omnio para que a biblioteca continue portátil. A biblioteca do Calibre só é lida, nunca alterada.
- **Google Books como fonte,** com mais edições em espanhol e em outros idiomas: título, autores, editora, descrição, ano, páginas, ISBN, gêneros e a maior capa disponível. Uma chave gratuita é opcional.
- **Hardcover como fonte e importador.** Série, tradutor, gêneros e capa, e sua biblioteca do Hardcover com status, nota, datas, resenha e notas privadas. Usa um token pessoal só de leitura.
- **Importação própria do Goodreads.** Cada livro chega com status, nota, datas, resenha, notas privadas, editora, formato, páginas e ano; suas estantes viram etiquetas e a série no título vira a saga e o número do livro.

#### Música

- **Importar sua biblioteca do Apple Music,** a partir do Library.xml que o app Música ou o iTunes exporta, ou do pedido de dados da Apple. As músicas são agrupadas em álbuns com a lista de faixas, ano, gêneros e nota do álbum.
- **Reconhecer pelo som na varredura da pasta de música.** Álbuns em pastas com nomes pouco claros são identificados pelo som das músicas (AcoustID), corrigindo artista, título e ano antes de importar. Usa uma chave gratuita do AcoustID.
- **iTunes como fonte.** Capas de álbum de até 3000 px, sem chave, preenchendo também título, artista, ano, gravadora e gênero.
- **Sincronizar reproduções do ListenBrainz** só com o seu nome de usuário: os álbuns que você mais ouviu em um período são associados à sua biblioteca de Música, marcados como ouvidos e anotados com o número de reproduções.
- **Próximos shows** dos artistas da sua biblioteca de Música, mês a mês, no seu país ou em qualquer lugar, com link para os ingressos. Usa uma chave gratuita do Ticketmaster.
- **Shows com o setlist real.** Com uma chave gratuita do setlist.fm, o registro de shows de um artista encontra o show pela data e preenche o local, a cidade e as músicas tocadas, bis incluído.
- **Perfis de artistas do MusicBrainz, Wikidata e Wikipédia,** preenchidos com um clique.
- **EPs na linha do tempo de uma banda,** e **discos de música:** o número de discos fica junto da lista de faixas e divide as músicas por disco, lançamentos digitais incluídos.

#### Visual novels

- **Aba Rotas.** Desenha as rotas e os finais que você acompanha: a rota comum, cada rota e seus finais, com os que você já viu preenchidos. Clique em um final ali para marcá-lo como visto.
- **Traduções por idioma.** Lançamento oficial, tradução de fãs ou tradução automática, completa ou parcial, lançada ou anunciada. Verifique no VNDB pela página da visual novel, e verifique de novo quando quiser.

#### Arcade

- **A grade de 1cc parece as tabelas que os jogadores compartilham,** com legenda, chaves para no-bomb, no-miss e outras condições, uma ordem à escolha, células que um jogo não tem, cores para as células, e a tabela salva como imagem. Os quadros de Touhou estão prontos para adicionar.
- **Capas, banners e vista em cards.** Os jogos de Arcade ganham capa, banner e uma vista em cards como em Jogos, são agrupados por franquia e abrem uma janela de detalhes. A barra lateral conta os jogos de Arcade.
- **Partidas a partir dos replays de Touhou.** Escolha o arquivo .rpy e a pontuação, personagem, dificuldade, data e clear se preenchem sozinhos. Funciona com Embodiment of Scarlet Devil, Imperishable Night, Phantasmagoria of Flower View e todos os jogos principais a partir de Mountain of Faith.
- **Recordes mundiais de Touhou.** Uma aba Recordes mundiais mostra o recorde de pontuação verificado de cada personagem e dificuldade, com o jogador, a data e um link para o vídeo, ao lado do seu melhor. Os recordes vêm do maribelhearn.com.
- **Um vídeo para cada partida.** Cole um link do YouTube ou de qualquer outro site ao registrar uma partida, ou adicione depois pela tabela de partidas ou pela célula da grade.

#### Gacha

- **Jogos e contas.** Cada jogo abre com um cabeçalho na sua própria cor e arte, seu total de tiragens, tiragens máximas, pity médio e histórico de 50/50, e abas de Banners, Elenco, Planejador, Calendário e Estatísticas. Gacha abre nos seus jogos como uma grade de capas. Se você joga em mais de um servidor, adicione uma conta para cada, com o id e o código de amigo; cada conta guarda suas próprias tiragens, elenco e plano.
- **Os banners e as regras de cada jogo como o jogo os tem,** do recrutamento Kernel e limitado de Arknights às emissões do Arsenal de Endfield, os limit breaks e Cores de NIKKE e os ranks de Zenless Zone Zero. Banners sem pity contam a milhagem até o personagem em destaque. Jogos sem armas não mostram armas em lugar nenhum.
- **Contadores de pity** desenhados como um anel com a marca do soft pity, com a garantia do 50/50, o spark e banners cujo pity reinicia a cada rodada, além de um registro das suas tiragens máximas.
- **Estrelas com fragmentos, níveis de habilidade e nível do jogador.** Os parceiros de Make Drama sobem da sua raridade até 5★ com suas próprias Memórias, mostrando o que falta para a próxima estrela e para o máximo, e qualquer jogo pode evoluir seus personagens assim (como em Blue Archive). As habilidades têm um nível dentro da faixa de cada jogo, editável por jogo, com as passivas de fora e máximos menores onde o jogo os tem (o Burst de Make Drama para no 5). Cada conta guarda seu nível de jogador (Adventure Rank, Trailblaze Level…), até o limite do jogo ou sem limite onde o jogo não tem.
- **Estatísticas.** Total de tiragens e quanto isso dá na moeda do jogo, onde suas tiragens máximas caíram na escala de pity e tiragens por mês, com uma linha do tempo de cada tiragem máxima, em que cada uma pode guardar uma anotação e uma captura. Salve o resumo como imagem ou copie-o.
- **Elenco.** Cada personagem e arma com sua arte, cópias e nível de duplicata, preenchido a partir das suas tiragens, com retratos da wiki de cada jogo. Genshin Impact, Honkai: Star Rail e Zenless Zone Zero carregam os personagens da sua vitrine no jogo pelo seu UID. Os nomes vêm da lista do próprio jogo, e personagens com mais de uma versão deixam você escolher qual.
- **Páginas de personagens e armas** com abas de resumo, habilidades, talentos, duplicatas, materiais e história, os banners em que apareceram e o aniversário. As páginas de Arknights mostram módulos e potenciais. As páginas de armas mostram a passiva, os refinamentos e a história.
- **Galeria e modelos animados.** Splash arts, roupas e skins, artes de promoção, fichas de personagem e animações da wiki do jogo. Os personagens de Make Drama, NIKKE e Arknights exibem seus modelos animados, que dão zoom e podem ser arrastados. Tudo é salvo no seu computador conforme carrega, então as páginas funcionam offline.
- **Lista de desejos, planejador de tiragens e calendário.** Marque os personagens que você quer; informe sua moeda e seus tickets para ver quantas tiragens você tem para cada banner; acompanhe banners, eventos e desafios com sua arte e o tempo restante, preenchidos sozinhos na maioria dos jogos e à mão em qualquer um. Os aniversários aparecem no calendário e no Início.
- **Importar seu histórico de tiragens** de Genshin Impact, Honkai: Star Rail, Zenless Zone Zero e Wuthering Waves usando o link que o jogo abre, que o Omnio encontra sozinho no seu PC, ou de um arquivo UIGF ou SRGF. As importações seguintes só adicionam as tiragens novas.
- **Várias wikis por jogo.** Os retratos são procurados em cada uma, em ordem; o campo da wiki aceita o endereço de qualquer página dela e funciona com wikis fora do Fandom e do wiki.gg.

#### Início, busca e vistas

- **Tier lists.** Classifique os títulos de uma biblioteca (ou de todas) em fileiras, de S a D por padrão, com nomes e cores que você pode mudar. Arraste os títulos para o lugar, ou deixe "Preencher pelas notas" posicionar os avaliados. Salve o resultado como PNG ou copie-o.
- **Comparar dois títulos.** Selecione dois títulos e clique em Comparar para vê-los lado a lado, com os gêneros e etiquetas em comum destacados.
- **Vista dividida.** Um título pode abrir em um painel à direita enquanto a biblioteca fica à esquerda (Configurações, Aparência).
- **O próximo, a um clique.** Cada card de Continue de onde parou tem um botão de check que marca o próximo episódio, capítulo ou página como feito sem abrir o título.
- **Widgets novos no Início.** Aguardando lançamento, Promoções de jogos, Aniversários de personagens (agora com personagens de visual novels), Adicionados recentemente e mais.
- **Guia de primeiros passos.** As bibliotecas novas ganham uma lista curta de primeiros passos no topo do Início, que se marcam sozinhos conforme você os faz.
- **Comandos no Ctrl+K.** A paleta de busca também executa comandos pelo nome: qualquer importador, as ferramentas de manutenção, cada vista e biblioteca, adicionar um item e ajustes rápidos. Digite `>` para listar todos.
- **Bibliotecas vazias mostram o caminho,** com os importadores que servem para cada uma.
- **Navegue por uma biblioteca com o teclado.** As setas movem entre títulos, Enter abre um, Espaço o seleciona e a tecla Menu abre o menu dele.
- **Arraste para reordenar** playlists, seus próprios status e campos personalizados.
- **Capas de uma página da web.** Copie uma imagem ou o endereço dela no navegador e cole com Ctrl+V em um espaço de capa ou banner no editor.
- **Escolha o que manter quando os metadados buscados diferem.** As fontes de metadados mostram cada campo que trazem, e você escolhe campo por campo antes que algo mude.

#### Importação, exportação e backups

- **Importar do Yamtrack e do Tonkatsu Box,** com status, nota, anotações, datas, progresso e capa de cada título.
- **Importar páginas do Obsidian e do Notion.** O importador de Excel / CSV lê uma pasta de notas em Markdown; cada nota vira um título e suas propriedades viram colunas que você pode associar.
- **Backups criptografados.** Exporte seu backup protegido com senha (AES-256), seguro para guardar no Dropbox, Drive ou num pendrive.
- **Exportação para Markdown e Obsidian.** Uma nota por título, numa pasta por biblioteca, com propriedades, capa, resenha, anotações e links para os títulos relacionados.
- **Exportar para Letterboxd e Goodreads** nos CSVs de importação deles, com notas, datas, etiquetas e resenhas.
- **Feed RSS do que você termina,** salvo junto com a exportação do site em HTML.
- **Compartilhe uma imagem** de um único título, de um mês de títulos terminados ou do seu top 10 por biblioteca e ano, como PNG ou na área de transferência.

#### Configurações, aparência e acessibilidade

- **Escolha quais campos cada biblioteca mostra.** Os campos ocultos saem do editor e da página de detalhe, e as abas que ficam vazias desaparecem.
- **Seus próprios status por biblioteca,** como "Rejogando" ou "Esperando a continuação", que contam como um dos status da biblioteca para que as estatísticas, o Kanban e o progresso continuem funcionando.
- **Escala de notas por biblioteca:** 5 estrelas com meias, 5 estrelas inteiras, de 1 a 10 ou de 1 a 100. As notas são guardadas do mesmo jeito por baixo, então trocar não perde nada.
- **Ordem e vista por biblioteca,** e uma **página inicial à sua escolha,** incluindo uma biblioteca específica, Calendário, Estatísticas, Playlists, Arcade ou Gacha.
- **A Adição rápida preenche os detalhes** pelo AniList, Open Library, TMDb ou IGDB quando um resultado tem exatamente aquele título, sem substituir nada que você digitou.
- **Desfocar capas adultas** e **ocultar spoilers** de episódios e capítulos aos quais você ainda não chegou.
- **CSS personalizado, qualquer cor de destaque, tamanho do texto e da interface** de 90% a 140%, **primeiro dia da semana e formato de data.**
- **Controle deslizante de tamanho** para os cards da grade.
- **Acessibilidade.** Uma opção de Contraste maior, janelas anunciadas que mantêm o foco do teclado, campos e botões com rótulos, mensagens lidas em voz alta e um link Pular para o conteúdo.
- **Suporte a controle de videogame,** com o direcional ou o analógico para mover, A para selecionar e B para voltar.
- **Interface em português e francês,** completa.

#### Computador

- **Discord Rich Presence.** Seu perfil do Discord pode mostrar o jogo que você está jogando, ou também o título que está aberto. Títulos marcados como 18+ nunca são mostrados. Desativado por padrão.
- **Bloqueio por PIN** ao abrir o Omnio e depois de um tempo sem uso, com Ctrl+L para bloquear na hora.
- **Iniciar com o Windows,** em janela ou minimizado.
- **Bandeja do sistema e um atalho para a Adição rápida** que traz o Omnio de qualquer outro app.

### Alterado

- **O editor mostra cada seção como um card** com título e uma breve explicação, como as páginas de Configurações.
- **Etiquetas retas e Sim / Não segmentado nos editores.** As etiquetas têm cantos retos e a fonte normal, com um botão de remover que fica vermelho ao passar o mouse; as escolhas Sim / Não são um só controle segmentado, e as sugestões de plataforma têm borda tracejada.
- **Arcade e Gacha ficam junto das outras bibliotecas,** em ordem alfabética, na barra lateral e em Configurações, Bibliotecas.
- **Configurações mais claras.** Cada página é agrupada em cards por tema, com cada opção numa linha ao lado do seu controle. Cada serviço mostra se está pronto ou se ainda precisa de uma chave, as chaves ficam ocultas até você escolher mostrá-las, e os importadores são ordenados por biblioteca.
- **As grades carregam e rolam mais rápido com capas grandes.** Os cards, os widgets do Início e as listas mostram uma cópia pequena de cada imagem; a imagem completa continua abrindo no detalhe e no visualizador.
- **Bibliotecas grandes abrem muito mais rápido.** Os cards são desenhados uma página por vez conforme você rola.
- **Os downloads que o Omnio guarda para ganhar tempo** ficam numa pasta de cache própria, então restaurar um backup não os copia mais.
- **Uma pasta por item.** As capas, DLC, edições, jogos salvos e outros arquivos de cada item ficam juntos numa pasta com o nome dele, no idioma da interface.
- **As imagens dão zoom no visualizador em tamanho real** com a roda do mouse, um clique duplo ou os botões.
- **As abas do editor têm o nome do que contêm:** Músicas, Episódios, Capítulos, Jogo e conquistas e assim por diante.
- **Arrastar e soltar aceita qualquer arquivo no computador,** e os botões Adicionar de jogos salvos e capturas abrem o seletor de arquivos do sistema.
- **Caixas de seleção, interruptores e todos os botões seguem o tema do app,** e ícones de linha substituem os símbolos de texto que restavam.

### Corrigido

- **Nomes longos na linha do tempo de membros de um artista** não são mais cortados; a coluna de nomes se ajusta ao mais longo.
- **Importar um arquivo Excel / CSV em Visual novels** não deixa mais de fora a coluna de status.
- **"Salvar como modelo", "Desvincular" e "Limpar tudo"** usam o estilo de botão do app em vez do cinza do sistema.
- **As abas do editor sem campos para uma biblioteca** ficam ocultas.
- **Nomes longos de bibliotecas na barra lateral** ("Cartas Coleccionables", "Quadrinhos ocidentais", "Cartes à collectionner") não são mais cortados.
- **As abas de status que não cabem na barra superior** se desfazem na borda para que se note que há mais, rolam com a roda do mouse e ganham mais espaço em janelas estreitas.
- **As playlists e o calendário de lançamentos** mostram seus contadores no seu idioma, e o calendário vazio se explica com palavras simples em vez de nomes de campos.
- **O editor de Visual novels** chama o card de status de Status de jogo em vez de Status de leitura.
- **Os botões Editar e Pronto** em Arcade, Início, páginas de artistas e notas de franquias usam os mesmos ícones de linha que o resto do app.
- **A manutenção conhece as bibliotecas novas.** Auditar itens incompletos verifica as Visual novels e o status de jogos de tabuleiro, figuras e cartas colecionáveis; o guia de envio de imagens cobre Visual novels, Light novels, Jogos de tabuleiro, Figuras, Cartas colecionáveis, Arcade e Gacha; e Sobre e a tela de boas-vindas citam todas as bibliotecas.
- **Editar jogo não mostra mais duplicatas de armas** em jogos sem armas, como Arknights, NIKKE e Make Drama.
- **Os botões de importar e exportar em Configurações** não cortam mais nomes longos.
- **Capas e imagens** não quebram mais depois de trocar de idioma algumas vezes seguidas.
- **Arrastar no app para computador no Windows** funciona para reordenar cards, mover um card para outra biblioteca e organizar os widgets do Início.
- **Imagens do Gacha:** os ícones de habilidades, potenciais e materiais não aparecem mais quebrados, as imagens de Arknights vêm de uma fonte que acompanha os operadores novos, os retratos de Make Drama vêm da base de dados de fãs do jogo, os modelos animados voltam a funcionar com os fundos alinhados, os operadores recentes de Arknights mostram seus detalhes, e os controles de imagem não ficam mais embaixo dos botões da janela.
- **Correções menores:** os rótulos das caixas de seleção em Configurações aparecem como texto normal; a prévia do editor mostra o status certo para livros e visual novels; bibliotecas longas não param mais de carregar no meio; campos ocultos não contam mais como incompletos na verificação de campos faltantes; os logos de Arcade do SteamGridDB aparecem nas tabelas; os erros de metadados mostram a resposta exata do site; preencher uma lista de músicas com o artista principal mantém os artistas que já estavam; as capas de DLC mantêm o formato na grade.

### Ajuda e sugestões

- **O português e o francês são novos.** Se você notar um erro em alguma das duas traduções, qualquer ajuda para corrigi-lo é mais do que bem-vinda: abra uma [issue](https://github.com/TonyMontania/Omnio/issues) ou envie um pull request.
- **Encontrou um bug ou tem uma ideia?** Relate os bugs com um [relatório de bug](https://github.com/TonyMontania/Omnio/issues/new?template=bug_report.md) e envie suas sugestões com uma [solicitação de recurso](https://github.com/TonyMontania/Omnio/issues/new?template=feature_request.md), as duas no GitHub.
