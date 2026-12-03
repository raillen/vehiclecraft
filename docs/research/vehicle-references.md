# Pesquisa de referências — modelos de veículos, modularização e aleatoriedade

[Docs](../README.md) · [ground.car](../vehicles/families/ground.car.md) · [ADR-09](../decisoes/adr-09-animacao-pivos-luzes.md) · [ADR-10](../decisoes/adr-10-aleatoriedade-coerente.md) · [ADR-11](../decisoes/adr-11-estilos-portas-paineis.md)

Pesquisa feita em 03/12/2026 para a v0.2. Cada linha diz o que foi aproveitado. Nada foi copiado: as fontes inspiraram estrutura, nomes e faixas de medida.

## Geração procedural e partes articuladas

| Fonte | O que mostra | Uso no projeto |
| --- | --- | --- |
| [Infinigen-Articulated / arXiv 2505.10755](https://arxiv.org/html/2505.10755v3) | objetos procedurais com juntas nomeadas (tipo, eixo, limites) exportadas junto com a malha | pivô com `kind`, `axis`, `limits` e `parentPivotId`; peças presas a pivôs (ADR-09) |
| [CrashCar101 (WACV 2024)](https://openaccess.thecvf.com/content/WACV2024/papers/Parslov_CrashCar101_Procedural_Generation_for_Damage_Assessment_WACV_2024_paper.pdf) | carros procedurais divididos em partes semânticas (portas, capô, para-choques, faróis) | lista de partes por painel e rótulos estáveis por `partId` |
| [BeamNG — Part Randomizer](https://www.beamng.com/resources/crazy-contraptions-part-randomizer-remastered.20226/) | sortear partes sem regra cria combinações absurdas | sorteio em ordem com pesos e faixas condicionais (ADR-10) |

## Kits low poly com partes móveis

| Fonte | O que mostra | Uso no projeto |
| --- | --- | --- |
| [Low Poly Supercars (itch.io)](https://itch.io/t/7185556/low-poly-supercars-10-cars-with-opening-doors-interiors-and-a-drivable-godot-demo) | low poly com portas que abrem e interior simples | meta de qualidade: interior visível, portas com vidro |
| [Low poly 80s sedan (itch.io)](https://wolfstd21.itch.io/low-poly-80s-sedan-car) | sedã anos 80 com volumes retos e cromados | época `eighties` e preset cupê clássico |
| [Roadside Auto Repair PSX kit (itch.io)](https://mrkdev3d.itch.io/roadside-auto-repair-psx-kit) | kit PSX com lista de partes móveis por veículo | estilo `retro-ps1` e nomes de partes móveis |
| [Synty POLYGON Street Racer](https://syntystore.com/products/polygon-street-racer) | carros modulares com rodas, aerofólios e para-choques trocáveis | cards de parte por slot |
| [Unity — Low Poly Car "Tocus"](https://assetstore.unity.com/packages/3d/vehicles/land/3d-low-poly-car-for-games-tocus-101652/reviews) | carro low poly com portas/capô separados e pivôs | separação de painéis e pivôs na origem do nó |

## Proporções e carrocerias

| Fonte | Dado | Uso |
| --- | --- | --- |
| [Wikipedia — Car body style](https://en.wikipedia.org/wiki/Car_body_style), [Car body configurations](https://en.wikipedia.org/wiki/Car_body_configurations), [Three-box design](https://en.wikipedia.org/wiki/Three-box_design) | hatch, sedã, perua, SUV, picape; 2/3/4/5 portas | `car.bodyStyle` e paridade de portas (ADR-11) |
| [Wikipedia — Glossary of automotive design](https://en.wikipedia.org/wiki/Glossary_of_automotive_design) | greenhouse, tumblehome, beltline, A/B/C pillar, character line | nomes de parâmetros e seções |
| [J.D. Power — dash-to-axle](https://www.jdpower.com/cars/shopping-guides/what-is-a-dash-to-axle-ratio-in-car-design), [Jalopnik — dash-to-axle](https://www.jalopnik.com/2114994/car-design-dash-axle-proportions/) | distância painel–eixo dianteiro separa carro "premium" de tração dianteira | `car.dashToAxleMeters` |
| [Vizcom — sports car design](https://vizcom.com/blog/sports-car-design) | proporção, postura, linhas de caráter | `car.characterLine`, frente em cunha |
| [Fiat Uno](https://en.wikipedia.org/wiki/Fiat_Uno), [Renault Kwid](https://en.wikipedia.org/wiki/Renault_Kwid), [VW Golf Mk7](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7) | medidas reais | envelopes de hatch e defaults |
| [Wikipedia — Automotive lighting](https://en.wikipedia.org/wiki/Automotive_lighting), [UNECE R48](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2016/R048r12e.pdf) | funções de luz (baixo, alto, posição, freio, ré, seta, neblina) | canais de luz (ADR-09) |

## Pintura e envelopamento

| Fonte | Dado | Uso |
| --- | --- | --- |
| [TeckWrap — vehicle wraps](https://teckwrap.com/pages/vehicle-wraps), [Summit — wrap colors](https://www.summitwrapsandgraphics.com/wrap-colors/), [Vinyl Taj — materiais](https://vinyltaj.com/blogs/car-wrap-ideas/best-vinyl-wrap-materials-for-cars) | acabamentos de vinil: brilhante, fosco, acetinado, metálico, cromo, camaleão, carbono | `base.paintFinish` e `base.wrapPattern` |
| [Shine Auto Detailing — tipos de vinil](https://www.shineautodetailing.net/post/what-are-the-different-types-of-car-vinyl-wrap-and-how-much-do-they-cost) | diferença entre pintura e envelope | envelope por zona (inferior, superior, detalhe) |

## Exportação e animação

| Fonte | Dado | Uso |
| --- | --- | --- |
| [three.js — GLTFLoader](https://github.com/mrdoob/three.js/blob/dev/docs/pages/GLTFLoader.html.md) | extensões suportadas no core: clearcoat, iridescence, emissive_strength | extensões usadas no GLB |
| [needle-tools/three-animation-pointer](https://github.com/needle-tools/three-animation-pointer) | `KHR_animation_pointer` precisa de plugin no three | luzes animadas por escala do emissor, não por ponteiro (ADR-09) |
