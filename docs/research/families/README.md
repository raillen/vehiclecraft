# Pesquisa por família — medidas, técnica e customização

[Docs](../../README.md) · [Pesquisa geral](../vehicle-references.md) · [Hatches](../hatchback-archetypes.md) · [Catálogo](../../vehicles/README.md) · [Fundação](../../vehicles/FOUNDATION.md)

Pesquisa de 03/12/2026, **somente documentação**: nada aqui foi implementado. Cada documento segue a mesma estrutura: **taxonomia → medidas reais com fonte → técnica e estrutura → escolas e épocas → parâmetros propostos → animação → regras → módulos → o que não foi verificado**.

## Documentos

| Família | Documento | Cobre |
| --- | --- | --- |
| `ground.car` (hatch) | [hatchback-archetypes](../hatchback-archetypes.md) | diagnóstico do hatch atual, 12 carros reais, escolas e opções de modelagem |
| `ground.car` (demais) | [ground.car-bodies](ground.car-bodies.md) | sedã, cupê, perua, SUV, picape, monovolume, esportivos |
| `ground.motorcycle` | [ground.motorcycle](ground.motorcycle.md) | tipos, quadros, geometria, rodas, partes |
| `ground.bicycle` | [ground.bicycle](ground.bicycle.md) | tipos, geometria, rodas ISO, suspensão, dobrável, cargueira |
| `ground.truck` | [ground.truck](ground.truck.md) | classes, cavalo e semirreboque, cabina, basculante, limites legais |
| `ground.bus` | [ground.bus](ground.bus.md) | urbano, rodoviário, articulado, dois andares, escolar |
| `ground.animal-cart` | [ground.animal-cart](ground.animal-cart.md) | carroça, wagon, carruagem, carro de boi brasileiro |
| `ground.hovercraft` | [ground.hovercraft](ground.hovercraft.md) | saia, hélices, SR.N4, LCAC |
| `water.boat` | [water.boat](water.boat.md) | jon boat, bote, canoa, motor de popa, vocabulário de casco |
| `water.speedboat` | [water.speedboat](water.speedboat.md) | planeio, deadrise, propulsão |
| `water.sailboat` | [water.sailboat](water.sailboat.md) | rigs, quilhas, razões de projeto, catamarã |
| `water.ship` | [water.ship](water.ship.md) | contêineres, graneleiros, petroleiros, cruzeiros, RoRo |
| `air.plane` | [air.plane](air.plane.md) | asa, empenagem, trem de pouso, alongamento |
| `air.helicopter` | [air.helicopter](air.helicopter.md) | configurações de rotor, medidas |
| `space.starship` | [space.starship](space.starship.md) | lançadores, cápsulas, Shuttle, Starship |

## Método e limites

- **Fontes:** páginas públicas da Wikipedia (obtidas por extração automática, com resumo por um modelo menor), mais algumas buscas na web (legislação brasileira de dimensões, carro de boi, razões de projeto náutico, geometria de bicicleta). Não consultei normas pagas (ISO, SAE, ECE), manuais de fabricante nem desenhos técnicos.
- **Dado "da página"**: é o número que a página trouxe; quando a página não trazia, está escrito "não traz" ou "**a verificar**". Não preenchi lacuna com memória sem marcar.
- **(calc.)**: razão calculada por mim a partir de medidas publicadas. **H**: hipótese ou proposta sem fonte (vocabulário, faixa de parâmetro, nome de chave).
- **Conflitos entre fontes** ficam explícitos (ex.: altura de ônibus; peso máximo; diâmetro do tanque do Shuttle).
- Os resumos podem simplificar e algumas páginas foram truncadas; os números devem ser revalidados na fonte antes de virarem limite de código.

## Achados que atravessam as famílias

### 1. Quase tudo é "arquétipo + época + região", não só números

