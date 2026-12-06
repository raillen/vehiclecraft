# Módulo `lights` (v5)

**v5 (plano 3.2): gramática de farol e lanterna.** `lights.headlampWidthFrac` (0,5–1), `lights.headlampHeightMm` (0 = automático) e `lights.headlampCenterHeightMm` (0 = automático; norma 500–1200 mm) só podem **encolher e deslizar** o farol dentro do `LampSocket` que a fáscia oferece; um farol menor fica ancorado no canto do para-lama (borda externa) e na linha do capô (borda de cima), como em carros reais, e a grade ocupa o resto: a fáscia é quem valida (altura máxima entre para-choque e capô; o centro desliza só pela folga que sobra). `lights.taillampWidthFrac` (0,6–1,5) escala o teto da lanterna fixa em `rearTaillampMaxWidth`; lanternas maiores estreitam a tampa traseira e o vidro. DRL novos: `eyebrow` (filete inclinado acima do projetor), `four-point` (quatro pontos nos cantos) e `light-bar` (barra de ponta a ponta do farol). LED fino (`slim-led`) < 75 mm. Teste: `tests/lights-grammar.test.ts`. Pendente: `lightBarFront` (barra de ponta a ponta do carro).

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
| `lights.emissiveIntensity` | float | 0–1 | 0,35 | fixed |

## Socket consumido: `LampSocket`

`{ id, role: headlamp | taillamp | fog, side: left | right | center, position, normal, up, maxWidth, maxHeight }`. A forma escolhida é dimensionada **dentro** de `maxWidth × maxHeight`; o módulo nunca sai do retângulo oferecido. Soquetes `fog` só são ocupados com `lights.fogLamps = true`.

## Geometria

Contornos convexos (`panel.ts`): elipse, retângulo arredondado, trapézio (o lado inclinado do `swept` vai para a borda externa do carro), faixa fina, dois círculos. Moldura = contorno + 12 mm, 18 mm de profundidade; emissor = 62% do contorno, 4 mm; lente = contorno, 10 mm, opacidade 0,5. Segmentos: `resolveSegments(24, 6)`.

## Materiais e peças

Peças agrupadas por papel: `lights.<role>.bezel` (`plastic-trim` com cor de acabamento ou `chrome`), `lights.<role>.emitter` (`lamp-emitter`, emissivo = `emissiveIntensity`, lanterna × 0,8), `lights.<role>.lens` (`lamp-lens`, vermelho na lanterna). Tags: `<role>`, `lamp`. Sem pivôs.

## Testes exigidos

Neblina ocupa soquete só quando ligada; trocar formatos de luz não altera rodas/vidros/carroceria; formas dentro dos limites (indireto, via ausência de erros de geometria nos presets).
