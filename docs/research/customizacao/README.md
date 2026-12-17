# Pesquisa de customização — Onda 01

Resposta primeiro:

- A pesquisa cobre **17 jogos**, **40 categorias de peça** (257 variantes) e **13 propostas** com meta numérica por categoria. Das 257 variantes, 39 não têm dimensão (17 de "linha de base" e 22 de "lacuna" declarada) e 79 não têm fonte; todas essas estão marcadas como hipótese ou lacuna.
- O estúdio hoje oferece pouco: **10 rodas, 5 para-choques (dianteiro e traseiro juntos), 5 capôs, 6 aerofólios, 2 retrovisores, 3 bancos, nenhum volante, painel ou tipo de porta**. As metas estão em [propostas.md](propostas.md), seção 1.
- Meta de maior ganho: **vinil de 1 enum para 500 camadas por carro e 80 a 100 por zona**, e **rodas de 10 para 26**. O vinil usa uma só grandeza, o limite de camadas por carro: 12 jogos têm esse limite com fonte, e a mediana é 125 com todos, 250 sem os dois Wangan e 500 no corte alto ([matriz §4](matriz-jogos.md)). Vinil exige ADR, porque o modelo de parâmetros não tem valor em lista.
- A qualidade das fontes é **média a fraca**. Quase toda contagem de jogo vem de wiki de fã, loja ou imprensa. A exceção é a página oficial do GT7 [S25]. Trate os números como ordem de grandeza. Pelo menos 29 das 123 fontes foram lidas só por resumo de busca (seção 3, Método).
- **Padrões de interface** (câmera até a peça, antes/depois, aleatório por categoria, pré-visualização ao vivo) **não têm fonte em nenhum dos 17 jogos**. Ficam como hipótese de design (P13).
- O dossiê está reconciliado com `docs/research/customizacao-externa/`: acordos e divergências em [propostas.md](propostas.md), seção 5.
- Fora desta pasta mudaram só uma linha no índice de `docs/README.md` e o relatório da onda (`docs/gauntlet/ondas/01-pesquisa-customizacao/RELATORIO-2.md`). Nenhum código foi alterado. Não houve commit.


## Como ler

1. Comece por [propostas.md](propostas.md). Tem as metas, as 13 propostas, a ordem sugerida, os riscos e a reconciliação com `customizacao-externa/` (seção 5).
2. Para ver de onde veio cada número, leia [matriz-jogos.md](matriz-jogos.md) (jogos) e [mundo-real.md](mundo-real.md) (medidas reais).
3. Para implementar, use [catalogo.json](catalogo.json). Cada variante tem id genérico, anatomia, dimensões, eras, tipos de carroceria, se já existe hoje e fontes.
4. Para conferir uma fonte, procure o `[S#]` na seção 4 deste arquivo.

## Índice de arquivos

| Arquivo | O que tem |
| --- | --- |
| [README.md](README.md) | Este resumo, legenda, contagens, lacunas e fontes |
| [matriz-jogos.md](matriz-jogos.md) | 17 jogos × 13 categorias, discreto × contínuo × kit, padrões de interface, tabela de vinil com limite de camadas por carro |
| [mundo-real.md](mundo-real.md) | Anatomia e medidas: kit de carroceria, rodas, pneus, retrovisores, portas, interior, iluminação e acabamentos |
| [catalogo.json](catalogo.json) | 40 categorias e 257 variantes (39 sem dimensão: 17 de linha de base e 22 de lacuna declarada; 79 sem fonte, todas hipótese ou lacuna), com dimensões e fonte por dimensão |
| [propostas.md](propostas.md) | Metas numéricas, 13 propostas (P01 a P13) com camada dona e critério de aceite, e reconciliação com `customizacao-externa/` |

## 1. Legenda

Estado de um dado:

- `[S#]`: o dado tem fonte. O número é o da seção 4.
- `hipótese`: número sem fonte. É proposta de design ou estimativa. Não use como fato. No catálogo, a dimensão leva `"hypothesis": true` e, quando há uma referência que inspirou o número, `"basis"` com os `[S#]` dela.
- `[geral]`: afirmação qualitativa de conhecimento geral, sem número e sem fonte específica.
- `existsToday`: no catálogo, o parâmetro e o valor que já produzem a variante hoje. `null` quer dizer que não existe. É a única informação do catálogo que vem do código do estúdio; nenhuma dimensão tem o código como fonte.
- "página lida": abri a página e li o texto. É a evidência mais forte que este dossiê tem.
- `(busca)` ou "via busca" ou "resumo de busca": a página não abriu (erro 402, 403 ou 404) ou nem tentei abrir; li só o resumo do buscador. Evidência mais fraca.
- `(fraca)`: fórum, loja, mod não oficial ou site de fã com pouca checagem.
- `—` numa célula da matriz: nenhuma fonte lida nesta onda. É lacuna, não prova de que a opção não existe.

Regras do catálogo ([catalogo.json](catalogo.json), campo `meta`):