Em todas as famílias as medidas variam pouco dentro de um tipo e muito **entre** tipos: o que distingue um veículo é o **conjunto de proporções do tipo** (entre-eixos ÷ comprimento, altura ÷ largura, comprimento ÷ boca, alongamento, rotor ÷ comprimento). A mesma estratégia proposta para o hatch ([hatchback-archetypes §5](../hatchback-archetypes.md#5-três-caminhos-e-recomendação)) serve para todas: **cada família ganha um parâmetro `<família>.type` (o arquétipo) e, quando faz sentido, época e região**, e as faixas do sorteio (ADR-10) passam a vir do arquétipo.

Razões observadas (todas **(calc.)** sobre os documentos de cada família):

| Família | Razão | Faixa |
| --- | --- | --- |
| Carro (todas as carrocerias) | entre-eixos ÷ comprimento | 0,54 (911) – 0,69 (Renault 5); sedãs 0,58–0,61 |
| Carro | altura ÷ largura | 0,69 (911) – 0,96 (Wrangler); kei até 1,35 |
| Moto | entre-eixos ÷ comprimento | 0,66–0,68 (Cub, MT-07, R1) |
| Ônibus (Citaro) | comprimento ÷ largura | 4,76 (12 m) |
| Navios | comprimento ÷ boca | 5,5–9,1 (graneleiros 5–7; Panamax 9,1; cruzeiro novo 5,55) |
| Veleiros pequenos | LOA ÷ boca | 2,1–3,1 |
| Aviões | alongamento | 5,6 (PA-28) – 10,3 (737 com winglets); planadores > 30 |
| Helicópteros | rotor ÷ comprimento total | 0,86–1,16 |
| Foguetes | altura ÷ diâmetro | 5,6 (Starship) – 18,9 (Falcon 9) |

### 2. Limites legais por região mudam o desenho

| Região | Carro/kei | Caminhão | Ônibus | Fonte |
| --- | --- | --- | --- | --- |
| Japão | ≤ 3,40 × 1,48 × 2,00 m (kei) | — | altura 3,8 m, comprimento 12,0 m (dois andares) | [ground.car-bodies](ground.car-bodies.md), [ground.bus](ground.bus.md) |
| EUA | — | 8,5 ft de largura; 80.000 lb | 2,6 m de largura; sem teto de comprimento | [ground.truck](ground.truck.md) |
| UE | — | 16,5 m de semirreboque; 18,75 m total; 4,0 m de altura; 40/44 t | 2,55 m; 13,5/15 m rígido | idem |
| Brasil | — | 2,60 × 4,40 m; 14,00 m rígido; 18,60 m semirreboque; 19,80 m com reboque | 15 m urbano com 3º eixo; 18,60 m articulado | idem, via Guia do TRC |

Proposta (**H**): um parâmetro `base.region` ou `<família>.region` que escolhe o conjunto de limites e vocabulário (portas de ônibus, para-choque de caminhão, placas).

### 3. Módulos que as pesquisas pedem

| Módulo (novo ou alterado) | Famílias | O que precisa |
| --- | --- | --- |
| `wheel-set` v3 | moto, bicicleta, carroça, caminhão, ônibus | aro único e **raios**, rodado duplo, múltiplos eixos, roda de madeira com meião, código de pneu de moto |
| `hull` | boat, speedboat, sailboat, ship, hovercraft | deadrise, quina, round bilge, bulbo, popa, colchão e saia |
| `propulsion` | boat, speedboat, ship, hovercraft, plane, starship | motor de popa (eixo 15/20/25 pol), sterndrive, jato, hélice em pilone, turbofan, bocal de foguete |
| `wing-set` | plane, starship | planta, perfil, diedro, enflechamento, flaps, ailerons |
| `rotor-set` | helicopter | diâmetro, pás, cabeça, rotor de cauda, Fenestron |
| `rigging` | sailboat | mastro, retranca, ovéns, velas |
| `seating` (ampliar) | quase todos | selim, bancos de ônibus, bancos de barco, três fileiras |
| **Novos propostos** | | `implement`/`trailer` (caminhão), `harness`/`draft-animal` (carroça), `door-mechanism` (ônibus, minivan), `bellows` (articulado), `heat-shield`/`stage` (nave) |

Motores geométricos que faltam: **varredura de tubos** (quadro de bicicleta e moto, escapamento — o PropCraft tem `sweep.ts`), **velas curvas**, **casco com quina e deadrise** (loft com seção em V), **colchão/saia** (torno aberto) e **asa/perfil** (loft de perfis).

### 4. Novos papéis de pivô que as animações pedem

`cab-tilt`, `bed-tilt`, `fifth-wheel`, `axle-lift` (caminhão); `fold-hinge`, `crank-spin`, `kickstand` (bicicleta/moto); `door-slide` (minivan, ônibus); `articulation` (fole); `boom-sheet`, `rudder`, `daggerboard`, `sail-hoist` (veleiro); `crane-slew`, `crane-lift`, `hatch-slide`, `ramp-hinge`, `anchor-drop` (navio); `aileron`, `elevator`, `flap`, `landing-gear` (avião); `main-rotor-spin`, `tail-rotor-spin` (helicóptero); `stage-separation`, `grid-fin`, `leg-deploy`, `panel-deploy` (nave); `propeller-tilt` (hovercraft e popa). O contrato `NamedPivot` ([ADR-09](../../decisoes/adr-09-animacao-pivos-luzes.md)) já comporta todos; falta o vocabulário de `role`.

### 5. Lacunas comuns

- **Medidas de cabine, linha de cintura e ângulos** não vêm das páginas; precisam de desenhos técnicos (blueprints).
- **Escolas regionais** de moto, caminhão, barco e avião estão só nomeadas; faltam fontes por escola.
- **Brasil:** além da legislação e do carro de boi, o que é típico do mercado brasileiro (CG 160, carroceria de ônibus, picape média) **não** foi obtido.
- **Normas pagas:** ISO 3833 (cupê) foi citada pela Wikipedia; ISO 5775 (pneu de bicicleta), norma de pneu de moto, SAE J1100 e ECE R48 não foram lidas.

## Decisões que ficam para o mantenedor

1. **Ordem das famílias.** Pela reutilização de módulos, uma ordem plausível é moto e bicicleta (compartilham `wheel-set` v3 e varredura de tubos), depois barcos (`hull` serve quatro famílias), caminhão e ônibus, e por fim avião e helicóptero. É só recomendação.
2. **Arquétipos para todas as famílias ou só para o carro.** O custo é parâmetros novos (`<família>.type`) em cada ficha.
3. **Região** como parâmetro global ou por família.
4. **Naves reais e ficcionais** na mesma família, ou separar `space.rocket` de `space.starship`.

Esta pesquisa **não** altera ROADMAP, catálogo nem código; as fichas em [families/](../../vehicles/families/TEMPLATE.md) continuam esqueletos e agora apontam para estes documentos.
