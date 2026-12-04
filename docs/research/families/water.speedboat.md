# Pesquisa — `water.speedboat` (lancha)

[Índice](README.md) · [Ficha (esqueleto)](../../vehicles/families/water.speedboat.md) · vocabulário de casco em [water.boat](water.boat.md)

Estado: **pesquisa**. Fontes: [Motorboat](https://en.wikipedia.org/wiki/Motorboat), [Planing (boat)](https://en.wikipedia.org/wiki/Planing_(boat)), [Hull (watercraft)](https://en.wikipedia.org/wiki/Hull_(watercraft)), [Outboard motor](https://en.wikipedia.org/wiki/Outboard_motor) e uma busca por razões de planeio (guias de projeto náutico e uma tabela de patente).

## 1. Taxonomia

Configurações citadas: skiff, day cruiser, bowrider, pilothouse, cabin cruiser, runabout (22 ft Spencer; Hacker-Craft de três cockpits de 2010), **motor yacht** (maior, em geral inboard), motorsailer, **speedboat** ("cruza muito mais rápido"; alto desempenho > 50 nós). Center console, cuddy cabin, sportfisher e trawler **não** foram cobertos pela fonte; **a verificar**.

## 2. Medidas e razões

| Dado | Valor | Fonte |
| --- | --- | --- |
| Razão velocidade/comprimento (nós ÷ √LWL em pés) | 1,34–2,5 semi-deslocamento; > 2,0–2,5 planeio; "planeio verdadeiro" > ≈ 2,9; 2,5–3,5 planeio e > 3,5 planeio rápido | busca (calculadoras de casco) |
| Comprimento/boca de monocasco planante | 4:1 a 5:1 (sem dizer se é LWL ou de quina) | idem |
| LOA/boca em runabouts, tinnies e bowriders | 2–3; Bayliner VR5: 6,2 × 2,44 m = 2,54 | idem |
| Deadrise recomendado | ≈ 18–22° (fonte de blog, baixa autoridade); 24° ou mais em mar agitado | idem |
| Exemplo de bowrider ≈ 21 ft | Maverick 21: 2.804 lb de projeto, boca 8,0 ft, 225 SHP | tabela de patente |
| Hull | deadrise do deep-V ≈ 18–23°; V-bottom 6–23°; modified-V | Hull (watercraft) |
| Marcos históricos | 1886 primeiro barco a gasolina (1 hp); 1903 Napier 40 ft com 75 hp a 19,3 mph (recorde); 1911 Kitty Hawk passou de 50 mph | Motorboat |

Motor de popa e ângulo do espelho: [water.boat](water.boat.md#3-motor-de-popa-outboard). Boat de planeio: "planing" é quando o peso é sustentado mais por sustentação hidrodinâmica que por empuxo; casco com **fundo reto à ré** ("flat run aft"), quinas e **degraus** (steps); precisa de alta relação potência/peso; peso baixo (liga leve, RIB) ajuda.

## 3. Técnica

- **Cascos:** deslocamento, vee-bottom, **modified vee**, **deep-vee**; o deep-V mantém a proa baixa em baixa velocidade, melhora a visão e estabiliza em mar agitado; trim tabs em V-bottoms.
- **Propulsão:** outboard (motor, caixa e hélice numa unidade na popa), inboard (V-drive ou direto), **sterndrive** (motor interno, hélice externa), **jato** (rara), elétrica.
- **Materiais:** madeira (tábuas ou compensado), fibra de vidro (frequentemente reforçada com balsa), alumínio ou aço.
- **Layout de convés:** bowrider (assentos à proa), center console (console central; **H**), cabin cruiser (cabine à proa), pilothouse.

## 4. Escolas e épocas

Lanchas de madeira envernizada anos 20–50 (Hacker-Craft, Chris-Craft: **H** nomes não pesquisados) → fibra de vidro anos 60 → linhas anguladas e *wedges* nos anos 80–90 → deep-V com *stepped hull*, motores de popa múltiplos e consoles centrais nos anos 2000+. **A verificar** com fontes dedicadas.

## 5. Customização proposta (`speedboat.*`)

| Chave | Tipo | Valores/limites |
| --- | --- | --- |
| `speedboat.type` | part | runabout, bowrider, center-console, cuddy-cabin, cabin-cruiser, sport-yacht, jet-boat |
| `speedboat.lengthMeters` | float | 4,5–20 |
| `speedboat.beamMeters` | float | 1,8–5,0 (LOA/boca 2–3 em pequenas) |
| `speedboat.hullForm` | part | modified-v, deep-v, step-hull, catamaran-planing |
| `speedboat.deadriseDegrees` | float | 12–24 (fundo à ré) |
| `speedboat.transomAngleDegrees` | float | 10–16 (12–14 nos motores) |
| `speedboat.propulsion` | part | outboard, inboard, sterndrive, jet, electric |
| `speedboat.engineCount` | int | 1–4 |
| `speedboat.outboardHp` | int | 20–600 |
| `speedboat.windshield` | part | none, low, tall, hardtop |
| `speedboat.cockpit` | part | open, split, wraparound |
| `speedboat.seatLayout` | part | bench, bucket, jump, sun-pad |
| `speedboat.trimTabs` | bool | — |
| `speedboat.towerOrTop` | part | none, bimini, hardtop, wakeboard-tower |
| `speedboat.railStyle` | part | none, bow-rail, full |
| `speedboat.finish` | herda | pintura e cor do casco |

## 6. Animação

Motor de popa (esterço e **tilt/trim**), **trim tabs** (rotação em torno de eixo horizontal), hélice (giro), para-brisa dobrável (rotação), capô do motor/popa (abrir), luzes de navegação, âncora; **ângulo de trim** do casco (pitch automático em função da velocidade: **H**, animação de ambiente).

## 7. Regras

`SPEED_HULL_TOO_SHORT_FOR_POWER` (planeio exige potência/peso); `SPEED_DEADRISE_RANGE` (6–23°); `SPEED_ENGINE_TOO_HEAVY_FOR_TRANSOM` (peso do outboard vs espelho, **H**); `SPEED_TRIM_TAB_ONLY_V_BOTTOM`; `SPEED_OUTBOARD_SHAFT_MISMATCH`.

## 8. Módulos

`hull` com deadrise, quinas e degraus; `propulsion` (outboard, sterndrive, jato); `glazing` (para-brisa); `lights`; `seating`.

## 9. Não verificado

Medidas de modelos reais de lancha; pesos de motores por potência; razões de LOA/boca de center console e de cruzador; ângulos de quina e *strakes*.