- Ids e rótulos são genéricos. Não há marca de peça nem de fabricante. Jogos e lojas aparecem só como fonte.
- Era (`sixties` a `modern`) e tipo de carroceria (`hatch` a `pickup`) de cada variante são **hipótese de design**, salvo onde há `erasSource`.
- Toda variante tem ao menos uma dimensão, **exceto 39**: 17 marcadas "Linha de base" (a medida vem da variante vizinha) e 22 marcadas "Lacuna" (nenhuma fonte nem base achada; a nota diz o motivo).
- Limites legais de largura, altura e fixação não foram pesquisados. Ver `legalLimitsNote`.

## 2. Contagens

| Item | Quantidade |
| --- | --- |
| Jogos com linha na matriz | 17 de 17 |
| Jogos com alguma contagem de opções com fonte | 8 (NFSU2, MW2005, GT7, Juiced 2, MCLA, CarX por mod, Wangan 3DX e 3DX+) |
| Jogos com limite de camadas de vinil por carro, com fonte | 12 (tabela da [matriz §4.1](matriz-jogos.md)); limites por zona ou por peça ficam na §4.2 |
| Categorias da matriz | 13 (mais a tabela de vinil) |
| Categorias do catálogo | 40 |
| Variantes do catálogo | 257 |
| Dimensões do catálogo | 291 (107 com fonte, 184 hipótese) |
| Variantes sem dimensão | 39 (17 linha de base, 22 lacuna declarada) |
| Variantes sem fonte | 79 (todas marcadas hipótese ou lacuna) |
| Propostas | 13 (P01 a P13) |
| Fontes numeradas | 123 (S1 a S123; §4.1 tem S1 a S46 e S86 a S91; §4.2 tem S47 a S85 e S92 a S123) |
| Fontes citadas em algum dos outros quatro arquivos | 110 |
| Fontes consultadas e não citadas, ou ilegíveis | 13 (S2, S9, S12, S13, S20, S24, S34, S35, S37, S69, S70, S82, S84) |

Categorias do catálogo por tema:

- Carroceria: para-choque dianteiro 8, para-choque traseiro 8, aerodinâmica extra 5, saias 6, capôs 12, travas de capô 4, aerofólios 12, para-lamas largos 5, suportes de retrovisor 3, retrovisores 8, portas 10, acessórios de teto 8, grades 8, faróis 8, lanternas 12, luz diurna 8, acabamentos de pintura 8, maçanetas 6, frisos 7, proteções 5, tetos solares 6.
- Rodas e pneus: faces de roda 26, construção de roda 3, perfis de face 3, bandas de pneu 6, flancos 3, encaixes 2.
- Escapamento: layouts 5, formatos de ponteira 6, acabamentos de ponteira 2.
- Interior: bancos 6, volantes 6, painéis 6, câmbios 6, consoles 4, gaiolas de proteção 3, cintos 4, jogos de pedal 2, costura de estofado 3, instrumentos extras 4.

Nota de correção: a versão anterior deste arquivo dizia "77 citadas e 9 não citadas". Recontei por script nesta iteração: são 110 e 13, e o S2 estava na segunda lista sem aparecer nela.

## 3. Lacunas declaradas

Dados que **não** consegui com fonte. Cada item aparece também onde é usado.

Jogos:

1. Padrões de interface (câmera, antes/depois, aleatório por categoria, pré-visualização ao vivo) nos 17 jogos. Tentei as páginas de suporte do Forza, as wikis de fã e o manual do GT Sport (erros 402/403 ou só resumo de busca).
2. Forza Horizon 4: nenhuma contagem lida. O mais próximo é o FH3 [S21], que é outro jogo e veio por busca.
3. Forza Horizon 5: só kit largo em alguns carros [S19] e limite de vinil por peça [S88] (busca). A página [S18] veio cortada.
4. Heat: 21 categorias de peça de corpo, 8 tipos de material (13 opções), 3 acabamentos de camada e 80 camadas por seção [S15]. Faltam os nomes dos 8 tipos e o interior. Unbound: limite de 500 só em discussão de jogador [S17]; sem fonte oficial.
5. Underground 2: sem contagem de camadas de vinil, rodas e aerofólios.
6. Midnight Club LA e Tokyo Xtreme Racer: sem contagem confiável. MCLA veio por busca [S32]. O "1 a 4 por carro" que a iteração anterior atribuía ao MCLA veio da página do Midnight Club 3 [S86] e é extrapolação (hipótese).
7. Crew Motorfest: só limite de vinil [S36] e "2 a 3 peças visuais típicas" [S38].
8. Autosculpt (ProStreet): as fontes não dizem se a interface usa sliders [S7][S8].
9. CarX: o "1.000 camadas, copiar camada e máscara" da iteração anterior **não tem fonte** e foi removido. A fonte que existe é o CarX Drift Racing Online com 200 vagas de adesivo [S39] e o CarX Street com 500 [S90] (busca).
10. GT7: sem limite de camadas confirmado; o 1.000 é do GT Sport [S89] (busca). O manual do GT7 [S28] não foi lido.
11. Forza Motorsport 2023: só o editor de pintura; limites por zona são de jogo anterior (matriz §4.2).

