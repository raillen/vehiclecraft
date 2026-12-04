# Pesquisa — `space.starship` (nave espacial)

[Índice](README.md) · [Ficha (esqueleto)](../../vehicles/families/space.starship.md)

Estado: **pesquisa**. Fontes: [Starship](https://en.wikipedia.org/wiki/Starship_(spacecraft)), [Space Shuttle](https://en.wikipedia.org/wiki/Space_Shuttle), [Saturn V](https://en.wikipedia.org/wiki/Saturn_V), [Soyuz](https://en.wikipedia.org/wiki/Soyuz_(spacecraft)), [Falcon 9](https://en.wikipedia.org/wiki/Falcon_9), [Spacecraft design](https://en.wikipedia.org/wiki/Spacecraft_design). A família do catálogo inclui naves **reais e ficcionais**; esta pesquisa cobre as reais e deixa a linguagem de ficção científica como proposta sem fonte (**H**).

## 1. Taxonomia

| Arquétipo | Exemplos | Traços |
| --- | --- | --- |
| Lançador de múltiplos estágios | Saturn V, Falcon 9 | cilindros empilhados; carenagem; barbatanas/aletas de grade |
| Nave reutilizável tripulada em um só corpo | Starship (SpaceX) | aço inoxidável, 4 flaps, escudo térmico de ladrilhos |
| Avião espacial (orbiter) | Space Shuttle | asa delta, cauda vertical, baia de carga, pods OMS, tanque externo e dois SRBs |
| Cápsula | Soyuz, Apollo (**H**), Dragon (**H**) | módulos orbital, de descida e de serviço; escudo térmico na base |
| Estação/módulo | (**H**) | cilindros, painéis solares, atracação |
| Sonda/lander | (**H**) | estrutura leve, painéis e antenas |
| Ficção científica | (**H**) | formas modulares, "greebles", propulsores visíveis |

Subsistemas de qualquer espaçonave ([Spacecraft design](https://en.wikipedia.org/wiki/Spacecraft_design)): estrutura (interface com o lançador), propulsão, **energia** (célula solar, bateria, célula de combustível, termopar), controle térmico (isolamento, radiadores, aquecedores, persianas, acabamentos), **controle de atitude (ADCS)**, comunicações (rádio/laser), telemetria e comando. Acoplamento (docking), RCS e painéis solares **não** foram cobertos por essa página; **a verificar**. Direcionadores: arquitetura da missão, órbita, carga útil, redundância, lançador, ciclo de vida e regulação (sem detritos).

## 2. Medidas de referência

| Veículo | Dados | Fonte |
| --- | --- | --- |
| Starship (estágio superior) | altura 50,3 m (Bloco 1) / 52,1 m (Bloco 2) · diâmetro 9 m · 6 Raptor (3 nível do mar + 3 a vácuo) · 21 anéis de aço, cada um com 1,83 m de altura e 3,97 mm de espessura (≈ 1.600 kg) · **4 flaps** (2 à frente, 2 atrás) · escudo de ≈ 18.000 ladrilhos hexagonais para 1.400 °C · carga prevista 200.000 kg, até 100 pessoas | [Starship](https://en.wikipedia.org/wiki/Starship_(spacecraft)) |
| Space Shuttle | baia de carga 18 m × 4,6 m · asas delta de 18 m de comprimento com enflechamento 81° (interno) e 45° (externo) · cauda vertical enflechada 45° · tanque externo 47 m de altura e 8,4 m (corpo) ou 8,7 m (caixa de informações) de diâmetro · cada SRB 45 m × 3,7 m e 68.000 kg · reentrada até 1.600 °C com pele de alumínio abaixo de 180 °C · RCC em nariz e bordas de ataque · OMS: 2 motores AJ10-190 de 27.080 N | [Space Shuttle](https://en.wikipedia.org/wiki/Space_Shuttle) |
| Saturn V | altura 111 m (com a nave Apollo) · diâmetro 10 m · S-IC 42 m × 10 m · S-II 24,87 m × 10 m · S-IVB 17,86 m × 6,60 m · unidade de instrumentos 0,91 m × 6,6 m · ≈ 140.000 kg para LEO e ≈ 43.500 kg para TLI | [Saturn V](https://en.wikipedia.org/wiki/Saturn_V) |
| Soyuz MS | nave inteira 7,48 m × 2,72 m, envergadura 10,7 m, 7.080 kg · módulo orbital 2,98 × 2,26 m, 1.350 kg, 5 m³ · módulo de descida 2,24 × 2,17 m, 2.950 kg, 3,5 m³ · serviço 2,26 × 2,72 m, 2.900 kg · 3 tripulantes · descida com forma de "farol": parte superior hemisférica, tronco de cone de 7° e escudo esférico | [Soyuz](https://en.wikipedia.org/wiki/Soyuz_(spacecraft)) |
| Falcon 9 (Full Thrust) | altura 69,8 m · diâmetro 3,7 m · primeiro estágio 41,2 m · segundo estágio 13,8 m · carenagem 13 m × 5,2 m (≈ 1.900 kg) · 4 pernas de pouso e aletas de grade (sem medidas) | [Falcon 9](https://en.wikipedia.org/wiki/Falcon_9) |

**Razões (calc.):** esbelteza (altura/diâmetro): Starship 5,6; Saturn V 11,1 (altura 111 m com Apollo ÷ diâmetro 10 m); Falcon 9 18,9; tanque externo do Shuttle 5,6 (47 m ÷ 8,4 m). Soyuz inteira 7,48 m ÷ 2,72 m = 2,75. Shuttle: envergadura das asas ÷ baia 18 m — **a verificar** (a envergadura do orbiter não veio).

## 3. Técnica

- **Escudo térmico:** ladrilhos (Starship ≈ 18.000; Shuttle: ladrilhos + RCC); cápsulas usam escudo ablativo esférico (Soyuz: base esférica) (**H**).
- **Aço inoxidável** em anéis soldados (Starship); alumínio no Shuttle e no Falcon (**H**).
- **Controle aerodinâmico:** flaps (Starship), asa delta e cauda vertical (Shuttle), aletas de grade e pernas de pouso (Falcon 9).
- **Empilhamento:** o Saturn V empilha estágios de diâmetros diferentes (10 m, 10 m, 6,6 m) com interestágios; o Shuttle é uma asa lateral com tanque e dois SRBs; Starship + Super Heavy = dois estágios de 9 m (booster sem dados na fonte).
- **Painéis solares:** Soyuz com envergadura de 10,7 m (o valor da tabela de "span" é consistente com painéis; não confirmado).

## 4. Escolas e épocas

Anos 60 (Saturn V, Soyuz, Apollo): cilindros esbeltos e cápsulas cônicas; anos 80 (Shuttle): asa delta e pods; 2010+ (Falcon 9, Starship): estágios reutilizáveis, pernas e flaps. Escolas: **americana** (NASA e SpaceX), **russa** (Soyuz de três módulos), **europeia/chinesa/indiana** (**H**; não pesquisados). Estilos de ficção científica (retrofuturista, "hard SF", opera espacial) são do projeto e **não** têm fonte.

## 5. Customização proposta (`starship.*`)

| Chave | Tipo | Valores/limites |
| --- | --- | --- |
| `starship.archetype` | part | launcher, reusable-ship, spaceplane, capsule, station-module, probe, scifi-fighter, scifi-freighter |
| `starship.lengthMeters` | float | 3–120 |
| `starship.diameterMeters` | float | 1–10 |
| `starship.stageCount` | int | 1–4 |
| `starship.noseShape` | part | ogive, conical, blunt-capsule, rounded |
| `starship.heatShield` | part | none, tiles, ablative, rcc-leading-edges |
| `starship.finType` | part | none, fixed-fins, grid-fins, flaps, delta-wing |
| `starship.engineCount` | int | 1–40 (clusters) |
| `starship.engineLayout` | part | single, ring, grid, 3-sl-3-vac |
| `starship.landingLegs` | part | none, retractable, fixed |
| `starship.solarPanels` | part | none, deployable, body-mounted |
| `starship.dockingPort` | part | none, nose, side, rear |
| `starship.windowCount` | int | 0–12 |
| `starship.surfaceStyle` | part | stainless, white-tiles, black-tiles, painted, patchwork |
| `starship.greeble` | part | none, light, heavy (ficção) |
| `starship.livery` | part | agency, commercial, military, scifi-colors |

## 6. Animação

Estágios (**separação**: translação), carenagem (abrir em duas metades), **flaps/aletas** (rotação), pernas de pouso (abrir/recolher), painéis solares (desdobrar), escotilhas e porta de carga, portas de baia (Shuttle), **motores** (gimbal em dois eixos; chama como emissor), propulsores RCS (pulso), luzes de navegação.

## 7. Regras

`STAR_STAGE_DIAMETER_STEP` (cada estágio ≤ ao inferior, **H**); `STAR_FINS_NEED_ATMOSPHERE_ARCHETYPE`; `STAR_TILES_ONLY_LEADING_SURFACES` (**H**); `STAR_ENGINE_CLUSTER_FITS_BASE` (diâmetro do bocal × quantidade ≤ área da base); `STAR_CAPSULE_NEEDS_HEAT_SHIELD`.

## 8. Módulos

`propulsion` (bocal, cluster), `wing-set` (delta e flaps), `glazing` (janelas), `lights`. Novos: módulos **`heat-shield`** (ladrilhos) e **`stage`** (casco cilíndrico com anéis).

## 9. Não verificado

Booster Super Heavy (altura, diâmetro, motores), envergadura e comprimento do orbiter, dimensões da cápsula Dragon e do CSM Apollo, aletas e interestágios do Saturn V, painéis solares da Soyuz.
