# Técnicas para caber no orçamento (J01 · §3)

Onda J01 · 16/12/2026 · Pesquisador. Número sem fonte está marcado **hipótese**. Regra GPL (ADR-36): nenhuma tabela, constante ou código de projeto GPL; só técnicas públicas descritas em palavras.

## Resposta curta

- Draw call é custo de **CPU**. Em GL 4.1 não há multi-draw indirect nem SSBO (exigem GL 4.3). O caminho do preset baixo é **fundir geometria por material** e usar atlas de textura, não "GPU-driven".
- Os carros atuais têm **115–156 primitivas e 53–59 materiais** (medido). Fundir por material já ajuda; unir materiais por atlas é o que leva a um número pequeno.
- LOD sem salto: a técnica documentada é **cross-fade por dithering**, com o mesmo padrão nas passadas de profundidade, cor e sombra. Custa desenhar dois LODs na zona de transição.
- Iluminação assada: o bake de mapas no GLB **já existe** (ADR-02/16). AO/lightmap de **pista** é hipótese de trabalho; o material `lit-textured` hoje só exige `uv0`.
- Não foi achado nenhum post-mortem de GDC com orçamento numérico de corrida. Os números de triângulos vêm de exemplos de modders e de fontes secundárias, com o grau de confiança marcado.

## 1. Custo de um draw call