Mundo real:

12. Rodas turbofan e de raio duplo: geometria fora das páginas lidas [S92].
13. Faixa branca do pneu: 1 pol. em 1957 e de ¾ a 1 pol. depois de 1962 [S64]; faixa de letras brancas sem ano, carro nem medida; "só estética" é hipótese.
14. Portas com descida pela soleira, casca e telescópicas: ângulos de abertura só em fonte fraca [S48] (hipótese).
15. Console, câmbio, forro, costura e instrumentos extras: medidas hipótese (mundo-real §6.6).
16. Interior de elétricos além do piso plano.
17. Retrovisores pescoço de cisne, fórmula, alumínio, caixa clássica, cápsula de fábrica, de caminhão, com pisca, dobrado e adaptador: medidas hipótese (mundo-real §4.2). As medidas de produto lidas são de [S96] a [S106].
18. Regulamento UNECE R46: o PDF [S71] não abriu (403); só resumo de busca, usado como ordem de grandeza. Medidas de retrovisor não dependem dele. O limite de 250 mm [S72] é hipótese.
19. Deflector de teto solar: sem fonte ([S107] lida; [S108] deu 403).
20. Alturas de capô (coifa, abaulado, NACA), largura de kit largo, rabo de pato e bandeja: **hipótese**.
21. Grade, faróis, luz diurna, maçanetas, frisos, proteções, tetos solares e acessórios de teto: as metas (propostas §1) são hipóteses derivadas de taxonomias de páginas lidas ([S107], [S109] a [S115], [S117] a [S120]); nenhum jogo publica contagem dessas categorias.
22. Lanternas: manter 12 (lacuna declarada). Das 22 variantes de "lacuna" do catálogo, 12 são lanternas, 7 são acabamentos de pintura, 2 são acabamentos de ponteira e 1 é farol composto faceado.
23. Oitavo tipo de material do Heat: o nome não está na página [S15]. O acabamento `candy` proposto é hipótese.
24. As 16 geometrias de face de roda novas (de 10 para 26): cada uma tem agora dimensão com fonte ou marcada hipótese; ainda assim, as de turbofan e raio duplo dependem de [S92], que não traz medida.
25. Conflitos entre fontes: farol retangular selado em 1974 [S111] contra 1975 [S110]; primeiras lanternas de LED em 1993 [S120] (o "1999" de um resumo de busca da iteração 1 é hipótese); luz diurna até 7.000 cd [S120] contra 400 a 1.500 cd [S118].

Método:

26. Fontes lidas só por resumo de busca (29): S2, S5, S6, S21, S28, S32, S71, S86, S88, S89, S90, S91, S93, S96 a S106, S108, S112, S121, S122 e S123. O S116 deu 404 e não foi usado; o S9 deu 403. Os S11 e S30 o juiz não conseguiu abrir (402/403); não os reverifiquei.
27. Leitura direta bloqueada (402, 403 ou 404): Fandom, StrategyWiki, Forza Support, Modmonster [S73], manual do GT7, Neoseeker, corpo do GameFAQs, PDF da UNECE, Pypes, ackodrive, CARiD, Alibaba.
28. Vinil estruturado (lista de camadas) precisa de ADR antes de implementar (P12).
29. Nenhum script de validação do catálogo foi entregue. As verificações (JSON válido, ASCII, contagens, `[S#]` definidos) foram feitas ad hoc e estão no relatório da onda.

## 4. Fontes

Qualidade: **ofic** = oficial do fabricante ou do jogo; **enc** = enciclopédia; **imp** = imprensa; **fã** = wiki ou guia de fã; **loja** = página de venda ou guia de loja; **fabricante** = página de produto ou blog do fabricante; **fórum** = fórum ou Steam; **norma** = regulamento; **acadêmica** = tese; **análogo** = jogo ou ferramenta de apoio, fora dos 17; **interno** = documento deste repositório. Quando há `(busca)` ou "resumo de busca", só li o resumo do buscador; "página lida" quer dizer que li a página.

### 4.1 Jogos

