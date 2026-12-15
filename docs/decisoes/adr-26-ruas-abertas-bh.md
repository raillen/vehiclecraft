# ADR-26 — Dirigir nas ruas abertas do centro de Belo Horizonte, a partir do levantamento da PBH

- **Status:** provisória (14/12/2026). Há testes em `tests/play.test.ts` e uma volta no Chrome headless com SwiftShader. Falta o mantenedor dirigir em GPU real.
- **Data:** 14/12/2026
- **Substitui:** a pista do [ADR-18](adr-18-modo-dirigir.md) (§2 e o adendo de 13/12). A física, a câmera e o HUD do ADR-18, do [ADR-21](adr-21-fisica-por-carro.md) e do [ADR-24](adr-24-freia-e-vira.md) continuam valendo.
- **Revisar se:** a área crescer além de ~1 km de lado, a calçada precisar de degrau na física, entrarem faixas pintadas e semáforos, ou a licença do BHMap não for CC-BY.

## Contexto

O mantenedor pediu para dirigir nas ruas de Belo Horizonte, sem circuito fechado, incluindo as transversais. Pediu também para começar com um pedaço pequeno do centro e ir ampliando.

Um primeiro traçado pelo OpenStreetMap esbarrou em três problemas:

- o OSM dá só a linha central das ruas;
- a largura e as esquinas precisavam ser inventadas;
- os prédios mais altos não tinham altura.

A Prefeitura publica no BHMap (WFS, Prodabel) o que falta: meio-fio, quadras, canteiros centrais, prédios com altura medida por LiDAR e curvas de nível de 1 m.

## Decisão

1. **Área:** um quadrado de 700 m de lado centrado na Praça Sete (−19,91916, −43,93868). X aponta para o leste, Z para o sul, com projeção equirretangular (`scripts/bh-geodata.ts`).
2. **Fonte:** as camadas do BHMap, baixadas por `scripts/fetch-bh-streets.ts` para `docs/research/pista-bh/pbh/`:
   - `MEIO_FIO_QUADRA`: 52 linhas de meio-fio;
   - `CANTEIRO_CENTRAL`: 24 canteiros;
   - `EDIFICACAO`: 646 prédios;
   - `CURVA_NIVEL_SEGMENTADA_1M`: 1.173 curvas;
   - `QUADRA_CTM`, `POSTE` e `SINALIZACAO_SEMAFORICA`: guardadas para os próximos passos.

   Do OSM (`streets.json`) só se usa o sentido único da Av. Afonso Pena, para escolher a largada. `scripts/generate-track.ts` gera `track-layout.ts` e `track-buildings.ts`. O jogo não acessa a rede.
3. **Superfície por união, não par-ímpar:** dentro de algum canteiro é grama; senão, dentro de algum anel de meio-fio é calçada; o resto é asfalto. Na regra par-ímpar entre anéis, uma praça dentro do meio-fio de um parque virava um buraco de rua.
4. **Meio-fio aberto:** a linha que sai do quadrado pelas duas pontas é fechada pela corda entre elas. Qualquer outra linha aberta é descartada: só um trecho de 4,7 m caiu.
5. **Paredes:** a borda do quadrado e o contorno de cada prédio, 647 anéis. A calçada não é parede: o carro pode subir nela.
6. **Índice de anéis com caixa envolvente** (`ring-index.ts`): a colisão e o teste de ponto descartam primeiro os anéis cuja caixa não chega perto do carro e só então olham os segmentos próximos.
7. **Relevo das curvas de nível:**
   - a altura de cada ponto mistura o nível da curva mais próxima com o nível vizinho, pesando pela distância;
   - a grade tem 8 m de passo e passa por duas médias móveis de 2 células;
   - as alturas ficam relativas ao chão da largada.

   O desnível dá 31 m. A rampa do asfalto chega a ~18 %, perto do real.
8. **Prédios:**
   - a altura vem do LiDAR (`buildingHeightOf`, provisória: moda do telhado menos o terreno, mínimo de 3 m);
   - o topo é medido a partir do canto mais baixo do contorno, como o levantamento mede;
   - as paredes vestem fachadas por kit (adendo, item 9); os telhados seguem lisos e tingidos.
9. **Cena** (`track-scene.ts`):
   - o asfalto é o próprio terreno, numa grade de 2 m;
   - cada quadra vira uma tampa de calçada e cada canteiro uma tampa de grama, a 0,15 m do chão;
   - as tampas são trianguladas e divididas até a aresta ficar abaixo de 4 m, para seguir o relevo;
   - a face do meio-fio fecha a borda das tampas.
