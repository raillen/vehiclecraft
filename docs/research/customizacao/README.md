# Pesquisa de customização — Onda 01

Resposta primeiro:

- A pesquisa cobre **17 jogos**, **26 categorias de peça** (165 variantes) e **13 propostas** com meta numérica por categoria.
- O estúdio hoje oferece pouco: **10 rodas, 5 para-choques (dianteiro e traseiro juntos), 5 capôs, 6 aerofólios, 2 retrovisores, 3 bancos, nenhum volante, painel ou tipo de porta**. As metas estão em [propostas.md](propostas.md), seção 1.
- Meta de maior ganho: **vinil de 1 enum para 1.000 camadas** (mediana de 11 jogos com limite com fonte) e **rodas de 10 para 26**. Vinil exige ADR, porque o modelo de parâmetros não tem valor em lista.
- A qualidade das fontes é **média a fraca**. Quase toda contagem de jogo vem de wiki de fã, loja ou imprensa. A exceção é a página oficial do GT7 [S25]. Trate os números como ordem de grandeza.
- **Padrões de interface** (câmera até a peça, antes/depois, aleatório por categoria, pré-visualização ao vivo) **não têm fonte em nenhum dos 17 jogos**. Ficam como hipótese de design (P13).
- Nada foi alterado fora desta pasta. Não houve commit.

## Como ler

1. Comece por [propostas.md](propostas.md). Tem as metas, as 13 propostas, a ordem sugerida e os riscos.
2. Para ver de onde veio cada número, leia [matriz-jogos.md](matriz-jogos.md) (jogos) e [mundo-real.md](mundo-real.md) (medidas reais).
3. Para implementar, use [catalogo.json](catalogo.json). Cada variante tem id genérico, anatomia, dimensões, eras, tipos de carroceria, se já existe hoje e fontes.
4. Para conferir uma fonte, procure o `[S#]` na seção 4 deste arquivo.

## Índice de arquivos

| Arquivo | O que tem |
| --- | --- |
| [README.md](README.md) | Este resumo, legenda, fontes e lacunas |
| [matriz-jogos.md](matriz-jogos.md) | 17 jogos × 13 categorias, discreto × contínuo × kit, padrões de interface, tabela de vinil |
| [mundo-real.md](mundo-real.md) | Anatomia e medidas: kit de carroceria, rodas, pneus, retrovisores, portas, interior |
| [catalogo.json](catalogo.json) | 26 categorias e 165 variantes, com dimensões e fontes por dimensão |
| [propostas.md](propostas.md) | Metas numéricas e 13 propostas (P01 a P13) com camada dona e critério de aceite |

## 1. Legenda

Estado de um dado:

- `[S#]`: o dado tem fonte. O número é o da seção 4.
- `hipótese`: número sem fonte. É proposta de design ou estimativa. Não use como fato.
- `[geral]`: afirmação qualitativa de conhecimento geral, sem número e sem fonte específica.
- `code`: no catálogo, a dimensão vem do código do estúdio (parâmetro existente), não de fonte externa.
- `existsToday`: no catálogo, o parâmetro e o valor que já produzem a variante hoje. `null` quer dizer que não existe.
- `(busca)` ou "via busca": a página não abriu (erro 402 ou 403). Li só o resumo do buscador. Evidência mais fraca.
- `(fraca)`: fórum, loja, mod não oficial ou site de fã com pouca checagem.
- `—` numa célula da matriz: nenhuma fonte lida nesta onda. É lacuna, não prova de que a opção não existe.

Regras do catálogo ([catalogo.json](catalogo.json), campo `meta`):

- Ids e rótulos são genéricos. Não há marca de peça nem de fabricante. Jogos aparecem só como fonte.
- Era (`sixties` a `modern`) e tipo de carroceria (`hatch` a `pickup`) de cada variante são **hipótese de design**, salvo onde há `erasSource`.
- Limites legais de largura, altura e fixação não foram pesquisados. Ver `legalLimitsNote`.