| # | Fonte | Qualidade e nota |
| --- | --- | --- |
| S1 | Wikipedia, NFS Underground 2: https://en.wikipedia.org/wiki/Need_for_Speed:_Underground_2 | enc |
| S2 | Fandom, NFSU2 Body Shop: https://nfs.fandom.com/wiki/Need_for_Speed:_Underground_2/Body_Shop | fã (busca; leitura direta deu 402); consultada, não citada nos outros arquivos |
| S3 | NFS Modder's Corner, Underground 2: https://nfsmodderscorner.blogspot.com/p/need-for-speed-underground-2.html | fã; origem das contagens do UG2 |
| S4 | Miraheze, Body Kits (Most Wanted): https://needforspeed.miraheze.org/wiki/Body_Kits_(Most_Wanted) | fã |
| S5 | StrategyWiki, Most Wanted, upgrades e peças: https://strategywiki.org/wiki/Need_for_Speed:_Most_Wanted/Upgrades_and_parts | fã (busca) |
| S6 | Fandom, Most Wanted (2005), vinis: https://nfs.fandom.com/wiki/Need_for_Speed:_Most_Wanted_(2005)/Vinyls | fã (busca) |
| S7 | Gamepressure, Carbon, visual tuning: https://www.gamepressure.com/needforspeedcarbon/visual-tuning/z7b14 | imp; guia |
| S8 | Miraheze, Autosculpt: https://needforspeed.miraheze.org/wiki/Autosculpt | fã |
| S9 | Neoseeker, Autosculpt: https://needforspeed.neoseeker.com/wiki/Autosculpt | **não lida** (403); não citada |
| S10 | GameFAQs, Carbon e Undercover, 20 camadas: https://gamefaqs.gamespot.com/boards/948963-need-for-speed-undercover/46705004 | fórum (fraca) |
| S11 | Fandom, ProStreet, vinis: https://nfs.fandom.com/wiki/Need_for_Speed:_ProStreet/Vinyls | fã; o juiz não conseguiu abrir (402/403); não reverificado |
| S12 | Wikipedia, ProStreet: https://en.wikipedia.org/wiki/Need_for_Speed:_ProStreet | enc; consultada, não citada |
| S13 | Miraheze, ProStreet: https://needforspeed.miraheze.org/wiki/Need_for_Speed:_ProStreet | fã; consultada, não citada |
| S14 | Fandom, NFS Heat: https://nfs.fandom.com/wiki/Need_for_Speed:_Heat | fã |
| S15 | Miraheze, Visual customization (Heat): https://needforspeed.miraheze.org/wiki/Visual_customization_(Heat) | fã (fraca); página lida: 21 categorias de peça de corpo, 8 tipos de material (13 opções), 3 acabamentos de camada, 80 camadas por seção, 9 seções; os nomes dos 8 tipos não estão na página; sem interior (ausência na wiki, não prova) |
| S16 | Wikipedia, NFS Unbound: https://en.wikipedia.org/wiki/Need_for_Speed_Unbound | enc |
| S17 | Steam, discussão do Unbound: https://steamcommunity.com/app/1846380/discussions/0/4288062617429179884/ | fórum (fraca); 500 no lançamento e 1.000 em relato de jogador; vale 500 (matriz §4.3) |
| S18 | Windows Central, guia de upgrade do FH5: https://www.windowscentral.com/forza-horizon-5-upgrading-guide | imp; **página cortada, sem contagens** |
| S19 | Game Rant, FH5, kits largos: https://gamerant.com/forza-horizon-5-best-cars-widebody-kits/ | imp |
| S20 | NamuWiki, FH5: https://en.namu.wiki/w/%ED%8F%AC%EB%A5%B4%EC%9E%90%20%ED%98%B8%EB%9D%BC%EC%9D%B4%EC%A6%8C%205 | fã (fraca); consultada, não citada |
| S21 | Forza Support, FH3, pinturas e vinis: https://support.forza.net/hc/en-us/articles/360005306774-FH3-Painting-Designs-and-Vinyls | ofic (busca; 403); é FH3, não FH4 |
| S22 | Fórum Forza, camadas e zonas de livery: https://forums.forza.net/t/weird-lmp-livery-zones-and-layer-limits/640888 | fórum |
| S23 | Fórum Forza, espelhar camadas: https://forums.forza.net/t/is-mirroring-layers-layer-groups-in-a-decal-possible/79053 | fórum |
| S24 | Fórum Forza, inverter camada: https://forums.forza.net/t/layer-flipping-vinyl-decal-mirror-image/25776 ; GTPlanet, dicas do editor do FM4: https://www.gtplanet.net/forum/threads/forza-motorsport-4-livery-editor-tips-and-tricks.275894/ | fórum |
| S25 | Gran Turismo 7, página oficial: https://us.gran-turismo.com/us/products/gt7/ | ofic; única fonte oficial de contagem (130+ rodas) |
| S26 | Fandom, GT Auto: https://gran-turismo.fandom.com/wiki/GT_Auto | fã |
| S27 | GTPlanet, GT7 Tuning Shop e GT Auto: https://www.gtplanet.net/forum/threads/gran-turismo-7-tuning-shop-gt-auto.394391/ | fórum |
| S28 | GT7, manual do editor de livery: https://www.gran-turismo.com/us/gt7/manual/liveryeditor/03 ; Fandom, Livery Editor: https://gran-turismo.fandom.com/wiki/Livery_Editor | ofic e fã (busca; manual bloqueado) |
| S29 | GameSpot, Juiced 2 hands-on: https://www.gamespot.com/articles/juiced-2-hot-import-nights-hands-on/1100-6172858/ | imp |
| S30 | Giant Bomb, Juiced 2: https://www.giantbomb.com/juiced-2-hot-import-nights/3030-21307/ | fã; o juiz não conseguiu abrir (402/403); não reverificado |
| S31 | GameFAQs, FAQ do Juiced 2 (PS2): https://gamefaqs.gamespot.com/ps2/938452-juiced-2-hot-import-nights/faqs/50311 | fã; origem de "3 opções por peça" |
| S32 | GameFAQs, Midnight Club LA: https://gamefaqs.gamespot.com/boards/939534-midnight-club-los-angeles/52615043 ; https://gamefaqs.gamespot.com/boards/939535-midnight-club-los-angeles/46095393 | fórum (busca; 403) |
| S33 | DRIFTED, Tokyo Xtreme Racer, tuning e customização: https://www.drifted.com/tokyo-xtreme-racers-tuning-customization-revealed/ | imp |
| S34 | Neoseeker, TXR, aero: https://www.neoseeker.com/forums/1381/t75558-aero-mods/ | fórum; consultada, não citada |
| S35 | Steam, TXR: https://steamcommunity.com/app/2634950/discussions/0/596265364943297159/ | fórum; consultada, não citada |
| S36 | Guia de livery do Crew Motorfest: https://www.giok90gamezone.com/the-crew-motorfest-complete-guide/livery-editor/ | fã |
| S37 | TrueAchievements, conquista Customine: https://www.trueachievements.com/a398167/customine-achievement | fã; consultada, não citada |
| S38 | Ubisoft, ajuda do Crew Motorfest: https://www.ubisoft.com/en-us/help/the-crew-motorfest/gameplay/article/customising-your-vehicle-in-the-crew-motorfest/000105253 | ofic |
| S39 | Steam, CarX Drift Racing Online (app 635260), discussão: https://steamcommunity.com/app/635260/discussions/0/3075377162298926207/ | fórum (fraca); 200 vagas ("slots") de adesivo; não é o CarX 2; não cita 1.000 camadas, copiar camada nem máscara (correção D01) |
| S40 | Steam, mods do CarX: https://steamcommunity.com/sharedfiles/filedetails/?id=2566138789 | fórum; **mod não oficial** |
| S41 | Steam, guia de tuning do CarX: https://steamcommunity.com/sharedfiles/filedetails/?id=1375657514 | fórum (fraca) |
| S42 | Bandai Namco, Wangan 3DX, dress-up: https://bandainamco-am.co.jp/am/english/aa/wanganmaxi3dx/system/dressup.php | ofic |
| S43 | Bandai Namco, Wangan 3DX+, dress-up: https://bandainamco-am.co.jp/am/english/aa/wanganmaxi3dxplus/system/dressup.php | ofic |
| S44 | Wiki do Wangan Midnight Maximum Tune INFINITY: https://galaga-heroverse.fandom.com/wiki/Wangan_Midnight_Maximum_Tune_INFINITY | fã (fraca) |
| S45 | Create-A-Ride: https://www.seeles.ai/games/casual/create-a-ride-car-customization-game | análogo, fora dos 17 |
| S46 | 41shots, Livery Editor: https://41shots.cc/livery/ | análogo, ferramenta web |
| S86 | Fandom Midnight Club, Body Shop: https://midnightclub.fandom.com/wiki/Body_Shop ; https://midnightclub.fandom.com/wiki/Vehicle_Modification ; páginas por carro | fã (busca); página de Midnight Club 3, outro jogo; o "1 a 4 por carro" do MCLA é extrapolação não confirmada (hipótese) |
| S87 | GameSpot, Juiced 2, primeiro olhar: https://www.gamespot.com/articles/juiced-2-hot-import-nights-first-look/1100-6166691/ | imp; 50 decalques por carro; o "2.000 decalques" é o tamanho do catálogo |
| S88 | Steam, Forza Horizon 5, limite de camadas: https://steamcommunity.com/app/1551360/discussions/0/5005182950319152623/ | fórum (fraca; busca); 3.000 por peça |
| S89 | GT Sport, manual do editor de livery: https://www.gran-turismo.com/hk/gtsport/manual/#!/liveryeditor/content03 | ofic (busca); o limite varia por peça, sem números |
| S90 | CarX Street, notas de atualização na Steam: https://store.steampowered.com/oldnews/?appgroupname=CarX+Streets&appids=1114150&feed=steam_community_announcements&l=english | ofic (busca); limite de 500 camadas |
| S91 | Fandom, NFS 2015, Wrap Editor: https://nfs.fandom.com/wiki/Need_for_Speed_(2015)/Wrap_Editor ; EA, atualização 1: https://www.ea.com/en-gb/news/need-for-speed-update-1-wrap-editor | fã e ofic (busca); 300 camadas e espelhamento; achada via `editor-vinil.md` |

