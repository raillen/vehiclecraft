# Módulo `lights` (v5)

**v5 (plano 3.2): gramática de farol e lanterna.** `lights.headlampWidthFrac` (0,5–1), `lights.headlampHeightMm` (0 = automático) e `lights.headlampCenterHeightMm` (0 = automático; norma 500–1200 mm) só podem **encolher e deslizar** o farol dentro do `LampSocket` que a fáscia oferece; um farol menor fica ancorado no canto do para-lama (borda externa) e na linha do capô (borda de cima), como em carros reais, e a grade ocupa o resto: a fáscia é quem valida (altura máxima entre para-choque e capô; o centro desliza só pela folga que sobra). `lights.taillampWidthFrac` (0,6–1,5) escala o teto da lanterna fixa em `rearTaillampMaxWidth`; lanternas maiores estreitam a tampa traseira e o vidro. DRL novos: `eyebrow` (filete inclinado acima do projetor), `four-point` (quatro pontos nos cantos) e `light-bar` (barra de ponta a ponta do farol). LED fino (`slim-led`) < 75 mm. Teste: `tests/lights-grammar.test.ts`.

**v5 (plano 3.2): barra de luz dianteira** (`lights.lightBarFront`, bool, padrão `false`). Filete contínuo de LED que cruza a frente de um farol ao outro, na linha do topo da fáscia logo abaixo do capô (Taycan, Ioniq, VW ID, Peugeot recentes). Desligada, nada muda (golden idêntico). Código: `src/generators/modules/lights-bar.ts` (+ ramos em `lights.ts`) · teste: `tests/light-bar.test.ts`.

- **Fronteira módulo × família.** A família oferece o *lugar*: um `LampSocket` de papel `light-bar`, `side: 'center'`, `id: 'lamp.bar.front'`, no plano de simetria, com `position` (centro da faixa), `normal` (para a frente, 0,02 de inclinação como os faróis), `maxWidth` (de uma borda externa de farol à outra) e `maxHeight` (28 mm: lente de 18 mm + 4 mm de moldura de cada lado + folga). Só existe com a barra ligada e permitida (`CarLayout.lightBarFront`) e com espaço (a grade fica com ≥ 5 cm; senão `CAR_LIGHT_BAR_NO_ROOM`, aviso). O módulo constrói a barra sem conhecer a família: `lampOpenings(context, socket, sockets)` e `buildLights` recebem **todos** os soquetes e medem o vão entre os faróis que ele mesmo vai montar.
- **Comprimento.** Vai da borda interna de um farol à do outro, 2 cm de pele livre antes de cada contorno (as duas aberturas nunca se fundem): `planLightBar(socket, bordasInternas)` pega a borda mais próxima do centro de cada farol (já com `lights.headlampShape` e `lights.headlampWidthFrac`), então faróis mais estreitos dão barra mais longa. Barra com menos de 12 cm no total, ou socket baixo demais para 8 mm de lente + molduras: não há barra.
- **Encaixe (ADR-12).** Embutida e conforme: a abertura (estádio da lente + 4 mm) corta `body.lower`, `body.front-face`, capô, vedações e cofre como a dos faróis; a **lente** é uma lâmina em estádio assentada 2 mm sob a pele, amostrada coluna a coluna (a cada 5 cm no LOD0, 10–12 cm nos demais) com três linhas de altura e pontas arredondadas, então acompanha a curvatura do nariz **em planta** (frentes abauladas, faróis estreitos) **e em perfil**; o alojamento (`buildConformalHousing`, o mesmo dos faróis) fecha a abertura até uma placa 3 cm atrás da lente. O emissor é uma lâmina 7 mm sob a pele (5 mm atrás da lente).
- **Luz.** O emissor entra no canal `drl` (`lights.emitter.drl`, junto da assinatura de DRL dos faróis, se houver): origem no próprio centro, escala 0 apaga, sem pivô; apaga com o farol baixo como o DRL dos faróis nos clipes `lights_*`.
- **A grade cede.** `computeFascia` põe o topo da barra na linha do topo dos faróis e baixa `grilleTopY` para 8 mm abaixo da zona da barra; a grade desce e encolhe (descontando o que a moldura da grade avança além da caixa: 10 mm, 28 mm na dupla esportiva); a grade vertical clássica aceita 4 cm de altura interna (10 cm sem barra) e o emblema da dupla esportiva encolhe e fica entre as tomadas. Placa e entrada de ar não se mexem.
- **Disponibilidade.** Indisponível (chave desligada e com `unavailableHint` em português na ficha da chave) com farol escamoteável (`popup`: o bico guarda os faróis num bolsão na mesma fáscia) e com as frentes `aero-formula` e `vintage-brass` (decisão de estilo: a geometria sai bem nelas, mas nenhum carro de fórmula ou de latão usou faixa de LED frontal; mudar é uma constante, `LIGHT_BAR_NOSES`). Mecanismo: `BoolParameterDefinition.availableWhen/unavailableHint` (como as opções de `part`), `ParameterOverride.toggleAvailability` (a família só restringe), erro `PARAM_TOGGLE_UNAVAILABLE` na validação, interruptor desabilitado com o motivo no painel e acoplamento em `normalizeCarParameters` (a barra se desliga quando o farol vira escamoteável ou a frente vira de fórmula/latão). Aleatório: `fixed` (nunca sorteada, como os parâmetros de encaixe).
- **Custo.** No hatch padrão: +366 / +272 / +214 triângulos no LOD0 / 1 / 2 (barra + recortes). Pior caso medido (5 carrocerias × 5 formatos de farol × 2 larguras × 3 LODs): 258 triângulos de folga (perua, faróis duplos, LOD2); entre os presets, `car.aventureiro` fica a 227 / 178 / 223 do limite com a barra ligada.
- **Detector.** `tests/light-bar.test.ts`: existe só ligada; extremos a 12–40 mm dos faróis (5 formatos × 3 larguras); lente rente e dentro do nariz nos 5 corpos × 3 LODs; profundidade segue a planta; amostragem exata de uma superfície sintética em planta e perfil; recorte limpo; nada do cofre entre lente e fundo; nenhuma peça de grade/placa/entrada de ar na vista frontal da barra (6 grades × 4 eras × 3 frentes); canal `drl`; disponibilidade; orçamento de todos os presets.