## 2. Contagens

| Item | Quantidade |
| --- | --- |
| Jogos com linha na matriz | 17 de 17 |
| Jogos com alguma contagem de opções com fonte | 8 (NFSU2, MW2005, GT7, Juiced 2, MCLA, CarX por mod, Wangan 3DX e 3DX+) |
| Jogos com limite de vinil com fonte | 11 |
| Categorias da matriz | 13 (mais a tabela de vinil) |
| Categorias do catálogo | 26 |
| Variantes do catálogo | 165 |
| Propostas | 13 (P01 a P13) |
| Fontes numeradas | 86 (S1 a S86) |
| Fontes citadas em algum arquivo | 77 |
| Fontes consultadas e não citadas, ou ilegíveis | 9 (S9, S12, S13, S20, S34, S35, S37, S71, S84) |

Categorias do catálogo por tema:

- Carroceria: para-choque dianteiro 8, para-choque traseiro 8, aerodinâmica extra 5, saias 6, capôs 12, travas de capô 4, aerofólios 12, para-lamas largos 5, suportes de retrovisor 3, retrovisores 8, portas 10, acessórios de teto 1.
- Rodas e pneus: faces de roda 26, construção de roda 3, perfis de face 3, bandas de pneu 6, flancos 3, encaixes 2.
- Escapamento: layouts 5, formatos de ponteira 6, acabamentos de ponteira 2.
- Interior: bancos 6, volantes 6, painéis 6, câmbios 6, consoles 3.

## 3. Lacunas declaradas

Dados que **não** consegui com fonte. Cada item aparece também onde é usado.

Jogos:

1. Padrões de interface (câmera, antes/depois, aleatório por categoria, pré-visualização ao vivo) nos 17 jogos.
2. Forza Horizon 4: nenhuma contagem lida. O mais próximo é o FH3 [S21], que é outro jogo.
3. Forza Horizon 5: só kit largo em alguns carros [S19] e limite de vinil. A página [S18] veio cortada.
4. Heat e Unbound: sem contagem por peça. Heat lista categorias, sem número de opções [S15].
5. Underground 2: sem contagem de camadas de vinil, rodas e aerofólios.
6. Midnight Club LA e Tokyo Xtreme Racer: sem contagem confiável. MCLA veio por busca [S32][S86].
7. Crew Motorfest: só limite de vinil [S36].
8. Autosculpt (ProStreet): as fontes não dizem se a interface usa sliders [S7][S8].

Mundo real:

9. Rodas turbofan e de raio duplo (geometria).
10. Largura da faixa branca do pneu.
11. Portas com descida pela soleira, casca e telescópicas. Ângulos de abertura só em fonte fraca (90 a 130 graus; 70 a 85 graus).
12. Dimensões de console e câmbio.
13. Interior de elétricos além do piso plano.
14. Retrovisor de fábrica moderno (cápsula), de caminhão, pisca integrado e pose dobrada.
15. Regulamento UNECE R46 (campo de visão do retrovisor): o PDF [S71] **não foi lido**. Medidas de retrovisor não se apoiam nele.
16. Deflector de teto para teto solar: sem fonte.
17. Alturas de capô (coifa, abaulado, NACA), largura de kit largo, rabo de pato e bandeja: **hipótese**.
18. As 16 geometrias de face de roda novas (de 10 para 26) são **hipótese**: estão definidas por nome, não por medida.

Método:

19. Seis fontes foram lidas só por resumo de busca: [S2], [S5], [S6], [S21], [S28] e [S86] (e a parte do [S32] sobre MCLA).
20. Leitura direta bloqueada (402 ou 403): Fandom, StrategyWiki, Forza Support, Modmonster, manual do GT7, Neoseeker e corpo do GameFAQs.
21. Vinil estruturado (lista de camadas) precisa de ADR antes de implementar (P12).

## 4. Fontes