### 4.2 Mundo real

| # | Fonte | Qualidade e nota |
| --- | --- | --- |
| S47 | Wikipedia, carros com portas fora do padrão: https://en.wikipedia.org/wiki/List_of_cars_with_non-standard_door_designs | enc |
| S48 | Guias de porta: https://cartreatments.com/types-of-car-doors/ ; https://carbuzz.com/butterfly-gullwing-doors-differences/ ; https://grokipedia.com/page/Car_door | imp e loja (fraca); ângulos de abertura de porta só aqui = hipótese |
| S49 | Wikipedia, Wing mirror: https://en.wikipedia.org/wiki/Wing_mirror | enc; página lida; retrovisor digital "introduzido" em 2018 |
| S50 | Wikipedia, Wheel sizing: https://en.wikipedia.org/wiki/Wheel_sizing | enc |
| S51 | Wikipedia, Spoiler (car): https://en.wikipedia.org/wiki/Spoiler_(car) | enc; fonte das eras de rabo de pato e bandeja |
| S52 | Wikipedia, Hood scoop: https://en.wikipedia.org/wiki/Hood_scoop | enc |
| S53 | Occam's Racers, regras de aerodinâmica: https://occamsracers.com/2022/06/13/aero-rules-but-omg-the-fecking-rules/ | fã (blog técnico); página lida; classes Enthusiast, Street e Limited; Time Trials e Road Racing do SCCA; na Enthusiast a asa vai até a altura do teto, só chapas laterais e pescoço de cisne sobem até 3 pol. |
| S54 | getgridready, guia de ponteiras: https://getgridready.com/exhaust-tips-guide/ | loja; página lida: 4 formatos (reto, diagonal de 15 a 30°, borda enrolada, parede dupla); não cita oval nem retangular (vêm de S93 a S95) |
| S55 | Wikipedia, Dashboard: https://en.wikipedia.org/wiki/Dashboard | enc; página lida; Chrysler 1937 = painel plano de segurança; Tucker 48 = primeiro acolchoado |
| S56 | Wikipedia, Gear stick: https://en.wikipedia.org/wiki/Gear_stick | enc |
| S57 | Wikipedia, Center console: https://en.wikipedia.org/wiki/Center_console_(automobile) | enc |
| S58 | Wikipedia, Bucket seat: https://en.wikipedia.org/wiki/Bucket_seat | enc |
| S59 | 6061works, monobloco, 2 e 3 peças: https://6061works.com/blogs/wheel-guides/monoblock-vs-2-piece-vs-3-piece-wheels-guide ; https://flexiforgewheel.com/ ; https://onyxforgedwheels.com/ | loja |
| S60 | Calchrome, tipos de roda: https://calchrome.com/wheel-type-guide/ | loja; só classifica a construção da roda; os desenhos de face vêm de S92 |
| S61 | Three-piece, drag radial: https://www.threepiece.us/blog/drag-radial-fitment-basics/ | loja |
| S62 | 4wheelparts, AT, MT e RT: https://www.4wheelparts.com/articles/all-terrain-vs-mud-terrain-vs-rt-tires | loja |
| S63 | Santa Ana Wheel, marcações do pneu: https://www.santaanawheel.com/blog/how-to-read-tire-sidewall-markings/ | loja; exemplo: largura 225, perfil 60 = 135 mm; não fala de RWL, BSW nem OWL nem de estética |
| S64 | Wikipedia, Whitewall tire: https://en.wikipedia.org/wiki/Whitewall_tire | enc; página lida; faixa de 1 pol. em 1957; de ¾ a 1 pol. depois de 1962; letras brancas sem ano nem carro de origem (Javelin 1971 só em legenda de foto) |
| S65 | CJ Pony Parts, spoilers, asas e splitters: https://www.cjponyparts.com/resources/mustang-spoilers-wings-splitters | loja |
| S66 | Torque Tuning, asa traseira, perfis e gurney: https://www.torquetuningcds.com/post/rear-wing-aerodynamics-types-aerofoil-profiles-drs-and-gurney-flaps-explained | loja |
| S67 | APR, asa pescoço de cisne: https://shop.aprperformance.com/products/universal-fitment-gt-250-71-swan-neck-wing-w-pedestals | loja |
| S68 | Voltex, asas GT: https://voltexracing.com/gt-wings/ | loja |
| S69 | Jegs: https://www.jegs.com/ | loja; página inicial; não usada nas medidas; consultada, não citada |
| S70 | Demon Tweeks: https://www.demon-tweeks.com/ ; Racetech: https://www.racetech.com/ | loja; página inicial; não usada nas medidas; consultada, não citada |
| S71 | UNECE, Regulamento 46: https://unece.org/sites/default/files/2024-02/R046r7e(1).pdf | norma; PDF não abriu (403); só resumo de busca; usada só como ordem de grandeza em mundo-real §4.1 e propostas §5 |
| S72 | Chalmers, tese: https://publications.lib.chalmers.se/records/fulltext/143193.pdf | acadêmica (fraca para este uso); tese de Chalmers; espelho até 250 mm além da largura e condição de borda inferior a menos de 2 m do chão; tratado como hipótese |
| S73 | Modmonster, guia de kit largo: https://www.modmonster.com/blog/widebody-fender-flares-overfender-guide | loja (fraca; 403) |
| S74 | Guias de encaixe: https://www.thewheelcalculator.com/fitment-guide ; https://aiwheeltech.com/guides/concave-alloy-wheels/ | loja (fraca) |
| S75 | Antena de teto tipo barbatana: https://www.caraudiosecurity.com/products/dab-fm-and-am-vehicle-roof-mount-shark-fin-aerial-antenna | loja (fraca) |
| S76 | Bancos e cintos: https://images.carid.com/omp/pdf/racingseats-size-chart-comparison.pdf ; https://www.fia.com/sites/default/files/fia_standard_guidelines_-_seats.pdf ; https://api.fia.com/sites/default/files/8853-2016_safety_harnesses_2.pdf ; https://www.fia.com/sites/default/files/253_2020_chap_8_wmsc_2020.10.09.pdf | norma e loja; FIA 8853: fitas de 50±5 e 75±5 mm, ângulo do ombro de 10 a 25° |
| S77 | Diâmetros de volante: https://www.fordification.com/forum/viewtopic.php?t=52968 ; https://www.yinggene.com/help/size-guide ; https://www.fanatec.com/eu/en/explorer/products/steering-wheel/evolution-of-f1-steering-wheels-from-1950-to-today/ | fórum e loja |
| S78 | Documentos internos: `docs/research/motor-chassi-interior/interior.md`, `docs/research/dossie-pesquisa.md`, `docs/research/customizacao-externa/README.md` | interno (sem link próprio; fraca); FH5 com 3.000 vinis, difusor de 40 mm, saída lateral de 45°, altura do ponto H 500–580, 650–780 e 850–1.050 mm, espaçamento de pedais 50–100 mm, AHP→BOF 203 mm |
| S79 | SlashGear, entradas de ar no capô: https://www.slashgear.com/1833962/cars-hood-scoops-function/ | imp |
| S80 | miata.net, adaptadores de retrovisor: https://www.miata.net/ | loja e fórum (fraca); página inicial; não usada nas medidas; usada só como `basis` de hipótese |
| S81 | eBay, asa pescoço de cisne: https://www.ebay.com/b/Rear-Spoilers-Wings-for-GT/33638/bn_72171396 | loja (fraca) |
| S82 | eBay, retrovisor de para-lama: https://www.ebay.com/ | loja (fraca); página inicial; não usada nas medidas; consultada, não citada |
| S83 | Wikipedia, Hubcap: https://en.wikipedia.org/wiki/Hubcap | enc |
| S84 | Speedway Motors, roda fundida e forjada: https://www.speedwaymotors.com/the-toolbox/types-of-wheels-cast-vs-forged-wheels/134051 | loja; consultada, não citada |
| S85 | viztunr, kit largo: https://viztunr.com/blog/wide-body-kit | loja (fraca) |
| S92 | Onyx Forged, estilos de roda: https://onyxforgedwheels.com/en/blog/wheel-styles-explained-spokes-mesh-turbine-split-spoke | fabricante (média); página lida; 5, 6 e 7 braços e janelas; sem medida |
| S93 | Pypes, guia de ponteiras: https://www.pypesexhaust.com/news/exhaust-tip-size-guide-how-choose-right-inlet-outlet-and-length | loja (busca; 403); oval |
| S94 | Borla, ponteiras: https://www.borla.com/products/exhaust-tips | fabricante (média); página lida; formatos e diâmetros |
| S95 | Wesdon, ponteiras ovais: https://www.wesdonautomotive.com/oval-style-exhaust-tips/ | loja; página lida |
| S96 | Amazon, retrovisor estilo Talbot: https://www.amazon.com/LATCHWELL-PRO-4030007-Talbot-Style-Mirrors-Vintage/dp/B07PH2CY1Y | loja (fraca); produto; medida lida por resumo de busca |
| S97 | Abingdon Spares, retrovisor bala: https://abingdonspares.com/products/mgb-bullet-mirror-flat-glass-3-5 | loja; produto; medida lida por resumo de busca |
| S98 | Demon Tweeks, Racetech Kit Car Centre: https://www.demon-tweeks.com/us/racetech-kit-car-centre-mirror-247046/ | loja; produto; medida lida por resumo de busca |
| S99 | Race-parts, Racetech F1 giratório: https://www.race-parts.com/racetech-f1-type-swivel-angled-stem-mirrors | loja; produto; vidro de 115×50 mm; resumo de busca |
| S100 | Autosport AU, Racetech F1: https://www.autosport.com.au/racetech-f1-side-mirror | loja; produto; haste de 70 mm e vidro de 110×50 mm; resumo de busca |
| S101 | Demon Tweeks, Racetech Single Seater: https://www.demon-tweeks.com/uk/racetech-single-seater-mirror-247042/ | loja; produto; haste de 30 mm e vidro de 110×50 mm; resumo de busca |
| S102 | Amazon, retrovisor de reposição (sedã médio): https://www.amazon.com/Fit-System-90125-Passenger-Replacement/dp/B000CM2VQC | loja (fraca); produto; cerca de 102×179 mm; resumo de busca |
| S103 | Amazon, retrovisor de reposição (compacto): https://www.amazon.com/Fit-System-90202-Passenger-Replacement/dp/B001KSG3PC | loja (fraca); produto; cerca de 116×171 mm; resumo de busca |
| S104 | Amazon, retrovisor de reposição (sedã grande): https://www.amazon.ca/Fit-System-99042-Passenger-Replacement/dp/B000CM3IE6 | loja (fraca); produto; cerca de 95×178 mm; resumo de busca |
| S105 | Z-Car Depot, retrovisor de para-lama: https://zcardepot.com/products/mirror-chrome-fender-or-door-240z-260z-280z-510 | loja; produto; medida lida por resumo de busca |
| S106 | Mooneyes, retrovisor de para-lama GT053: https://www.mooneyesusa.com/product-p/gt053.htm | loja; produto; medida lida por resumo de busca |
| S107 | Wikipedia, Sunroof: https://en.wikipedia.org/wiki/Sunroof | enc; página lida; tipos de teto solar |
| S108 | ackodrive, tipos de teto solar: https://ackodrive.com/car-guide/types-of-sunroofs-in-cars/ | loja (fraca; 403); só resumo de busca |
| S109 | New Atlas, evolução da maçaneta: https://newatlas.com/automotive/evolution-car-door-handle/ | imp (média); página lida; tipos de puxador |
| S110 | Classic Cars Today, história dos faróis nos EUA: https://www.classiccarstodayonline.com/2022/05/09/a-brief-history-of-headlamp-styles-in-the-u-s/ | imp; página lida; retangular selado de 1975 a 1983 |
| S111 | autoevolution, história dos faróis: https://www.autoevolution.com/news/history-of-automotive-headlamps-from-acetylene-to-leds-4485.html | imp; página lida; retangular selado em 1974 |
| S112 | CARiD, grades: https://www.carid.com/articles/choosing-your-grille-design-mesh-billet-cnc-and-more.html | loja (fraca; 403); só título e resumo de busca |
| S113 | Parts Nation, tipos de grade: https://partsnation.com/blogs/the-different-types-of-car-grilles/ | loja (média); página lida; perfurada, colmeia, barras e arame |
| S114 | Wikipedia, Roof rack: https://en.wikipedia.org/wiki/Roof_rack | enc; página lida |
| S115 | 4WDTalk, proteções de fora de estrada: https://www.4wdtalk.com/off-road-armor-buying-guide/ | loja (fraca); página lida; sem números de espessura |
| S116 | Alibaba, friso lateral: https://carinterior.alibaba.com/buyingguides/side-body-molding-protection-vs.-style | **404; não usada** |
| S117 | lxantenna, antenas: https://lxantenna.com/vehicle-antennas-shark-fin-vs-whip-antennas-pros-and-cons/ | fabricante (fraca); página lida; sem altura |
| S118 | NAOEVO, luz diurna: https://www.naoevo.com/blog/daytime-running-lights-a-complete-overview/ | fabricante (fraca); página lida; 400 a 1.500 cd |
| S119 | Luminit, iluminação automotiva: https://luminitco.com/blog/the-drive-to-uniform-stylish-and-functional-automotive-lighting-whos-winning-the-race/ | fabricante (fraca); página lida |
| S120 | Wikipedia, Tail light: https://en.wikipedia.org/wiki/Tail_light | enc; lidos os primeiros 100.000 de 196.676 caracteres; primeiras lanternas de LED em 1993 |
| S121 | Chevrolet Accessories, friso lateral cromado: https://accessories.chevrolet.com/product/bodyside-molding-in-chrome-95333634 | fabricante (média); friso de 44,2×15,6 mm e 59,4 pol.; resumo de busca (página não aberta) |
| S122 | Amazon, fitas decorativas universais: https://www.amazon.com/Bumper-Window-Body-Decorative-Strip/dp/B0CKZ6HCLH | loja (fraca); fitas de 6, 12, 40 e 50 mm; resumo de busca |
| S123 | Chevrolet Accessories, friso de porta de cabine dupla: https://accessories.chevrolet.com/product/crew-cab-door-moldings-in-chrome-22775458 | fabricante (média); friso de 38,4×10,9 mm; resumo de busca (página não aberta) |

Notas:

- **S1 a S123 são os números usados nos quatro outros arquivos.** O §4.1 tem S1 a S46 e S86 a S91; o §4.2 tem S47 a S85 e S92 a S123. O S124 não existe.
- Nomes de marca em URLs e títulos de fontes são só a referência. Nenhum id ou rótulo do catálogo usa marca.
- Fonte de loja serve como ordem de grandeza. A página pode mudar de preço, de medida ou sair do ar.
- Todo texto de página foi tratado como dado. Citações literais são curtas e atribuídas; o resto é paráfrase.
- Nenhuma imagem foi baixada. Nenhum dado do projeto foi enviado em busca ou requisição.