**v4 (v0.4): farol escamoteável de verdade.** Com `headlampShape = popup` e um `LampSocket.retract` (bolsão oferecido pela família no topo do bico), o farol vira um conjunto móvel (`src/generators/modules/lights-popup.ts`):

- **Bolsão:** `lampOpenings` devolve, além da fenda da fáscia, o contorno do bolsão no referencial do `RetractMount` (u = direita, v = frente ao longo da superfície, w = normal sem inclinação lateral); a família corta a lataria, o capô e o que estiver embaixo. Uma cuba escura (`lights.popup.pocket`, fixa) fecha o fundo.
- **Tampa:** a própria superfície amostrada pela sonda dentro do contorno − 4 mm, rente à lataria (normais da inclinação da superfície e UV em metros, para o desgaste da pintura continuar), com saia e face inferior. A caixa do pod pendurada embaixo também é na cor da carroceria; só a moldura do farol é escura (`lights.popup.bezel`).
- **Mecânica:** um pivô único `headlamps` (papel `headlamp-hinge`, eixo −x, dobradiça na borda traseira mais alta das tampas) abre os dois lados. O ângulo de abertura (36–80°) é o menor que deixa a lente vertical e ≥ 12 mm acima da lataria; fechada, a lente aponta para a frente e para baixo, dentro do bolsão. Emissores de farol baixo/alto viajam com o pivô como nós filhos com origem própria (contrato `NamedPivot`).
- **Animação:** clipe `headlamps_open`; `lights_low` e `lights_high` também levantam os faróis. O interruptor "Abrir Faróis escamoteáveis" aparece sozinho na aba Animação. Padrão: fechado.
- **Fáscia:** a fenda fixa no para-choque leva seta (externa) e luz de posição (interna, se houver DRL).

Detector: `tests/popup.test.ts` (fechado rente, aberto vertical e livre, varredura da abertura sem atravessar a lataria, bolsão vazio, bico em cunha e arredondado).