| Fonte | Medida | Leitura |
|---|---|---|
| NVIDIA, "Batching for the masses… One glCall to draw them all", S. Gateau, SIGGRAPH 2013 (BOF Khronos). PDF: <https://www.khronos.org/assets/uploads/developers/library/2013-siggraph-opengl-bof/Batch-and-Cull-in-OpenGL-BOF_SIGGRAPH-2013.pdf>. Texto via `pdftotext -layout`, linhas 85–96 | Cena CAD com 99 000 partes, 3,8 Mtri, 700 geometrias, 128 materiais, 2 000 objetos; Quadro K5000 (Kepler) + i7. **VBO bind + draw por parte: > 38 ms de CPU** (≈ 0,38 µs por draw). Bind por geometria: > 14 ms. Com batching de materiais e matrizes: < 3 ms. Com culling por oclusão: 1,8 ms | Melhor caso: driver de estação de trabalho, estado simples. Serve de **piso** (0,38 µs), não de estimativa |
| Khronos, "Approaching Zero Driver Overhead", C. Everitt, GDC mar/2014 (<https://www.khronos.org/assets/uploads/developers/library/2014-gdc/Khronos-OpenGL-Efficiency-GDC-Mar14.pdf>) | Texto: "driver overhead == cost" e "Doesn't scale with high scene complexity". Lista UBO (GL 3.1), texture arrays (GL 3.0), buffer storage (GL 4.4), multi-draw indirect (GL 4.3), SSBO (GL 4.3), bindless | O PDF lido não traz números de draw call. Dessas técnicas, **só UBO e texture arrays existem no GL 4.1** |
| Resumos de busca, sem página aberta (blogs gerais) | 1–10 µs por draw simples; 10–50 µs ou mais com troca de shader e textura; 5 000 draws ≈ 8–10 ms | **Fraca**; não é citável como prova |

**Hipótese H3 (usada em `ORCAMENTO.md`):** 5 µs de CPU por draw no perfil mínimo. A faixa vai de 0,38 µs (piso medido da NVIDIA) a 10 µs (fontes fracas). Esse número é o que mais move o orçamento de draw calls; a J00 deve medir a taxa real (`cpu_ms.render_submissao` ÷ `draw_calls`).

## 2. Fusão por material e atlas

### 2.1 O que o Filament já faz e o que não faz

| Recurso | Fonte |
|---|---|
| Funde `RenderPrimitive`s **idênticas** no backend | RELEASE_NOTES 1.23.2 (<https://github.com/google/filament/blob/main/RELEASE_NOTES.md>) |
| Instâncias manuais de uma renderable (1 a 32 767; o material precisa do parâmetro `instanced`) | `inc/filament/RenderableManager.h:627` |
| Instâncias com buffer (limite de `getMaxAutomaticInstances`, 64 na maioria das plataformas) | `RenderableManager.h:653`, `Engine.h:839` |
| Instanciação automática | `Engine.h:949`; RELEASE_NOTES 1.25.1 |
| Menos nós separados = menos draw calls; fundir geometria estática antes de exportar | guia de performance do SceneView para Filament (<https://github.com/sceneview/sceneview/blob/main/docs/docs/performance.md>; fonte de terceiros) |
| glTF: concatenar índices para fundir draws; malhas com skinning **não** fundem | Khronos glTF, issue #1278 (<https://github.com/KhronosGroup/glTF/issues/1278>; lida via busca) |

O Filament **não** une draws de mesh diferentes por conta própria: fundir geometria é trabalho do gerador ou do exportador.

### 2.2 O que os carros do jogo têm (medido)

Dados completos em `filament-hardware-fraco.md` §7.1. Resumo:

| Carro | Primitivas (= meshes) | Materiais | Imagens PNG | Triângulos |
|---|---|---|---|---|
| Opala | 115 | 53 | 126 (12 de 4×4) | 50 474 |
| Popular clássico | 119 | 53 | 126 (12 de 4×4) | 47 487 |
| Evo sedan | 156 | 59 | 133 (22 de 4×4) | 64 199 |

Cálculos abertos:

- Fundir primitivas por **material** limita o carro a 53–59 draws por passada (uma por material). Com sombra, o carro soma ≈ 106–118 draws.
- As imagens de 4×4 px (12 a 22 por carro) são, **provavelmente**, cores sólidas (hipótese: só as dimensões foram lidas, não o conteúdo). Materiais só de cor podem ir para um atlas de paleta.
- As imagens de 256² (45–48) e de 128² (63–69) é que pesam em memória: ≈ 15,6–15,9 MB por carro em RGBA8 sem mips e ≈ 20,8–21,3 MB com mips (aritmética sobre as dimensões lidas).

**Hipótese de trabalho:** com atlas de textura e agrupamento por parâmetros de material (e sem clearcoat no preset baixo), o carro do jogador chega a **≤ 20 draws por passada**. Não foi testado. Rodas e outras peças animadas precisam de nós próprios e ficam fora da fusão.

Custo da fusão: perde-se o culling por peça (hipótese: bom senso, sem fonte). Para carros, que são pequenos na tela, o ganho em CPU compensa.

## 3. LOD sem pop

| Técnica | Como funciona | Custo | Fonte |
|---|---|---|---|
| Cross-fade por dithering em espaço de tela | Na zona de transição, os dois LODs são desenhados, cada um com um padrão que se complementa | Os dois LODs custam draws e triângulos durante a transição; divergência de warp na GPU | Manual do Unity (<https://docs.unity.cn/Manual/class-LODGroup.html>); Unreal "Dithered LOD Transition" por material, UE 4.11 (<https://couchlearn.com/fading-between-lods-in-unreal-engine-4/>); DigitalRune ("screen-door blend" pode ser caro nas transições; <https://digitalrune.github.io/DigitalRune-Documentation/html/b320aebd-46a0-45d8-8edb-0c717152a56b.htm>); blog NVIDIA de LOD estocástico (<https://developer.nvidia.com/blog/implementing-stochastic-lod-with-microsoft-dxr>) |
| Mesmo padrão nas passadas de profundidade, cor e sombra | Evita buracos ou halos entre passadas | — | `bozoslav/crabbyengine`, PR #100 "LOD groups with dithered crossfades" (fechado; Apache-2.0): <https://github.com/bozoslav/crabbyengine/pull/100>. A descrição do PR diz que a passada de profundidade, a principal e a de sombra aplicam o mesmo padrão (conferido na iteração 2). Nota de asset (LCFS): dithering pode criar artefatos na sombra |
| Histerese de distância (trocar de LOD em distâncias diferentes ao ir e voltar) | Evita oscilação | sem custo extra | **hipótese**; sem fonte nesta pesquisa |

Estado do projeto: o gerador produz 3 LODs que compartilham uma textura (ADR-02), mas **os GLB atuais não têm nós de LOD** e o jogo carrega só o LOD 0 (medido). O LOD só passa a existir no jogo depois de decidir como exportar e carregar os 3 níveis (lacuna para a J04/J06).

Aviso de custo: o cross-fade só vale quando a zona de transição é curta. No preset baixo, **trocar sem fade, em distância longa, onde o salto é < 1 px** (hipótese), é a opção mais barata.

## 4. AO e lightmap assados no GLB

| Item | Estado | Fonte |
|---|---|---|
| Materiais assados em CPU para mapas PNG dentro do GLB; limite de 256 px; ≈ 0,7 s para 50 materiais; os 3 LODs compartilham uma textura | **existe** | ADR-02 |
| Convenção PBR com cavidade e ferrugem assadas | **existe** | ADR-16 |
| AO ou lightmap de **pista** assado | **não consta** no ADR-02/16: é hipótese de trabalho | — |
| O material `lit-textured` exige só `position`, `tangents` e `uv0` | medido (`matinfo`); um lightmap pediria um segundo conjunto de UV e mudança no material | `game/build/materials/lit-textured.filamat` |
| Trackmania 2: lightmaps citados como "só sombras" | fórum, fraca | seção 3 de `referencias-visuais.md` |

`occlusionTexture` é parte do material base do glTF 2.0 (especificação Khronos; **não reaberta nesta onda**). Se o Filament usa a AO do glTF nos materiais do ubershader não foi verificado.

## 5. Impostores

| Fonte | Medida | Leitura |
|---|---|---|
| `Gondola-Bros-Entertainment/anima`, PR #190 (fechado; MIT): <https://github.com/Gondola-Bros-Entertainment/anima/pull/190> | 10 000 árvores: 24,2 M de índices e 21 ms de GPU como malhas; 48 K de índices e 1,0 ms como impostores | Ganho enorme. O ambiente das verificações do PR é macOS 26.6.2, Apple M2, MoltenVK 1.4.1, configuração Debug; a resolução dessa medição **não é informada** (outra medição do mesmo PR cita vistas 4K). Uma M2 não é GPU de 2014: a medição serve só como ordem de grandeza do ganho relativo, **não** como tempo na 750 Ti |
| Fórum Unity (HLOD + impostores octaédricos; <https://forum.unity.com/threads/hlod-streaming-octahedral-impostors-using-megacity-subscenes.673390/>) | textura de impostor: 2048 base + 1024 de normal/profundidade; ≈ 600 draws olhando a ilha inteira | Memória não é grátis: 2048² RGBA8 = 16 MB sem mips (aritmética própria) |
| vault80 (<https://vault80.com/blog/impostors-eight-quads/>) | um quad de palmeira ≈ 80 % vazio | Overdraw é o custo; os quads precisam de recorte |
| R. Brucks, impostores octaédricos (2018; post canônico não aberto) | técnica | — |

Uso no jogo: **cenário distante** (árvores, prédios) é candidato direto (hipótese). **Carros** como impostor é hipótese sem fonte e sem teste.

## 6. Orçamentos de corridas da época

Nenhum post-mortem de GDC com draw calls ou triângulos de corrida foi encontrado.

| Fonte | Valor | Confiança |
|---|---|---|
| Assetto Corsa, fluxo de modders (<https://assettocorsamods.net/threads/lods-what-is-the-best-approach/1065/>, usuário "luchian") | LOD A 125 k, B 20–25 k, C 10–12 k, D 2–3 k triângulos | **exemplo de modder, não limite oficial da Kunos** |
| Assetto Corsa, exemplo da comunidade (AccAkut, mesmo fórum) | LOD A 317 objetos ≈ 300 k tri; LOD B 114 objetos ≈ 85 k; LOD C 67 objetos ≈ 40 k | exemplo de modder |
| Gran Turismo 5 (citação de Yamauchi no NeoGAF, <https://www.neogaf.com/threads/df-gran-turismo-5-tech-analysis.414187/page-3>) | ≈ 500 000 polígonos por carro premium; GT3/GT4 ≈ 4 000 | número de modo foto, duvidoso; via busca (página deu 403) |
| Forza 3 "300–500 k" | sem fonte | descartado |
| Monza em Three.js (hobby): issue #2631 de `brycejmurrin/f1-game`, "Draft plan: measure TLX road culling and mesh efficiency improvements" (<https://github.com/brycejmurrin/f1-game/issues/2631>; licença NOASSERTION, só números usados) | 153–165 draws, 255 827–342 723 triângulos (capturas de Monza) | amador; contadores **amostrados** do renderer, incluindo passadas auxiliares; sem GPU nem tempo de quadro nessa linha; **só para ordem de grandeza**. **Onde os números estão hoje:** o corpo atual da issue (reescrito em 04/11/2026 16:13:50 UTC, 1 079 caracteres) **não os contém**; ele diz "The original body is in this issue's edit history". Os números aparecem nas quatro revisões anteriores do corpo (17/10/2026 06:45:37 UTC, duas vezes, 19/10/2026 20:03:57 UTC e 03/11/2026 09:10:54 UTC), lidas por `gh api graphql` (`issue(number: 2631) { userContentEdits }`, 16/12/2026); a frase citada é "The initial Monza captures recorded 153–165 draw calls and 255,827–342,723 triangles" (revisão de 03/11/2026). O endereço da issue **não** mostra mais esse texto fora do histórico de edição do GitHub |
| Blog genérico (tigerabrodi.blog) | 5–30 M de triângulos e 2 000–10 000 draws por quadro em desktop | fraca; não é corrida |

Leituras derivadas:

- Os carros do jogo em LOD 0 (47–64 k) ficam **abaixo** do LOD A do exemplo do Assetto Corsa (125 k) e **bem acima** do LOD C (10–12 k).
- Uma cena de ≈ 300 k triângulos e ≈ 160 draws em Three.js (Monza) mostra que um jogo amador publica contadores nessa ordem de grandeza (o preset baixo de `ORCAMENTO.md` tem ≤ 600 draws); a fonte **não traz GPU nem tempo de quadro**, então não prova viabilidade em WebGL e **não prova** que feche em 16,7 ms numa GTX 750 Ti.

## 7. Lacunas

| Lacuna | Quem fecha |
|---|---|
| µs por draw real no perfil mínimo (H3) | J00 |
| Conteúdo das imagens 4×4 (cor sólida?) | J04 |
| Efeito de atlas e fusão em `draw_calls` e `gpu_ms` | J04 |
| Estratégia de LOD no jogo e custo do cross-fade | J04/J06 |
| AO/lightmap da pista | J05 |
| Custo de impostores em carros | fora desta onda |