Qualidade: **ofic** = oficial do fabricante ou do jogo; **enc** = enciclopédia; **imp** = imprensa; **fã** = wiki ou guia de fã; **loja** = página de venda ou guia de loja; **fórum** = fórum ou Steam; **norma** = regulamento; **análogo** = jogo ou ferramenta de apoio, fora dos 17. Quando há `(busca)`, só li o resumo do buscador.

### 4.1 Jogos

| # | Fonte | Qualidade e nota |
| --- | --- | --- |
| S1 | Wikipedia, NFS Underground 2: https://en.wikipedia.org/wiki/Need_for_Speed:_Underground_2 | enc |
| S2 | Fandom, NFSU2 Body Shop: https://nfs.fandom.com/wiki/Need_for_Speed:_Underground_2/Body_Shop | fã (busca; leitura direta deu 402) |
| S3 | NFS Modder's Corner, Underground 2: https://nfsmodderscorner.blogspot.com/p/need-for-speed-underground-2.html | fã; origem das contagens do UG2 |
| S4 | Miraheze, Body Kits (Most Wanted): https://needforspeed.miraheze.org/wiki/Body_Kits_(Most_Wanted) | fã |
| S5 | StrategyWiki, Most Wanted, upgrades e peças: https://strategywiki.org/wiki/Need_for_Speed:_Most_Wanted/Upgrades_and_parts | fã (busca) |
| S6 | Fandom, Most Wanted (2005), vinis: https://nfs.fandom.com/wiki/Need_for_Speed:_Most_Wanted_(2005)/Vinyls | fã (busca) |
| S7 | Gamepressure, Carbon, visual tuning: https://www.gamepressure.com/needforspeedcarbon/visual-tuning/z7b14 | imp; guia |
| S8 | Miraheze, Autosculpt: https://needforspeed.miraheze.org/wiki/Autosculpt | fã |
| S9 | Neoseeker, Autosculpt: https://needforspeed.neoseeker.com/wiki/Autosculpt | **não lida** (403); não citada |
| S10 | GameFAQs, Carbon e Undercover, 20 camadas: https://gamefaqs.gamespot.com/boards/948963-need-for-speed-undercover/46705004 | fórum (fraca) |
| S11 | Fandom, ProStreet, vinis: https://nfs.fandom.com/wiki/Need_for_Speed:_ProStreet/Vinyls | fã |
| S12 | Wikipedia, ProStreet: https://en.wikipedia.org/wiki/Need_for_Speed:_ProStreet | enc; consultada, não citada |
| S13 | Miraheze, ProStreet: https://needforspeed.miraheze.org/wiki/Need_for_Speed:_ProStreet | fã; consultada, não citada |
| S14 | Fandom, NFS Heat: https://nfs.fandom.com/wiki/Need_for_Speed:_Heat | fã |
| S15 | Miraheze, Visual customization (Heat): https://needforspeed.miraheze.org/wiki/Visual_customization_(Heat) | fã; lista categorias de Heat |
| S16 | Wikipedia, NFS Unbound: https://en.wikipedia.org/wiki/Need_for_Speed_Unbound | enc |
| S17 | Steam, discussão do Unbound: https://steamcommunity.com/app/1846380/discussions/0/4288062617429179884/ | fórum (fraca) |
| S18 | Windows Central, guia de upgrade do FH5: https://www.windowscentral.com/forza-horizon-5-upgrading-guide | imp; **página cortada, sem contagens** |
| S19 | Game Rant, FH5, kits largos: https://gamerant.com/forza-horizon-5-best-cars-widebody-kits/ | imp |
| S20 | NamuWiki, FH5: https://en.namu.wiki/w/%ED%8F%AC%EB%A5%B4%EC%9E%90%20%ED%98%B8%EB%9D%BC%EC%9D%B4%EC%A6%8C%205 | fã (fraca); consultada, não citada |
| S21 | Forza Support, FH3, pinturas e vinis: https://support.forza.net/hc/en-us/articles/360005306774-FH3-Painting-Designs-and-Vinyls | ofic (busca; 403). É FH3, não FH4 |
| S22 | Fórum Forza, camadas e zonas de livery: https://forums.forza.net/t/weird-lmp-livery-zones-and-layer-limits/640888 | fórum |
| S23 | Fórum Forza, espelhar camadas: https://forums.forza.net/t/is-mirroring-layers-layer-groups-in-a-decal-possible/79053 | fórum |
| S24 | Fórum Forza, inverter camada: https://forums.forza.net/t/layer-flipping-vinyl-decal-mirror-image/25776 ; GTPlanet, dicas do editor do FM4: https://www.gtplanet.net/forum/threads/forza-motorsport-4-livery-editor-tips-and-tricks.275894/ | fórum |
| S25 | Gran Turismo 7, página oficial: https://us.gran-turismo.com/us/products/gt7/ | ofic; única fonte oficial de contagem (130+ rodas) |
| S26 | Fandom, GT Auto: https://gran-turismo.fandom.com/wiki/GT_Auto | fã |
| S27 | GTPlanet, GT7 Tuning Shop e GT Auto: https://www.gtplanet.net/forum/threads/gran-turismo-7-tuning-shop-gt-auto.394391/ | fórum |
| S28 | GT7, manual do editor de livery: https://www.gran-turismo.com/us/gt7/manual/liveryeditor/03 ; Fandom, Livery Editor: https://gran-turismo.fandom.com/wiki/Livery_Editor | ofic e fã (busca; manual bloqueado) |
| S29 | GameSpot, Juiced 2 hands-on: https://www.gamespot.com/articles/juiced-2-hot-import-nights-hands-on/1100-6172858/ | imp |
| S30 | Giant Bomb, Juiced 2: https://www.giantbomb.com/juiced-2-hot-import-nights/3030-21307/ | fã |
| S31 | GameFAQs, FAQ do Juiced 2 (PS2): https://gamefaqs.gamespot.com/ps2/938452-juiced-2-hot-import-nights/faqs/50311 | fã; origem de "3 opções por peça" |
| S32 | GameFAQs, Midnight Club LA: https://gamefaqs.gamespot.com/boards/939534-midnight-club-los-angeles/52615043 ; https://gamefaqs.gamespot.com/boards/939535-midnight-club-los-angeles/46095393 | fórum (busca; 403) |
| S33 | DRIFTED, Tokyo Xtreme Racer, tuning e customização: https://www.drifted.com/tokyo-xtreme-racers-tuning-customization-revealed/ | imp |
| S34 | Neoseeker, TXR, aero: https://www.neoseeker.com/forums/1381/t75558-aero-mods/ | fórum; consultada, não citada |
| S35 | Steam, TXR: https://steamcommunity.com/app/2634950/discussions/0/596265364943297159/ | fórum; consultada, não citada |
| S36 | Guia de livery do Crew Motorfest: https://www.giok90gamezone.com/the-crew-motorfest-complete-guide/livery-editor/ | fã |
| S37 | TrueAchievements, conquista Customine: https://www.trueachievements.com/a398167/customine-achievement | fã; consultada, não citada |
| S38 | Ubisoft, ajuda do Crew Motorfest: https://www.ubisoft.com/en-us/help/the-crew-motorfest/gameplay/article/customising-your-vehicle-in-the-crew-motorfest/000105253 | ofic |
| S39 | Steam, CarX, discussão: https://steamcommunity.com/app/635260/discussions/0/3075377162298926207/ | fórum |
| S40 | Steam, mods do CarX: https://steamcommunity.com/sharedfiles/filedetails/?id=2566138789 | fórum; **mod não oficial** |
| S41 | Steam, guia de tuning do CarX: https://steamcommunity.com/sharedfiles/filedetails/?id=1375657514 | fórum (fraca) |
| S42 | Bandai Namco, Wangan 3DX, dress-up: https://bandainamco-am.co.jp/am/english/aa/wanganmaxi3dx/system/dressup.php | ofic |
| S43 | Bandai Namco, Wangan 3DX+, dress-up: https://bandainamco-am.co.jp/am/english/aa/wanganmaxi3dxplus/system/dressup.php | ofic |
| S44 | Wiki do Wangan Midnight Maximum Tune INFINITY: https://galaga-heroverse.fandom.com/wiki/Wangan_Midnight_Maximum_Tune_INFINITY | fã (fraca) |
| S45 | Create-A-Ride: https://www.seeles.ai/games/casual/create-a-ride-car-customization-game | análogo, fora dos 17 |
| S46 | 41shots, Livery Editor: https://41shots.cc/livery/ | análogo, ferramenta web |
| S86 | Fandom Midnight Club, Body Shop: https://midnightclub.fandom.com/wiki/Body_Shop ; https://midnightclub.fandom.com/wiki/Vehicle_Modification ; páginas por carro | fã (busca); orientada ao Midnight Club 3, usada só para "1 a 4 por carro" no MCLA |

