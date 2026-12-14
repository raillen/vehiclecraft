# Referências dos carros reais

[Docs](../../README.md) · [ground.car](../../vehicles/families/ground.car.md#5-presets) · [ADR-20](../../decisoes/adr-20-silhuetas-classicas.md)

Uma ficha por preset inspirado num carro real. Cada ficha guarda as fontes (links, nunca cópias das imagens), as medidas de fábrica, a comparação vista a vista com a nossa captura e a lista de defeitos em ordem de impacto.

**Como montar uma ficha:**
1. Ache um blueprint com licença livre (lateral, topo, frente e traseira na mesma escala) e uma ficha técnica de fábrica.
2. Capture o preset nas seis vistas: `node scripts/capture.mjs --out captures/referencias/<carro> --shot car.<preset>:side --shot car.<preset>:front --shot car.<preset>:back --shot car.<preset>:top --shot car.<preset>:three-quarter --shot car.<preset>:rear-three-quarter` (servidor `npm run dev` ligado).
3. Meça o contorno nos dois desenhos em frações iguais do comprimento (lateral) e da altura (frente) e anote as diferenças.
4. Separe o que é só parâmetro de preset do que pede mudança no gerador.

| Carro | Preset | Ficha | Estado |
| --- | --- | --- | --- |
| Fusca 1300 (1967–1970) | `car.fusca` | [fusca.md](fusca.md) | Bloqueado na interface ("Em calibração", 13/12/2026). Ficha pronta; ajustes de preset aplicados (5 de 14); teto em cúpula e cabine maçã feitos (v17); faltam 6 do gerador, a cauda baixa e o retrovisor redondo |
| Mini clássico | `car.mini-classico` | — | Pendente |
| Mini 2001 | `car.mini-moderno` | — | Pendente |
| Gol G2 | `car.gol-bolinha` | — | Pendente |
| Ka 1997 | `car.ka-classico` | — | Pendente |
| Peugeot 205 | `car.peugeot-205` | — | Pendente |
| Peugeot 206 | `car.peugeot-206` | — | Pendente |
| Skyline R34 | `car.skyline-r34` | — | Pendente |
| Opala cupê | `car.opala` | — | Pendente |
| Mazda RX-7 | `car.tuner-rx7` | — | Pendente |
| Lancer Evolution X | `car.evo-sedan` | — | Pendente |
| GR Yaris | `car.hot-hatch` | — | Pendente |