10. **Removidos:**
    - barreiras, zebras, grade de largada e o cenário GLB de autódromo (`track-scenery.ts`, `public/trackside/`);
    - a superfície `curb`, que não existe mais na rua. A textura `curb` continua no baker.

    As lombadas continuam como dado, sem nenhuma na rua. Postes e árvores voltam a partir de `POSTE` e do FloraGen.

## Consequências

- **Perde-se:** o circuito fechado, a grade de largada e a noção de volta. O cronômetro de volta do ROADMAP precisa de outro formato, como pontos de passagem.
- **Atalho — calçada sem degrau:** a física não tem o degrau da calçada, então as rodas afundam 0,15 m visualmente quando o carro sobe nela. Trocar quando o degrau couber na suspensão sem explodir a 100 km/h.
- **Atalho — meio-fio cortado na borda:** onde a caixa corta uma quadra, o meio-fio fica cortado. Três prédios a mais de 310 m da Praça Sete leem como rua; o teste aceita isso só nessa faixa.
- **Atalho — frestas nas tampas:** a divisão das tampas deixa junções em T entre triângulos vizinhos. As frestas são de milímetros neste relevo. Soldar as arestas se aparecerem.
- **Licença:** CC-BY segundo o portal de dados da PBH, ainda **a confirmar** (dados.pbh.gov.br respondeu 502). A atribuição está em [THIRD_PARTY_NOTICES](../../THIRD_PARTY_NOTICES.md).

## Evidência (14/12/2026)

- `npm test`: 1147 testes, 1145 passam, 0 falham, 2 `todo` que já existiam. Testes novos:
  - a largada fica a mais de 3 m de qualquer parede;
  - o ponto dentro de cada meio-fio não é asfalto, e o de cada canteiro é grama;
  - 400 s de teclas aleatórias nunca saem do quadrado nem entram num prédio;
  - nenhuma rampa do asfalto passa de 20 %;
  - o deslize na parede usa um corredor plano.
- `npm run build` limpo.
- Chrome headless com SwiftShader: da largada na Afonso Pena, o carro chega a 133 km/h em 18 s, com calçadas, canteiro, prédios e relevo na tela e o console sem erros.

## Adendo — 14/12/2026 (sessão seguinte)

Decisões do mantenedor nesta sessão: continuar os próximos passos aqui, fechar as ruas na borda do mapa, não deixar o carro subir na calçada e gerar imagens de fachada no Google Flow com um subagente Claude Sonnet 5.5 (esforço alto).