### 4.2 Mundo real

| # | Fonte | Qualidade e nota |
| --- | --- | --- |
| S47 | Wikipedia, carros com portas fora do padrão: https://en.wikipedia.org/wiki/List_of_cars_with_non-standard_door_designs | enc |
| S48 | Guias de porta: https://cartreatments.com/types-of-car-doors/ ; https://carbuzz.com/butterfly-gullwing-doors-differences/ ; https://grokipedia.com/page/Car_door | imp e loja (fraca) |
| S49 | Wikipedia, Wing mirror: https://en.wikipedia.org/wiki/Wing_mirror | enc |
| S50 | Wikipedia, Wheel sizing: https://en.wikipedia.org/wiki/Wheel_sizing | enc |
| S51 | Wikipedia, Spoiler (car): https://en.wikipedia.org/wiki/Spoiler_(car) | enc; fonte das eras de rabo de pato e bandeja |
| S52 | Wikipedia, Hood scoop: https://en.wikipedia.org/wiki/Hood_scoop | enc |
| S53 | Occam's Racers, regras de aerodinâmica: https://occamsracers.com/2022/06/13/aero-rules-but-omg-the-fecking-rules/ | fã (blog técnico) |
| S54 | getgridready, guia de ponteiras: https://getgridready.com/exhaust-tips-guide/ | loja |
| S55 | Wikipedia, Dashboard: https://en.wikipedia.org/wiki/Dashboard | enc |
| S56 | Wikipedia, Gear stick: https://en.wikipedia.org/wiki/Gear_stick | enc |
| S57 | Wikipedia, Center console: https://en.wikipedia.org/wiki/Center_console_(automobile) | enc |
| S58 | Wikipedia, Bucket seat: https://en.wikipedia.org/wiki/Bucket_seat | enc |
| S59 | 6061works, monobloco, 2 e 3 peças: https://6061works.com/blogs/wheel-guides/monoblock-vs-2-piece-vs-3-piece-wheels-guide ; https://flexiforgewheel.com/ ; https://onyxforgedwheels.com/ | loja |
| S60 | Calchrome, tipos de roda: https://calchrome.com/wheel-type-guide/ | loja |
| S61 | Three-piece, drag radial: https://www.threepiece.us/blog/drag-radial-fitment-basics/ | loja |
| S62 | 4wheelparts, AT, MT e RT: https://www.4wheelparts.com/articles/all-terrain-vs-mud-terrain-vs-rt-tires | loja |
| S63 | Santa Ana Wheel, marcações do pneu: https://www.santaanawheel.com/blog/how-to-read-tire-sidewall-markings/ | loja |
| S64 | Wikipedia, Whitewall tire: https://en.wikipedia.org/wiki/Whitewall_tire | enc |
| S65 | CJ Pony Parts, spoilers, asas e splitters: https://www.cjponyparts.com/resources/mustang-spoilers-wings-splitters | loja |
| S66 | Torque Tuning, asa traseira, perfis e gurney: https://www.torquetuningcds.com/post/rear-wing-aerodynamics-types-aerofoil-profiles-drs-and-gurney-flaps-explained | loja |
| S67 | APR, asa pescoço de cisne: https://shop.aprperformance.com/products/universal-fitment-gt-250-71-swan-neck-wing-w-pedestals | loja |
| S68 | Voltex, asas GT: https://voltexracing.com/gt-wings/ | loja |
| S69 | Jegs: https://www.jegs.com/ | loja; catálogo de peças e medidas |
| S70 | Demon Tweeks: https://www.demon-tweeks.com/ ; Racetech: https://www.racetech.com/ | loja |
| S71 | UNECE, Regulamento 46: https://unece.org/sites/default/files/2024-02/R046r7e(1).pdf | norma; **não lida**; não citada |
| S72 | Chalmers, tese: https://publications.lib.chalmers.se/records/fulltext/143193.pdf | acadêmica (fraca para este uso) |
| S73 | Modmonster, guia de kit largo: https://www.modmonster.com/blog/widebody-fender-flares-overfender-guide | loja (fraca; 403) |
| S74 | Guias de encaixe: https://www.thewheelcalculator.com/fitment-guide ; https://aiwheeltech.com/guides/concave-alloy-wheels/ | loja (fraca) |
| S75 | Antena de teto tipo barbatana: https://www.caraudiosecurity.com/products/dab-fm-and-am-vehicle-roof-mount-shark-fin-aerial-antenna | loja (fraca) |
| S76 | Bancos e cintos: https://images.carid.com/omp/pdf/racingseats-size-chart-comparison.pdf ; https://www.fia.com/sites/default/files/fia_standard_guidelines_-_seats.pdf ; https://api.fia.com/sites/default/files/8853-2016_safety_harnesses_2.pdf ; https://www.fia.com/sites/default/files/253_2020_chap_8_wmsc_2020.10.09.pdf | norma e loja |
| S77 | Diâmetros de volante: https://www.fordification.com/forum/viewtopic.php?t=52968 ; https://www.yinggene.com/help/size-guide ; https://www.fanatec.com/eu/en/explorer/products/steering-wheel/evolution-of-f1-steering-wheels-from-1950-to-today/ | fórum e loja |
| S78 | Documentos internos: `docs/research/motor-chassi-interior/interior.md`, `docs/research/dossie-pesquisa.md`, `docs/research/customizacao-externa/README.md` | interno; fonte de FH5 (3.000 vinis), difusor de 40 mm e saída lateral de 45 graus |
| S79 | SlashGear, entradas de ar no capô: https://www.slashgear.com/1833962/cars-hood-scoops-function/ | imp |
| S80 | miata.net, adaptadores de retrovisor: https://www.miata.net/ | loja e fórum (fraca) |
| S81 | eBay, asa pescoço de cisne: https://www.ebay.com/b/Rear-Spoilers-Wings-for-GT/33638/bn_72171396 | loja (fraca) |
| S82 | eBay, retrovisor de para-lama: https://www.ebay.com/ | loja (fraca) |
| S83 | Wikipedia, Hubcap: https://en.wikipedia.org/wiki/Hubcap | enc |
| S84 | Speedway Motors, roda fundida e forjada: https://www.speedwaymotors.com/the-toolbox/types-of-wheels-cast-vs-forged-wheels/134051 | loja; consultada, não citada |
| S85 | viztunr, kit largo: https://viztunr.com/blog/wide-body-kit | loja (fraca) |

Notas:

- **S1 a S86 são os números usados nos quatro outros arquivos.** O S87 não existe.
- Nomes de marca em URLs e títulos de fontes são só a referência. Nenhum id ou rótulo do catálogo usa marca.
- Fonte de loja serve como ordem de grandeza. A página pode mudar de preço, de medida ou sair do ar.
- Todo texto de página foi tratado como dado. Citações literais são curtas e atribuídas; o resto é paráfrase.
- Nenhuma imagem foi baixada. Nenhum dado do projeto foi enviado em busca ou requisição.