**v3 (v0.4): lâmpadas embutidas.** Um `LampSocket` com `flush: true` recebe a lâmpada afundada: a pilha inteira recua 3,4 cm (a lente termina no plano do soquete) e a moldura vira um alojamento de 7 cm para dentro da carroceria; no farol embutido o fundo visível é o refletor cromado. A família abre a carroceria com `lampOpenings(context, socket)` (contorno + 7 mm, no referencial do soquete) e o corte em prisma de `generators/shared/mesh-cut.ts`. Com `surface` (sonda da família), lente e alojamento são **conformes**: seguem a curvatura e fecham o vão até a borda do corte (ADR-12). Neblina continua sobreposta (o pop-up ganhou corte e mecânica na v4). Mudar o formato da lâmpada muda, por definição, só as cascas recortadas da família.

Código: `src/model/modules/lights.ts` · `src/generators/modules/lights.ts` · `src/generators/modules/lights-popup.ts`.

## Escopo

Faróis, lanternas e faróis de neblina sobre soquetes oferecidos pela família. Cada lâmpada = moldura (laje sobre a superfície) + núcleo emissor + lente translúcida. Fora do v1: setas separadas, luz de freio central (CHMSL), faixas de LED contínuas entre lanternas, luzes de navegação aeronáuticas (vermelho/verde/branco, previstas para `air.*`).

## Mudanças da v2 (ADR-09, ADR-11)

- Nova chave `lights.drlStyle` (nenhuma, faixa, anel).
- **Canais de luz** (`LightChannel`): `low-beam`, `high-beam`, `tail`, `brake`, `reverse`, `indicator-left/right`, `fog`, `drl`. Cada emissor tem a origem do nó no próprio centro e liga/desliga por escala (ADR-09).
- Setas, freio e ré existem como emissores próprios (antes fora do escopo).

## Referências

- Posição de faróis e lanternas é regulamentada (UN ECE R48 nos países que a adotam; FMVSS 108 nos EUA). **Hipótese a verificar no texto oficial** (o PDF da UNECE retornou 403 nesta sessão): farol baixo entre ~500 e 1200 mm do chão e próximo das bordas externas. A família hatch coloca o farol logo abaixo da borda do capô (~0,6–0,8 m), compatível com essa faixa.
- Cores: farol branco/âmbar claro, lanterna vermelha, neblina âmbar claro — prática comum de regulamentos de iluminação veicular.

## Schema (`lights.*`)

| Chave | Tipo | Opções / limites | Default | Random |
| --- | --- | --- | --- | --- |
| `lights.headlampShape` | part | round, rectangular, swept, slim-led, twin-round | rectangular | weighted |
| `lights.taillampShape` | part | vertical-strip, horizontal-bar, round, wraparound | vertical-strip | weighted |
| `lights.bezelFinish` | enum | black, chrome | black | weighted |
| `lights.fogLamps` | bool | — | false | weighted (0,35) |
| `lights.lightBarFront` | bool | — (indisponível com `popup`; a família restringe mais) | false | fixed |
| `lights.emissiveIntensity` | float | 0–1 | 0,35 | fixed |

## Socket consumido: `LampSocket`

`{ id, role: headlamp | taillamp | fog | light-bar, side: left | right | center, position, normal, up, maxWidth, maxHeight }`. A forma escolhida é dimensionada **dentro** de `maxWidth × maxHeight`; o módulo nunca sai do retângulo oferecido. Soquetes `fog` só são ocupados com `lights.fogLamps = true`; o `light-bar` (sempre `center`) só com `lights.lightBarFront = true` e faróis que deixem vão (ver acima).

## Geometria

Contornos convexos (`panel.ts`): elipse, retângulo arredondado, trapézio (o lado inclinado do `swept` vai para a borda externa do carro), faixa fina, dois círculos. Moldura = contorno + 12 mm, 18 mm de profundidade; emissor = 62% do contorno, 4 mm; lente = contorno, 10 mm, opacidade 0,5. Segmentos: `resolveSegments(24, 6)`.

## Materiais e peças

Peças agrupadas por papel: `lights.<role>.bezel` (`plastic-trim` com cor de acabamento ou `chrome`), `lights.<role>.emitter` (`lamp-emitter`, emissivo = `emissiveIntensity`, lanterna × 0,8), `lights.<role>.lens` (`lamp-lens`, vermelho na lanterna). Tags: `<role>`, `lamp`. Sem pivôs.

## Testes exigidos

Neblina ocupa soquete só quando ligada; trocar formatos de luz não altera rodas/vidros/carroceria; formas dentro dos limites (indireto, via ausência de erros de geometria nos presets).