1. **Barreiras de rua:** toda rua que sai do quadrado é fechada meia quadra antes da borda. `TRACK_STREET_BARRIERS` (em `track.ts`) amostra as quatro bordas, acha os vãos de asfalto e caminha pelo eixo de cada rua até 50 m dentro do quadrado (`TRACK_STREET_BARRIER_INSET_METERS`; as ruas diagonais entortam, por isso a caminhada em vez de um deslocamento reto). São 16 barreiras. Na cena (`track-scene.ts`) cada uma é uma fileira de cavaletes listrados (textura procedural em canvas) e cones, instanciada; a colisão usa o mesmo segmento.
2. **Calçada e canteiro são paredes** (substitui o §5, "a calçada não é parede", e o atalho "calçada sem degrau"): `TRACK_WALLS` passa a incluir `TRACK_CURBS` e `TRACK_MEDIANS`. O carro fica na rua; `surfaceAt` e seus fatores continuam valendo como dado. Trocar quando um degrau de meio-fio for modelado na suspensão ou quando houver área dirigível sobre a calçada.
3. **Postes e semáforos da PBH:** `POSTE` (309 dentro do quadrado) e `SINALIZACAO_SEMAFORICA` (26) viraram `TRACK_STREET_LIGHT_POINTS` e `TRACK_TRAFFIC_LIGHT_POINTS` no gerador. A cena (`street-scenery.ts`) instancia o GLB `prop-street-light` do PropCraft nos postes e levanta sinais procedurais instanciados (poste, braço, cabeça e três lâmpadas) voltados para o centro.
4. **Árvores de rua PBR com LOD:** substituindo os GLBs cartoon-cozy restaurados no início do adendo (jatobá/carvalho low-poly, removidos a pedido do mantenedor), a cena usa os pacotes multi-LOD do FloraGen em estilo `faceted` ("PBR Estúdio"): ipê-amarelo e jacarandá (ornamentais floridos) com LOD 0/1/2 (cerca de 160 mil/35 mil/11 mil triângulos) em `public/trackside/ipe/` e `public/trackside/jacaranda/`, gerados em 14/12/2026 pelo `buildTreeMultiLodBundleZip` do FloraGen com texturas PBR 512 (albedo, normal, oclusão) via browser; manifesto e receita de cada espécie acompanham os GLBs. Cada árvore é um `THREE.LOD` com os três níveis compartilhando geometrias e materiais, trocando nas distâncias dos thresholds do manifesto (0,45/0,18 da altura da tela a 55° ≈ 16 m/40 m para a árvore nominal de 7,5 m). A colocação segue determinística: canteiros a cada 18 m e calçadas a cada 16 m, recuadas 3 m do meio-fio, fora de prédios e postes; as espécies alternam por árvore.
5. **Faixas pintadas:** `TRACK_LANE_MARKINGS` (657 dashes de 3 m em ciclos de 12 m) saem dos eixos do OpenStreetMap no gerador — vias com 2+ faixas (ou `primary`/`secondary` sem `lanes`; links de rampa ficam de fora) — recortados ao asfalto da PBH (fora de meio-fios, canteiros e prédios). É uma aproximação: o eixo do OSM é o centro da via ou da mão, não o separador de cada faixa.
6. **Altura dos prédios** (substitui o provisório do §8): o ponto médio entre a moda do telhado e o retorno mais alto do LiDAR, com fallback moda → máximo → 3 m e mínimo de 3 m. Medido nos 646 prédios: a diferença moda↔máximo tem mediana de 4,6 m (p90 de 35,7 m); a moda sozinha achata torres escalonadas, e o máximo sozinho conta caixa-d'água e antena como andar.
7. **Fachadas geradas:** doze texturas albedo em `public/facades/` (Google Flow/Nano Banana 3, conta do mantenedor, geradas por subagente Claude Sonnet 5.5 em 14/12/2026): o primeiro lote (4 fachadas-kit) e o segundo lote (4 prédios comuns e 4 lojas, sem remoção de fundo do Flow — algumas trazem céu no topo e calçada na base). Todas só por texto — nenhuma imagem de referência foi baixada ou enviada. Foram integradas no item 9.
8. **Evidência do adendo:** `npm test` com 1151 testes, 1149 passam, 0 falham, 2 `todo`; `npm run build` limpo; Chrome headless com SwiftShader dirigindo sem erros no console (117 km/h na volta curta, parando na quina do meio-fio sem subi-la) e inspeção visual de barreiras, postes, árvores PBR com LOD, faixas e das 12 fachadas sobre a cena real (`buildTrackScene`) em página temporária, removida depois. Segue faltando o mantenedor dirigir em GPU real.
9. **Fachadas nas paredes dos prédios (14/12/2026):** cada prédio veste um dos doze kits de `src/model/play/facade-kits.ts` (dados puros: arquivo, largura real da imagem, faixa de altura e bandas térreo / andar repetível / cornija em V da imagem, medidas a olho em réguas sobre cada imagem).
   - **Escolha do kit:** entre os kits cuja faixa de altura contém o prédio, o `id % quantidade` decide; sem kit na faixa (muito baixo ou muito alto), valem os de faixa mais próxima. Mesmo prédio, mesmo kit.
   - **Fatiamento:** `sliceFacadeWall` corta a parede em térreo + N andares + cornija. N é a altura livre dividida pela altura natural do andar (arredondado; a altura do andar se ajusta para a parede terminar em linha de laje). Kit sem andar repetível, ou parede baixa demais, estica térreo e cornija. Uma faixa de fundação (V constante) cobre os 0,6 m enterrados.
   - **Costura horizontal:** U corre pelo perímetro em metros divididos pela largura real do kit (`RepeatWrapping`), com fase própria por prédio (`id % 97`) para vizinhos do mesmo kit não casarem. Os kits **não** foram gerados para emendar: a emenda pode aparecer em paredes longas.
   - **Render:** `buildStreetBuildingsGeometry` devolve telhados (material de concreto) e uma geometria de parede por kit; `track-scene.ts` carrega `public/facades/web/<kit>.jpg` (1536×864, JPEG q85, 12 arquivos, ≈3,3 MB; gerados por `scripts/optimize-facades.py` a partir dos PNG 2720×1530 originais, que ficam como fonte). Material `MeshStandardMaterial` com mapa, rugosidade 0,9 e cor de vértice quase branca (0,88–1,0) — a cor vem da imagem. Sem normal/ORM: as fachadas são só albedo.
   - **Limites conhecidos:** algumas imagens trazem um pouco de céu ou calçada, cortados pelas bandas; kits largos (45–56 m por imagem) ficam com ≈28 px/m; as paredes de fundo e laterais usam a mesma fachada da frente; as bandas são estimativas e merecem ajuste visual em GPU real.
   - **Evidência:** `tests/facade-kits.test.ts` (8 testes: determinismo, faixa de altura, fallback, cobertura sem fresta, V dentro da imagem, andares crescem com a altura, esticamento sem andar); `npm run build` limpo; Chrome headless com SwiftShader dirigindo pela rua com as fachadas visíveis e as 12 imagens baixadas sem erro. `npm test`: 1159 testes, 1157 passam, 0 falham, 2 `todo` (powertrain, decisão do mantenedor).
