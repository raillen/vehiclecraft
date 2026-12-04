# Pesquisa — `water.boat` (barco pequeno: bote, jon boat, dinghy, canoa, caíque, barco de pesca)

[Índice](README.md) · [Ficha (esqueleto)](../../vehicles/families/water.boat.md) · [speedboat](water.speedboat.md) · [sailboat](water.sailboat.md) · [ship](water.ship.md)

Estado: **pesquisa**. Fontes: [Hull (watercraft)](https://en.wikipedia.org/wiki/Hull_(watercraft)), [Jon boat](https://en.wikipedia.org/wiki/Jon_boat), [Dinghy](https://en.wikipedia.org/wiki/Dinghy), [Canoe](https://en.wikipedia.org/wiki/Canoe), [Outboard motor](https://en.wikipedia.org/wiki/Outboard_motor), [Motorboat](https://en.wikipedia.org/wiki/Motorboat).

## 1. Vocabulário de casco (comum às quatro famílias de água)

| Termo | Definição |
| --- | --- |
| LOA / LWL | comprimento total / na linha d'água |
| Boca (B), BWL | largura máxima / na linha d'água |
| Calado (T) | distância da quilha à linha d'água |
| Borda livre | altura da borda acima da água |
| Quina (chine) | aresta onde painéis do casco se encontram; "dura" quanto mais aguda |
| Deadrise | ângulo em V do fundo; **V-bottom 6°–23°**; **deep-V ≈ 18°–23°** |
| Casco | deslocamento, planante, semi-deslocamento, fundo chato, multi-quina, **round bilge**, "S-bottom" (veleiros 1880–1950), semi-round bilge (Laser, Centaur), multicasco |
| Coeficientes | bloco Cb, seção mestra Cm, prismático Cp, plano d'água Cw; Cb = Cp × Cm |

Materiais: madeira (tábuas e cavernas, quilha central), **fibra de vidro** (peles finas sobre núcleo de espuma, balsa ou favo), aço (navios), alumínio (**H**: a página de casco não cobre; a de jon boat cita). Velocidade de casco: definida como a velocidade em que o comprimento de onda da proa iguala o comprimento na linha d'água; a fonte não dá fórmula.

## 2. Tipos e medidas

| Tipo | Dados | Fonte |
| --- | --- | --- |
| Jon boat | fundo praticamente chato, aberto, sem sentina (cavernas expostas); **8–24 ft (2,4–7,3 m)** × **32–60 pol (81–152 cm)**; calado de poucos centímetros; 1–3 bancos; transom para motor de popa; alumínio, fibra, madeira ou polietileno | [Jon boat](https://en.wikipedia.org/wiki/Jon_boat) |
| Dinghy (bote) | aberto, sem cabine, sem quilha fixa; **1,8–6,1 m (6–20 ft)**; botes de escaler naval 3,7–4,3 m; para pequenos iates ≈ 2 m; casco rígido (madeira, GRP, polipropileno, alumínio, compensado) ou inflável (Hypalon, neoprene, PVC); argola de proa para a boça | [Dinghy](https://en.wikipedia.org/wiki/Dinghy) |
| Canoa aberta (canadense) | remo simples, de joelhos ou sentado; casco simétrico ou assimétrico; *rocker* (curva da quilha), fundo chato ou V, *flare* e *tumblehome*; **touring ≈ 5,2 m**; express ≈ 4,6 m; casca de bétula ≈ 4,3 m e 23 kg; rabaska ≈ 11 m e 1,2–1,8 m de boca; slalom C1 ≤ 3,5 m e ≥ 0,65 m; slalom C2 ≤ 4,1 m e ≥ 0,75 m; wildwater C1 ≤ 4,3 m e ≥ 0,7 m; sprint C4 até 9 m e 30 kg | [Canoe](https://en.wikipedia.org/wiki/Canoe) |
| Caiaque | skin-canoe fechado, remo duplo (**H**; só citado de passagem) | idem |
| Canoa havaiana/outrigger | variante com flutuador lateral; dimensões não cobertas | idem |
| Barco a motor/runabout | 22 ft (Spencer), 29 ft (Richardson Croisette) como exemplos | [Motorboat](https://en.wikipedia.org/wiki/Motorboat) |

Peças da canoa: gunwale (borda), tuchas/travessas (thwart central que serve de canga de transporte; travessa de popa e de proa), bancos, convés opcional, cockpit em canoas de expedição.

## 3. Motor de popa (outboard)

| Item | Valor | Fonte |
| --- | --- | --- |
| Eixo (shaft) | para espelhos de **15, 20 e 25 pol (38, 51, 64 cm)** | [Outboard motor](https://en.wikipedia.org/wiki/Outboard_motor) |
| Potência | portátil até ≈ 15 hp (o menor ≈ 12 kg); 15–135 hp para cascos até 17 ft (5,2 m); V6/V8 até 627 hp para barcos ≥ 37 ft (11 m); elétrico 0,5–4 kW (> 10 kW em novos) | idem |
| Partes | capô (cowling), cabeçote, perna, unidade inferior (as entradas d'água devem ficar submersas), hélice ou jato, trim/tilt elétrico ou manual | idem |
| Montagem | grampos no espelho; motores ≥ 100 hp têm controle de painel; ângulo do espelho 12° (Yamaha F300/F350) a 14° (Evinrude, Suzuki, Mercury 300 hp); espessura máx. do espelho 68,58–81 mm; placa antiventilação ao nível da quilha ou até 2 pol acima | idem |

Propulsão a motor: popa (outboard), inboard (V-drive ou direto), sterndrive (motor dentro, hélice fora), jato (rara), elétrica. Combustíveis: gasolina, diesel, turbina, rotativo, vapor.

## 4. Escolas e épocas

Piroga/dugout (tronco escavado) → casca de bétula → canoa de lona sobre armação → alumínio e polietileno (Royalex, descontinuado em 2014) → fibra, Kevlar, carbono; botes infláveis (Hypalon, PVC). Escolas: **norte-americana** (jon boat e canoa canadense), **escandinava** (**H**), **tropical** (caíque, piroga, canoa havaiana; sem fonte de dimensões). **A verificar.**

## 5. Customização proposta (`boat.*`)

| Chave | Tipo | Valores/limites |
| --- | --- | --- |
| `boat.type` | part | jon, dinghy, rowboat, canoe, kayak, skiff, fishing-boat, inflatable, pirogue |
| `boat.lengthMeters` | float | 1,8–7,3 |
| `boat.beamMeters` | float | 0,6–1,8 (jon: 0,81–1,52 m) |
| `boat.depthMeters` | float | 0,3–0,9 (**H**) |
| `boat.hullForm` | part | flat, v-bottom, round-bilge, multi-chine |
| `boat.deadriseDegrees` | float | 0–23 |
| `boat.bow` | part | pointed, square, spoon, pram |
| `boat.stern` | part | transom, double-ended, canoe-stern |
| `boat.rocker` | float | 0–0,25 m (**H**) |
| `boat.seats` | int | 0–4 |
| `boat.thwarts` | int | 0–3 |
| `boat.gunwale` | part | plain, rubrail, tube (inflável) |
| `boat.material` | enum | wood, fiberglass, aluminium, polyethylene, inflatable |
| `boat.motorMount` | part | none, transom-short, transom-long, bracket |
| `boat.outboardHp` | int | 0–150 (herda `propulsion`) |
| `boat.oarlocks` | bool | — |
| `boat.coverStyle` | part | open, partial-deck, cuddy (**H**) |

## 6. Animação

Remos/pás (rotação em torno da forquilha), motor de popa (**esterço** em torno do eixo vertical; **tilt/trim** em torno do eixo horizontal), leme, âncora (translação), luzes de navegação, flutuação (heave/pitch **H** — movimento de ambiente, não pose).

## 7. Regras

`BOAT_OUTBOARD_TOO_BIG` (potência máxima por comprimento; faixas da §3); `BOAT_SHAFT_LENGTH_MISMATCH` (espelho 15/20/25 pol); `BOAT_BEAM_RATIO` (comprimento/boca fora de 2–5, **H**); `BOAT_FREEBOARD_TOO_LOW`; `BOAT_FLAT_BOTTOM_NEEDS_SHELTER` (casco chato só para águas abrigadas).

## 8. Módulos

`hull` (novo, comum às 4 famílias de água), `propulsion` (remo, motor de popa, jato), `seating` (bancos/travessas), `lights`. Motor geométrico: loft de seções (já existente) com quina, **round bilge** e *rocker*.

## 9. Não verificado

Dimensões de caiaque e outrigger; calado de canoa; altura de borda livre por tipo; fontes de escola regional.
