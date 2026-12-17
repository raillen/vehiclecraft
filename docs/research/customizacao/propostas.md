# Propostas de customização — Onda 01

Resposta primeiro:

- Hoje o estúdio tem **10 rodas, 5 para-choques (um só para frente e trás), 4 saias, 5 capôs, 6 aerofólios, 2 retrovisores, 3 bancos**. Não tem tipo de porta, volante, painel, console, câmbio nem editor de vinil. Faróis (6), grades (6), luz diurna (6), lanternas (12), acabamentos de pintura (7), maçanetas (2), frisos (5), proteções (3), teto solar (3) e acessórios de teto (1) já existem em parte: metas na tabela da seção 1.
- Os jogos pesquisados oferecem, por categoria, de 3 a 30 opções. O mínimo que propomos (tabela abaixo) fica na mediana ou acima dela.
- São **13 propostas**. Cada uma diz a camada do ADR-01, o parâmetro, o critério de aceite e a onda que consome. Metas de **vinil**: **500 camadas por carro e 80–100 por zona** (uma só grandeza; ver [matriz §4](matriz-jogos.md)).
- Onde não achei fonte, o número está marcado como **hipótese**. Fontes: ver [README.md](README.md) (lista [S#]).

Como ler: "hoje" foi contado no código (`src/model/families/ground/car/schema.ts` e `src/model/modules/*.ts`). "Meta" é o mínimo para a categoria ser dada como pronta. "Mediana" vem da coluna de justificativa. **Meta (hipótese)** = número que eu derivei da taxonomia de uma fonte e que nenhum jogo confirma. **Lacuna declarada** = não achei referência de contagem; a linha diz o motivo e o que tentei.

## 1. Metas numéricas por categoria

| Categoria | Hoje | Meta mínima | Justificativa (jogos pesquisados e mundo real) |
| --- | --- | --- | --- |
| Rodas (estilos de face) | 10 | **26** | Menor referência verificada: Wangan 3DX com 26 rodas [S42]; 3DX+ tem 32 [S43]; GT7 tem mais de 130 no jogo todo [S25]. Mediana das duas arcade = 29; meta = o piso (26). |
| Para-choque dianteiro | 5 (compartilhado) | **8** | Por carro: MW2005 5 kits [S4]; CarX (mods) 6–8 [S40]; Juiced 2 PS2 3 [S31]; Wangan 3 conjuntos [S42]. Mediana = 4; meta = teto observado (8), porque o estúdio não tem lista por carro. |
| Para-choque traseiro | 0 separados (5 compartilhados) | **8** | Mesma base. Separar dianteiro de traseiro é pré-requisito (P03). |
| Saias laterais | 4 | **6** | CarX (mods) 5–8 [S40]; MW2005 uma saia por kit, 5 kits [S4]. Mediana = 6. |
| Capôs (formas-base) | 5 | **12** | MW2005 tem cerca de 20 capôs, com cerca de 12 bases nomeadas e o resto variantes de carbono [S5]; UG2 tem 28 [S3]; CarX (mods) 6 [S40]; Wangan 3 [S42]. Mediana das quatro = 13; meta 12 porque carbono é acabamento, não forma. |
| Aerofólios | 6 | **12** | Taxonomia do mundo real tem 12 tipos (lábio, rabo de pato, rabo de baleia, bandeja, pedestal, asa GT, pescoço de cisne, multielemento, drift, fórmula, teto, ativo) [S51][S65][S66]. INFINITY tem 4 asas GT [S44]. Meta = 12 de 12; `active` fica de fora da meta de geometria fixa e entra só se P05 ganhar animação (hipótese), então a meta de formas é 11 + `none`. |
| Para-lamas e kit largo | 0 tipos (1 slider) | **4 tipos** | UG2 tem 4 kits largos [S3]; GT7 e FH5 oferecem kit largo só em alguns carros [S19][S27]. Tipos: nenhum, extensão moldada, sobrepara-lama aparafusado, kit largo moldado. |
| Retrovisores | 2 | **8** | Taxonomia real: haste de porta, aerodinâmico, de para-lama, bala, pescoço de cisne, haste de corrida, fórmula, caminhão [S49][S96][S98][S105]. Nenhum dos 17 jogos publica contagem (lacuna); meta vem do mundo real. Medidas de cada um: [mundo-real.md](mundo-real.md) §4 (páginas de produto exatas; o resto é hipótese). |
| Ponteiras de escapamento | 5 layouts, 1 formato | **5 layouts + 6 formatos** | Formatos reais: corte reto, corte diagonal 15–30°, borda enrolada, parede dupla [S54]; oval e retangular [S93][S94][S95]. UG2 e Heat têm categoria própria de escapamento, sem contagem [S1][S14]. |
| Pneus | 4 bandas + 1 faixa branca | **6 bandas + 3 flancos** | Bandas: rua, semi-slick, slick, drag radial, todo-terreno, lama [S61][S62]. Flancos: liso, faixa branca, letras brancas em relevo [S63][S64]. |
| Bancos | 3 | **6** | Real: banco corrido, concha, esportivo, concha de corrida fixa, concha alta com furos de cinto, banco de suspensão [S58]. Juiced 2 troca bancos [S30]; MCLA tem categoria de bancos [S32]. |
| Volantes | 0 escolhíveis | **6** | Real: 3 raios, 4 raios, aro fino de madeira (400–500 mm), fundo chato, competição com botões, yoke [S77][S78]. MCLA e Juiced 2 trocam volante [S30][S32]. |
| Painéis | 0 escolhíveis (5 por era, automático) | **6** | Real: plano madeira/cromo, acolchoado, analógico, digital 1980, LCD/TFT, cockpit virtual [S55]. |
| Consoles e câmbios | 0 | **3 consoles + 6 câmbios** | Câmbios reais: alavanca de piso, coluna, painel, seletor rotativo, botões, aletas no volante [S56]. Console: túnel completo, mínimo, braço central [S57] (hipótese: 3 variantes). |
| Tipos de porta | 0 | **8** | Convencional, suicida, asa de gaivota, tesoura, borboleta, diedro, deslizante, canopy — todos achados em [S47]. Falcon e swan ficam como extra. |
| Grade frontal | 6 | **8** (hipótese) | Guias de loja listam cerca de 9 tipos: tela ou perfurada, barras, colmeia, waffle, barra dupla, ripas de corrida, CNC, LED, tubular [S113] (página lida; tipos de perfurada, colmeia, barras e arame) e [S112] (403; só título e resumo de busca). Nenhum jogo publica contagem; o Heat só lista a categoria "grille" sem número [S15]. Meta 8 = 9 tipos menos LED (que é iluminação). Hoje: `slot`, `mesh`, `closed`, `bar`, `twin-kidney`, `vintage-vertical`. |
| Faróis (formas) | 6 | **8** (hipótese) | Histórico: farol selado redondo (1939–40), quádruplo de 5,75 pol. (1957), retangular selado (1974 em [S111]; 1975–1983 em [S110]: as fontes divergem em um ano), composto (1983–84), xenônio (1991), anel (2001), LED (2006) [S110][S111] (páginas lidas). Hoje 6 (`round`, `rectangular`, `swept`, `slim-led`, `twin-round`, `popup`); o `twin-round` (dois redondos por lado) já equivale ao sistema quádruplo de 1957, então não se cria `quad-round`. Faltam 2: `quad-rectangular` (165 mm, quatro por carro [S110]) e `composite-flush` (composto rente à carroceria, 1983–84 [S110][S111]) = 8. Nenhum jogo publica contagem [S15]. |
| Lanternas | 12 | **12 (manter)** | **Lacuna declarada.** Motivo: nenhum jogo publica contagem de lanternas e as páginas lidas só trazem história e métodos de projeto. [S120] dá 1993 para as primeiras lanternas de LED em carro de série; um resumo de busca da iteração 1 dava 1999 para a primeira toda em LED, sem confirmação em página (as fontes divergem). Métodos: guia de luz de borda e retroiluminada difusa [S119] (página lida). Sem número a derivar. Como já é a categoria com mais formas do estúdio (12), não proponho aumentar. |
| Luz diurna (DRL) | 6 (inclui `none`) | **8** (hipótese) | Estilos descritos: pontos em matriz, guia de luz, contorno em C ou L, faixa, sobrancelha, anel, barra; layouts novos: dividido, largura total, pixel [S118][S119] (páginas lidas). Intensidade: UE 400–1.200 cd e América do Norte 400–1.500 cd [S118]; [S120] dá até 7.000 cd nos EUA (as fontes divergem). Hoje: `none`, `strip`, `ring`, `eyebrow`, `four-point`, `light-bar`. Meta = 7 estilos + `none`: acrescenta `contour` e `bead-matrix`. |
| Acabamento de pintura | 7 | **8** | Heat tem 8 tipos de material (13 opções) e 3 acabamentos de camada [S15]; os nomes dos 8 não estão na página lida (lacuna). Hoje 7: `gloss`, `metallic`, `pearl`, `satin`, `matte`, `chrome`, `chameleon`. O oitavo é sugestão minha (`candy`, tinta de três camadas; hipótese). |
| Maçanetas | 2 (`pull`, `flush`) | **6** (hipótese) | Tipos de puxador: puxar para fora, de levantar, de botão, de aba, embutida que sai, sem maçaneta com abertura eletrônica [S109] (página lida). Nenhum jogo publica contagem. |
| Frisos laterais | 5 | **7** (hipótese) | Acabamentos: cromado, pintado na cor, borracha, preto fosco; medidas lidas: friso de fábrica 44,2×15,6 mm [S121], friso de porta 38,4×10,9 mm [S123], fitas universais de 6, 12, 40 e 50 mm [S122] (lojas, fracas); a página de [S116] devolveu 404 e saiu. Outros acabamentos (cor da carroceria, borracha preta) são hipótese. Hoje 5 (`era-default`, `none`, `chrome-spear`, `black-rub`, `sport-blade`). Acrescenta `body-color` e `chrome-thin`. |
| Proteções (cladding) | 3 (`none`, `rocker`, `full`) | **5** (hipótese) | Proteções de fora de estrada listadas em [S115] (página lida): protetor de soleira (rock slider), protetor de cárter, câmbio e caixa de transferência (skid plate), protetor de tanque e de diferencial, para-choque reforçado e bull bar; materiais aço, alumínio (30–40 % mais leve) e plástico UHMW; sem números de espessura. Acrescenta `rock-slider` e `skid-plate`. Nenhum jogo publica contagem. |
| Teto solar | 3 (`none`, `sliding`, `panoramic`) | **6** (hipótese) | Tipos: pop-up, inclinar e deslizar, embutido, montado por cima, panorâmico, mais variantes de tecido ou solar [S107] (página lida); [S108] devolveu 403 (só resumo de busca). Meta = 5 tipos + `none`; acrescenta `pop-up`, `tilt-and-slide`, `top-mount`. Deflector de teto solar: **lacuna** (nenhuma das fontes lidas traz medida; [S107] cita o deflector só como parte do teto de montagem superior). |
| Acessórios de teto | 1 (`car.roofRails`) | **6** (hipótese) | Categorias: barras longitudinais, barras transversais (aero ou quadradas), rack plataforma, caixa de teto, suporte de esqui, barraca de teto [S114] (página lida); antena chicote e antena barbatana [S117] (página lida; sem altura). Hoje não existe antena. Nenhum jogo publica contagem. |
| Vinil: camadas (limite por carro) | 0 (1 enum) | **500 por carro; 80–100 por zona** | Uma só grandeza: limite de camadas por carro, total. Medianas de 12 jogos: **125** (todos), **250** (sem 3DX e 3DX+) e **500** (editores de 200 camadas ou mais). Meta = 500: é o valor do Unbound [S17] e do CarX Street [S90 busca] e o total que `customizacao-externa/editor-vinil.md` recomenda. Por zona 80–100: Heat 80 [S15]. Os limites de 1.000 a 3.000 do Forza e do GT são **por parte ou por pintura**, não por carro, e não entram na mediana. Tabela e decisões em [matriz §4](matriz-jogos.md). A meta é decisão do mantenedor e só sobe depois de medir o bake (P12). |
| Vinil: recursos | 0 | **8** | Camadas, grupos, espelho em um clique, máscara, texto, formas, importar SVG/PNG, projeção por zona. Detalhe por jogo na [matriz](matriz-jogos.md). |

Regra de leitura: meta é **mínimo**, não teto. Mais opções só entram se cada uma passar no critério de aceite da proposta.

## 2. Propostas

Convenções:

- Toda escolha de parte é `type: 'part'` e aparece como grade de cards com miniatura (ADR do projeto).
- Toda opção vira comando em `src/agent/commands.ts`, com teste de sucesso e de erro.
- Mudar geometria sobe o `generatorVersion` da família e, se o módulo mudou, a versão do módulo (regra do AGENTS.md).
- IDs e rótulos são genéricos. Nenhuma marca de peça.

### P01 — Retrovisores variados (onda 02)

- **Camada:** família `car.*`. Hoje `car.mirrors` (bool) e `car.mirrorStyle` (2 valores) já são `car.*`.
- **Parâmetros:**
  - `car.mirrorStyle` de 2 para 8 valores: `classic-box`, `aero-capsule`, `fender-round`, `bullet`, `swan-neck`, `racing-stalk`, `formula-pod`, `truck-arm`.
  - novo `car.mirrorMount`: `door`, `fender`, `a-pillar`. Fonte do contexto histórico: [S49].
  - novo `car.mirrorFold` (slider 0–100 %, dobrado = espelho junto à porta). Hipótese: pose dobrada por inferência; fold existe desde os anos 2000 [S49].
  - mantém `mirrorYawDegrees`, `mirrorShiftForwardMm`, `mirrorShiftUpMm` (ADR-19).
- **Medidas-guia** (ver [mundo-real.md](mundo-real.md) §4; todas de página de produto, lidas por resumo de busca): haste de corrida com vidro 110×50 mm [S98][S100][S101] (115×50 mm em outro modelo [S99]); bala com vidro de 3,5 pol. (89 mm) e base de 3,75×1 pol. [S96]; vidro de espelho de porta de sedã de 95–116 × 171–179 mm [S102][S103][S104]; de para-lama, caixa de 5 pol. de altura e vidro de 4,25 pol. [S105]. **Hipótese** (sem página de produto lida): pescoço de cisne, fórmula e braço de caminhão.
- **Critério de aceite:** (1) cada estilo tem teste de limites dentro da faixa do `catalogo.json`; (2) todo estilo respeita yaw/forward/up do ADR-19; (3) o espelho do lado esquerdo é espelhado exatamente do direito (teste de simetria); (4) a caixa de limites do retrovisor não passa de **250 mm** além da largura do carro (valor de tese [S72], fraco: **hipótese**; é só aviso didático, e o teste mede a caixa de limites do espelho contra a meia-largura do carro mais 250 mm). A regra legal de tamanho do vidro (R46) **não** vira validação: ver seção 5.
- **Combinações sem sentido:** `fender` em carro `modern` sem porta recuada gera aviso; `truck-arm` em `hatch` gera aviso (hipótese).

### P02 — Aberturas: capô, trava e pinos (onda 03)

- **Camada:** família `car.*`.
- **Parâmetros:** `car.hoodLatch` (`none`, `hood-pins`, `strap`, `bonnet-clips`; hipótese sobre os nomes, pino de capô existe no GT7 [S27]); `car.hoodPinCount` (2 ou 4; hipótese).
- **Critério de aceite:** o capô, a tampa traseira e as portas saem do mesmo desenho de recorte (ADR-12); abrir/fechar não deixa vão visível na pose fechada (teste de sobreposição de caixas). Se a ficha da família não definir a folga de painel, registrar a lacuna na ficha antes. Teste: cada abertura tem pivô nomeado na origem.
- **Nota:** o desenho das aberturas unificadas é a própria Onda 03. Este item só garante que travas e pinos entram no mesmo mecanismo.

### P03 — Para-choque dianteiro e traseiro separados (onda 04)

- **Camada:** família `car.*`.
- **Parâmetros:** troca `car.bumperStyle` por `car.frontBumperStyle` e `car.rearBumperStyle`, 8 valores cada. Sugestão: `body-color`, `black-plastic`, `chrome`, `vintage-bar`, `sport-lip`, `splitter-canards`, `track-aggressive`, `rally-skid-plate` (os 4 últimos são formas novas; nomes genéricos).
- **Extras opcionais (itens próprios):** `car.frontLipLengthMm` (0–76 mm; 3 pol. da classe "Enthusiast" de um regulamento de clube [S53]; vira só aviso), `car.canardCount` (0, 2, 4; até 4 por regra [S53]), `car.rearDiffuserStyle` (sem, rampa, aletas). Aletas já existem em `buildDiffuserStrakes`.
- **Migração:** `migrateRecipe` leva o valor antigo de `bumperStyle` para os dois novos (`tuner-splitter` → `splitter-canards` na frente e `sport-lip` atrás; hipótese de mapeamento, registrar no ADR).
- **Critério de aceite:** (1) receita antiga carrega e produz a mesma silhueta frontal; (2) projeção do lábio frontal ≤ 76 mm no preset `street` do estúdio (valor da classe Enthusiast de [S53]; a classe "Street" do regulamento admite mais, então 76 mm é a escolha conservadora); (3) 8 + 8 estilos passam no teste de exportação GLB; (4) determinismo: mesma seed, mesma malha.

### P04 — Saias laterais (onda 04)

- **Camada:** família `car.*`.
- **Parâmetros:** `car.sideSkirtStyle` de 4 para 6: acrescenta `sill-lip` (lábio sob a soleira, 10–40 mm, hipótese) e `running-board` (estribo, 100–160 mm, hipótese). Hoje: `none`, `sport-blade`, `tuner-vented`, `wide-aero`.
- **Critério de aceite:** (1) folga ao solo da saia ≥ 76 mm no preset de rua (limite SCCA [S53]); (2) saia nunca fica abaixo do ângulo de rampa `car.rampAngleDegrees` (teste geométrico); (3) estribo só em `suv` e `pickup` (regra de disponibilidade por `bodyStyle`).

### P05 — Aerofólios (onda 04)

- **Camada:** família `car.*`.
- **Parâmetros:** `car.spoiler` de 6 para 12 valores: mantém `none`, `roof-lip`, `ducktail`, `wing`, `gt-wing`, `formula-wing`; acrescenta `whale-tail`, `tea-tray`, `pedestal`, `swan-neck`, `multi-element`, `drift-wing`. Novos sliders: `car.wingHeightMm`, `car.wingAngleDegrees` (0–15°, hipótese vinda de guia de loja [S66][S67]) e `car.wingEndplateStyle` (`none`, `small`, `large`).
- **Fonte dos tipos:** [S51] (rabo de pato 1973, rabo de baleia 1973–75, bandeja ~1978), [S65] (lábio, rabo de pato, pedestal, asa GT, pescoço de cisne), [S67] (pescoço de cisne com apoios), [S68] (asas GT).
- **Critério de aceite:** (1) asa não excede a largura do carro com chapas (regra [S53]: largura da asa ≤ largura da carroceria); (2) no preset `street`, a asa não passa da altura do teto; só chapas laterais e pescoços de cisne podem subir até 76 mm acima da linha do teto (classe Enthusiast de [S53]). Em hatch o limite sobe para 254 mm (Enthusiast, 10 pol.) ou 356 mm (classe Street, 14 pol.); na classe Limited vale 254 mm, ou 457 mm em hatch [S53]. O teste mede a caixa de limites da asa contra a altura do teto do preset; (3) cada tipo tem pivô nomeado `spoiler.*` na origem.
- **Combinação sem sentido:** `whale-tail` e `tea-tray` só em eras `sixties`–`eighties` (datas em [S51]); `drift-wing` só em eras `nineties`+ (hipótese).

### P06 — Para-lamas e kit largo (onda 04)

- **Camada:** família `car.*`; a revalidação de rodas usa o módulo `wheels` por **override que estreita** (ADR-01).
- **Parâmetros:** `car.fenderFlareStyle` (`none`, `molded-extension`, `bolt-on-overfender`, `riveted-overfender`, `molded-widebody`); `car.frontFlareMm` e `car.rearFlareMm` separados (hoje `car.archFlareMeters` é um só). Faixa-guia: 20–50 mm por lado para sobrepara-lama [S73]; kit largo completo 40–80 mm por lado [S73] (fonte fraca, loja).
- **Critério de aceite:** (1) trocar o kit largo revalida `wheels.offsetEtMm` e `wheels.tireWidthMm` (roda nunca fica para dentro do arco: fórmula de saliência = largura × 25,4 / 2 − ET [S74]); (2) frente e traseira podem ter larguras diferentes; (3) rebites têm contagem e posição determinísticas.
- **Referência de comportamento:** no GT7 o kit largo não é reversível e não vale para todo carro [S27]; no FH5 só alguns carros têm kit largo [S19].

### P07 — Rodas (onda 04)

- **Camada:** módulo `wheels.*` (hoje `wheels.rimStyle` tem 10 valores). Bump de versão do módulo e de `generatorVersion` das famílias consumidoras.
- **Parâmetros:**
  - `wheels.rimStyle` de 10 para 26: acrescenta 16 desenhos de face fixos: `three-spoke`, `four-spoke`, `y-spoke`, `star-spoke`, `double-spoke`, `five-double-spoke`, `split-double-spoke`, `directional-spoke`, `cross-spoke`, `slotted-spoke`, `coarse-mesh`, `ring-lattice`, `rally-steel`, `full-wheel-cover`, `aero-disc`, `solid-disc`. Estilos com número de raios variável continuam usando `wheels.spokeCount`.
  - **Fonte das categorias de face:** [S92] (guia de estilos de roda: raio, raio dividido, multirraio, malha, favo, turbina, disco fechado). Contagens que a fonte dá: 5 a 7 raios largos; raio dividido com 10 a 14 janelas; multirraio com 10 a 20 raios finos; malha com dezenas de janelas [S92]. A fonte [S60] só classifica a **construção** (monobloco, 2 e 3 peças) e **não** serve para desenho de face. Os nomes `three-spoke`, `four-spoke`, `y-spoke`, `star-spoke`, `cross-spoke`, `slotted-spoke`, `ring-lattice` e `rally-steel`, e a geometria exata de cada desenho, são **hipótese** (ver `catalogo.json`).
  - novo `wheels.construction`: `monoblock`, `two-piece`, `three-piece` (parafusos visíveis no lábio; 2 peças com centro parafusado ou soldado, 3 peças com rebites) [S59][S60].
  - novo `wheels.rimWidthJ` (6–12 J; hipótese de faixa vinda de guias de loja [S74]).
  - **Profundidade da face: não criar `wheels.faceProfile`.** O parâmetro `wheels.rimDepth` já existe em `src/model/modules/wheel-set.ts` (float de 0 a 1, passo 0,05, padrão 0,35; 0 = face plana, 1 = muito côncavo). A proposta passa a **reusar** esse parâmetro e só dar nomes às faixas: plana 0–0,20, côncava 0,25–0,60, muito côncava 0,65–1,00 (faixas = hipótese; a dependência de largura e offset vem de [S74]). No catálogo, `existsToday` das faces usa `wheels.rimDepth=<faixa>`.
- **Critério de aceite:** (1) diâmetro externo do conjunto roda+pneu bate com a fórmula `aro + 2 × (largura × perfil / 100) / 25,4` (conferido em [S61]: 325/50R15 = 27,8 pol.); (2) contagem de estilos ≥ 26; (3) cada estilo exporta GLB dentro do orçamento por LOD; (4) `wheels.rimDepth` acima de 0,60 só é aceito se `rimWidthJ` e `offsetEtMm` permitirem: um override que **estreita** o máximo de `rimDepth` conforme essas duas grandezas (o limite exato é hipótese e fica no ADR do módulo); (5) receita antiga com `rimDepth` carrega sem migração.

### P08 — Pneus (onda 04)

- **Camada:** módulo `wheels.*`.
- **Parâmetros:** `wheels.treadPattern` de 4 para 6 (acrescenta `drag-radial` e `mud-terrain`); novo `wheels.sidewallMarking`: `plain`, `white-stripe`, `raised-white-letters` (o `whitewall` atual migra para `white-stripe`); novo `wheels.fitment`: `normal`, `stretched` (largura do pneu menor que a do aro; guia: dentro de 1–2 pol. [S74]).
- **Medidas:** pneu de arrancada 40–60 de perfil [S61]; todo-terreno 65–75 [S62]; vazio da banda de lama 35–45 % contra 15–25 % do todo-terreno [S62]. Marcações brancas (faixa branca, letras brancas em relevo) tiveram origem histórica própria [S64]; tratá-las como **só estética** é uma **hipótese de design** minha: [S63] explica o código de medidas do flanco e não fala de pneu de faixa branca.
- **Critério de aceite:** (1) altura do flanco = largura × perfil/100 (conta própria: 225 × 45/100 = 101,25 mm; o exemplo de [S63] é outro: 225 mm de largura com perfil 60 dá 135 mm); (2) `stretched` sempre mantém largura do pneu ≥ largura do aro − 2 pol. (regra [S74]); (3) migração de `whitewall`.

### P09 — Escapamento (onda 04)

- **Camada:** módulo `powertrain.*` (hoje `exhaustLayout` com 5 valores e `exhaustTipDiameterMm`).
- **Parâmetros:** novo `powertrain.exhaustTipShape` (`round`, `slant-cut`, `rolled-edge`, `double-wall` [S54]; `oval` e `rectangular` [S93][S94][S95]); novo `powertrain.exhaustTipFinish` (`polished`, `burnt`) [S54]; ângulo do corte diagonal 15–30° [S54].
- **Critério de aceite:** (1) diâmetro de saída respeita o par entrada→saída de [S54] (ex.: 2,25–2,5 pol. de entrada gera 3–4 pol. de saída); para `oval` e `rectangular`, a abertura segue exemplos de fabricante: entrada de 2,25 pol. com abertura oval de 3,5×2,75 pol., entrada de 2,5 pol. com oval de 4,25×3,5 pol. e retangular de 6,69×3 pol. [S94] (resumo de busca), e entrada de 3 pol. com oval de 5,5×3,5 pol. [S95]; (2) quádrupla usa 4 pol. no máximo no preset de rua (hipótese, base [S54]); (3) **silhueta distinta, medida:** para cada formato o teste calcula a razão largura/altura da caixa de limites da ponta e a espessura de parede; `round` ≈ 1,0; `oval` entre 1,2 e 1,6; `rectangular` ≥ 2,0 (faixas = hipótese a partir dos exemplos acima); dois formatos nunca diferem menos de 10 % ao mesmo tempo na razão e na espessura (limite de 10 % = hipótese).

### P10 — Interior selecionável (onda 05)

- **Camada:** novo **módulo `cockpit`** (já proposto em `docs/research/catalogo-pecas/ANALISE.md` §3.5) mais `seating.*` existente.
- **Parâmetros:**
  - `seating.frontStyle` de 3 para 6: banco corrido, concha, esportivo, concha de corrida fixa, concha alta com furos de cinto, suspensão [S58].
  - `cockpit.steeringWheelStyle` (6): `three-spoke`, `four-spoke`, `thin-wood-rim`, `flat-bottom`, `competition`, `yoke`; diâmetros-guia: moderno 350–395 mm, esportivo compacto 340–350, alta performance 292–330 [S77].
  - `cockpit.dashboardStyle` (6, mais `auto` por era): plano madeira/cromo, acolchoado, analógico, digital anos 80, LCD/TFT, cockpit virtual [S55].
  - `cockpit.shifterStyle` (6): alavanca de piso, coluna, painel, rotativo, botões, aletas [S56].
  - `cockpit.consoleStyle` (3): túnel completo, mínimo, braço central [S57].
  - **Lacunas do interior preenchidas** (parâmetros já propostos com fonte em [`motor-chassi-interior/interior.md`](../motor-chassi-interior/interior.md) §5 e §8; aqui só entram como itens do catálogo e do critério):
    - gaiola de proteção `cockpit.rollCage` (`none`, `half`, `full`): tubo de 45×2,5 mm ou 50×2,0 mm na barra principal e nas laterais, 38×2,5 ou 40×2,0 nas demais [FIA Anexo J art. 253, via interior.md];
    - cinto como peça `cockpit.harness` (`none`, `4-point`, `5-point`, `6-point`): fita de 50±5 mm ou 75±5 mm [FIA 8853-2016, via interior.md]; exige banco de competição;
    - pedais `cockpit.pedalSet` (dois ou três pedais): **distância entre freio e acelerador 50–100 mm** (JSME 2010) e **AHP→BOF 203 mm** (SAE J4003), ambos lidos no dossiê interno via interior.md §4 [S78]; largura e curso do pedal ficam como lacuna. Forro de teto com costura capitonê (`seating.upholsteryStitch`): **sem dimensão com fonte**; faixas marcadas como hipótese no catálogo (categoria `upholstery-stitching`);
    - instrumentos extras (mostradores redondos analógicos de óleo, temperatura e pressão): conjunto de 2 a 4 em hipótese (categoria `extra-gauges`); o desenho vem de interior.md §2; sem medida com fonte (lacuna);
    - elétrico além do piso plano: tela única central, console flutuante e ausência de túnel [interior.md §2 e §6]; entra como a variante `floating-flat-floor` de `consoles`; sem número com fonte (altura do console em hipótese).
- **Questão aberta para ADR:** como o cockpit sabe se o carro é elétrico (piso plano) sem importar o `powertrain`? Resposta provável: a composição em `composeVehicleSchema` passa um valor derivado. Registrar.
- **Nomes divergentes com interior.md:** lá o volante é `cockpit.steeringWheelShape` e o painel `cockpit.dashStyle`; aqui `steeringWheelStyle` e `dashboardStyle`. A Onda 05 decide um só nome ao escrever o ADR do módulo `cockpit` (ver seção 5).
- **Critério de aceite:** (1) painel `auto` reproduz o desenho por era de hoje (teste de regressão); (2) o volante respeita o diâmetro da faixa do `catalogo.json`; (3) cada peça do interior entra no corte (cutaway) da Onda 05; (4) `cockpit.harness` diferente de `none` só é aceito com banco de competição (override que estreita); (5) `cockpit.rollCage` varre tubos com os diâmetros acima e o teste mede o diâmetro externo (45 ou 50 mm) e a parede (2,0 ou 2,5 mm) da barra principal.

### P11 — Tipos de porta (onda 06)

- **Camada:** família `car.*` (`car.doorType`), com pivôs nomeados. Um módulo só se outra família precisar (hipótese). **Exige ADR** para o contrato de pivôs e animação de abertura.
- **Valores:** `conventional`, `suicide`, `gull-wing`, `scissor`, `butterfly`, `dihedral`, `sliding`, `canopy` (8). Extras: `falcon-wing`, `swan` [S47].
- **Eixos de dobradiça** (fonte [S47] salvo indicação): suicida — borda traseira, abre para trás; asa de gaivota — borda superior do teto, eixo horizontal; tesoura — dobradiça fixa na frente, gira para cima em eixo horizontal perpendicular ao comprimento; borboleta — eixo diagonal na coluna A, sobe e abre para fora; diedro — tesoura que também se afasta; deslizante — trilho; canopy — teto e para-brisa sobem juntos.
- **Tipos sem fonte lida:** soleira descendente, concha e telescópica: ver o que foi tentado em [mundo-real.md](mundo-real.md) §5.
- **Ângulos de abertura:** só fonte secundária (tesoura 90–130°, borboleta 70–85° [S48], fraca); marcar como **hipótese**.
- **Critério de aceite:** (1) cada tipo tem pivô nomeado na origem do nó; (2) pose aberta não atravessa o solo nem o teto (teste geométrico); (3) a abertura recorta o vidro e o painel pelo mesmo caminho (Onda 03); (4) `doorCount` continua valendo.

### P12 — Editor de vinil (onda 07)

- **Camada:** `base.*` (toda família é pintável). Hoje só existe `base.wrapPattern` (enum).
- **Parâmetros:** o schema **não tem tipo de lista** (`ParameterKind` = float, int, enum, bool, color, part). Camadas precisam de um **ADR de "valor estruturado"** antes do código. Escopo mínimo: lista de camadas com forma, cor, posição, escala, rotação, espelho, grupo, zona-alvo (capô, teto, lados, para-choques, aerofólio).
- **Limites-guia (uma só grandeza: camadas por carro):** meta de **500 por carro e 80–100 por zona** (Heat 80 por seção [S15]; Unbound 500 [S17]; mesmas medianas e tabela em [matriz §4](matriz-jogos.md)). Os 3.000 por parte do Forza Horizon 5 [S88] e os valores por zona do Forza Motorsport 2023 [S22] **não são comparáveis** (são por parte ou por pintura; os de FM 2023 são valor de jogo anterior) e ficam só como contexto.
- **Recursos mínimos (8):** camadas, grupos, espelho em um clique (no Forza não existe um clique, só atalhos [S23]), máscara, texto, formas, importar SVG/PNG (o GT7 aceita SVG de até 15 KB [S28][S89]), projeção por zona.
- **Validação de borda (entrada `unknown`, validada antes de entrar no modelo):**
  - **SVG:** lista de permissão de elementos (`svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `polygon`, `polyline`, `line`); rejeita `script`, `foreignObject`, `use`, `image`, folha de estilo externa e atributos `on*`; DTD e entidades desligados; nenhuma referência externa (`href` só interno); até 15 KB (GT7 [S28][S89] e `customizacao-externa/editor-vinil.md`); sem gradiente, sem bitmap embutido, texto convertido em curvas; até 200 caminhos (hipótese).
  - **PNG:** confere a assinatura de 8 bytes, checa o tamanho do arquivo **antes** de decodificar, até 1024×1024 px e 512 KB (limites = hipótese).
  - **Determinismo:** o vinil entra na receita pelo hash do conteúdo já limpo (`hashStringFnv1a` existe em `src/core/random`), rasterização em CPU e cache por hash.
  - **Aviso de direitos autorais** quando o usuário importa imagem; o estúdio não faz a verificação.
- **Critério de aceite:** (1) a receita guarda o vinil e recarrega idêntico; (2) o bake (ADR-02) leva o vinil para a textura do GLB; (3) **limite medido, não suposto:** o tempo de bake é medido com 100, 250 e 500 camadas e o limite adotado é o maior que cabe no orçamento de bake do ADR (o orçamento ainda não existe: o ADR de valor estruturado o define; até lá, 500 é só a meta de pesquisa); (3b) **cada regra de borda tem um teste com fixture maliciosa** (SVG com `script`, com `foreignObject`, com entidade externa, com `use`, com 16 KB; PNG com assinatura errada e PNG acima de 1024 px) e o teste espera recusa com `message` e `hint` em português; (4) espelho lado a lado gera simetria exata.

### P13 — Padrões de interface (todas as ondas de UI)

Nenhum dos 17 jogos tem fonte de que usa câmera automática, antes/depois ou aleatório por categoria. Os itens abaixo são **hipóteses de design**, não cópia de jogo.

| Padrão | Proposta | Camada | Critério de aceite |
| --- | --- | --- | --- |
| Câmera vai para a peça | Ao abrir uma categoria, a câmera enquadra os limites das partes dela (`boundsForParts` já existe em `src/core/part-bounds.ts`) | UI cliente de comando `camera.focusCategory` (novo) | Teste de estado final, sem medir tempo: depois do comando, a caixa de limites da categoria ocupa entre 60 % e 90 % da largura ou da altura da área visível (faixa = hipótese) e fica inteira dentro dela; a animação usa passo fixo e duração configurável (padrão 400 ms, hipótese), então o teste olha o enquadramento final e não o relógio. |
| Antes e depois | Botão que alterna a receita atual e a anterior à última mudança | comando `recipe.compare` (novo) | Teste: segurar mostra a versão anterior; soltar volta; histórico de desfazer intacto. |
| Aleatório por categoria | Dado ao lado do título da categoria chama `recipe.randomize` com `group` (o comando já aceita `group` e `owner`) | comando existente | Teste: só os parâmetros da categoria mudam; mesma seed, mesmo resultado. |
| Prévia ao vivo | Passar o mouse num card aplica a opção sem confirmar | comando `recipe.preview` (novo) | Teste: sair do card restaura a receita; nenhum item entra no histórico. |

## 3. Ordem sugerida

1. P01 (onda 02).
2. P02 (onda 03).
3. P03 a P09 (onda 04), nesta ordem: P03, P04, P05, P06, P07, P08, P09. P07 mexe no módulo `wheels`, então vem depois de P06 (revalidação de rodas).
4. P10 (onda 05).
5. P11 (onda 06).
6. P12 (onda 07). Precisa do ADR de valor estruturado antes.
7. P13 em paralelo, em qualquer onda de UI.

## 4. Riscos e lacunas

- Meta de rodas, para-choques e capôs usa a contagem **global** dos jogos, não por carro. É uma aproximação (cada carro do estúdio é só um conjunto de parâmetros).
- Faixas de altura de coifa, estribo, rabo de pato e lábio sob a soleira são **hipótese**.
- Contagem de FH4, FH5 por carro e contagens de opções de Heat e Unbound: sem fonte confirmada (ver matriz). O limite de camadas por carro de Juiced 2 (50) e de CarX Street (500) vem de páginas lidas por resumo de busca ou de uma notícia.
- As metas novas de grade, faróis, luz diurna, maçanetas, frisos, proteções, teto solar e acessórios de teto (seção 1) são **hipóteses de taxonomia**, derivadas de guias de loja e de enciclopédia. Páginas lidas por inteiro nesta iteração: S107, S109, S110, S111, S113, S114, S115, S117, S118, S119, S120 (primeiros 100.000 caracteres). Só resumo de busca (medida lida no resultado da busca, página não aberta): S121, S122 e S123; só resumo de busca porque a página deu 403: S108 e S112; 404, não usada: S116. Servem para dimensionar o trabalho, não como medida de mercado.
- Fontes de lojas (APR, CJ Pony Parts, eBay) podem mudar; usar como ordem de grandeza.
- Fandom e Forza Support retornaram erro direto; li por resumo de busca. Marquei como "via busca".

## 5. Reconciliação com `customizacao-externa/`

A pasta [`docs/research/customizacao-externa/`](../customizacao-externa/) não foi editada. Pontos conferidos:

- **Vinil, em acordo:** Unbound com cerca de 500 no lançamento, Heat com 80 por seção, FH3 e FH5 com 3.000, GT Sport com 1.000 por pintura, NFS 2015 com 300 camadas, recomendação de 80–100 por zona e 500 no total. Tudo isso confere com [matriz §4](matriz-jogos.md).
- **Vinil, divergência a corrigir lá:** `editor-vinil.md` soma as áreas do GT Sport em 300/150/50/100/150 = 750 e fala em 1.000 por pintura sem explicar a diferença. Aqui o GT Sport fica como limite por pintura, sem número por carro (não entra na mediana).
- **Retrovisores, nomes:** esta proposta usa `car.mirrorMount` e `car.mirrorFold`; `retrovisores.md` usa `car.mirrorAttach` e `car.mirrorFolded`, e acrescenta `car.mirrorGlassWidthMm` (90–200), `car.mirrorGlassHeightMm` (45–120), `car.mirrorStalkLengthMm` (30–210) e `car.mirrorIndicator`. A Onda 02 decide os nomes; este dossiê não impõe.
- **Retrovisores, tamanho de vidro:** `retrovisores.md` traz o R46 (retângulo de 40 mm de altura, segmento b de 70 mm, circular até 150 mm, vidro dentro de 120×200 mm; todos de resumo de busca [S71]). Os vidros de sedã achados aqui (95–116 × 171–179 mm [S102][S103][S104]) cabem dentro de 120×200 mm, o que é coerente com o limite da fonte externa; o vidro de corrida de 110×50 mm [S98] é um mínimo plausível. Nenhum dos dois é regra de validação.
- **Ponteiras:** `powertrain.exhaustTipShape` (aqui) e a lista de formatos de `customizacao-externa/` não entram em conflito.
- **Motor visual:** o bloco, o cabeçote, as polias e os coletores por `powertrain.engineLayout` são da **Onda 08** (`docs/gauntlet/BACKLOG.md`, "Motor e parte de baixo"; pesquisa em [`motor-chassi-interior/README.md`](../motor-chassi-interior/README.md)). Este dossiê não cobre o motor; o item de interior (P10) cruza com a Onda 08 em piso plano de elétrico e túnel central.