10. **Correção visual da cidade (14/12/2026, a pedido do mantenedor: "muito horrível"):** flicker de textura, imagens cortadas, paredes sem profundidade, árvores mal encaixadas, sem luz/sombra nem céu e bordas do mapa visíveis. Causas encontradas e correções:
    - **Flicker:** a luz-chave do estúdio (`viewport.ts`) seguia o carro com um mapa de sombras de ±4,2 m — a grade de sombra rastejava sobre as fachadas perto do carro. Dirigindo, ela perde as sombras (`castShadow = false`), fica a 0,55 de intensidade, e quem faz as sombras da cidade é um sol próprio (abaixo). As texturas de fachada ganharam mipmaps/filtro explícitos.
    - **Bandas recalibradas** nas 12 imagens, agora com toda costura sobre linha de laje ou filete: o térreo do townhouse cortava os arcos das portas, o toldo do bar era fatiado ao meio, o supermercado mostrava calçada na base e o histórico cortava os arcos do térreo (a imagem nem mostra o térreo: os dois andares nobres viraram térreo + andar repetível e os arcos cortados ficaram fora). O townhouse virou kit sem andar repetível (estica, não repete meio de porta).
    - **Costura horizontal:** sai a fase por prédio (`id % 97`, que abria janelas no meio em toda quina); cada parede começa na borda esquerda da imagem, na escala real do kit. Uma emenda no meio de parede longa continua possível.
    - **Profundidade:** `street-buildings.ts` ganhou molduras em relevo — plinto (0,5 m × 0,10 m), filete a cada divisa de andar (0,16 m × 0,10 m) e cornija (0,5 m × 0,28 m), cada faixa com faces superior/inferior voltando à parede, uma geometria só com tinta por prédio. A primeira versão (clara, 0,15–0,35 m de projeção) virou barras flutuantes sobre as janelas na captura; a atual é cinza-médio e lê como linha de sombra.
    - **Sol e sombras:** `DirectionalLight` na cena da cidade (2048², caixa de ±110 m) cuja câmera segue o carro com alvo desviado para uma grade de 4 m (`TrackScene.followSun`, chamado pelo viewport a cada frame de direção), para os texels não nadarem com o carro.
    - **Céu:** domo em shader (gradiente horizonte→zênite + brilho solar) no grupo da cena, raio 1 100 m; a cor de fundo ao dirigir é a cor do horizonte do domo, para a neblina casar.
    - **Borda do mapa:** anel de prédios-caixa sem textura (instanciados, 18–65 m de altura) entre 395 m e 465 m de distância do centro, sobre um disco de chão 1 500 m a −18,5 m (atalho: o disco é plano e o terreno encosta nele com degrau na borda sul, −17 m a +14 m; trocar se o degrau aparecer em GPU real); a neblina ao dirigir encurta para 170–820 m e termina dentro do anel.
    - **Barreiras:** a caminhada do eixo da rua passou a passos de 5 m (antes 10 m) e, quando uma avenida diagonal entorta para além da busca, fecha no último ponto de asfalto encontrado (≥15 m de profundidade) em vez de ficar aberta; meios duplicados a menos de 14 m são descartados (várias saídas da mesma avenida convergiam para o mesmo cruzamento) — 17 barreiras.
    - **Árvores:** folga de prédio de 4 m → 6 m (a copa maior alcança ~5 m e atravessava a fachada), escala 0,80–1,05, ponto dentro de qualquer pegada é descartado (a folga sozinha não pegava quem caía fundo dentro de uma pegada grande) e árvore de canteiro só nasce sobre grama.
    - **Evidência:** `tests/facade-kits.test.ts` +1 teste (histórico empilha andares nobres, sem os arcos cortados); `tests/play.test.ts` — o teste das barreiras aceita o fechamento no último ponto de asfalto (ainda ≥ a linha do recuo e dentro do quadrado); `npx tsc --noEmit` e `npm run build` limpos; `npm test`: 1160 testes, 1158 passam, 0 falham, 2 `todo`. Capturas em Chrome headless + SwiftShader sobre a cena real (`buildTrackScene`, página temporária removida): rua com sol/sombras de árvores e prédios, céu e anel de fundo; fachada de perto com andares repetidos sem janela cortada e filetes como linha de sombra. **Não verificado:** GPU real (o equilíbrio sol × luzes de estúdio × ambiente foi ajustado sem o PMREM do viewport na página temporária), o degrau do disco externo, e o custo da cena — a captura contou ≈5,2 milhões de triângulos e 771 chamadas num frame parado (árvores em LOD0 perto da câmera dominam; já era assim antes desta correção).
