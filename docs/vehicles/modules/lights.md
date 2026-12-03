# Módulo `lights` (v2)

Código: `src/model/modules/lights.ts` · `src/generators/modules/lights.ts`.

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
