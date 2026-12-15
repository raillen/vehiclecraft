# ADR-31 — Massa girante: a força do motor paga as peças que giram antes de chegar ao pneu

- **Status:** provisória (15/12/2026). Há testes em `tests/rotating-mass.test.ts`, `tests/dyno.test.ts` e `tests/drive-physics.test.ts`.
- **Data:** 15/12/2026
- **Fecha:** o `TODO(human)` de `src/model/physics/rotating-mass.ts`, aberto desde a Fase 3, e o teste `todo` "reaches 100 km/h between 8 and 14 s".
- **Altera:** `simulateRun` em `dyno.ts` e `longitudinalDemandOf` em `drive-dynamics-step.ts`. Some a massa equivalente (`equivalentMassOf`).
- **Revisar se:** entrar inércia de roda por roda (patinagem com estado), tempo de troca de marcha ou embreagem com estado.

## Contexto

Para acelerar o carro, o motor também precisa acelerar o volante, a embreagem, o câmbio, os semieixos e as rodas. Nas marchas baixas, essas peças giram muito mais rápido que as rodas, então "pesam" mais. O fator ficava em `1` com um `TODO(human)`, e o carro padrão fazia o 0–100 em 7,20 s, abaixo da faixa de sanidade de 8–14 s.

O mantenedor decidiu em 15/12/2026 que o código não pode ignorar isso.

## Decisão

1. **Fórmula de Gillespie** (*Fundamentals of Vehicle Dynamics*, §2), `design-range`:
   `fator = 1 + 0,04 + 0,0025 · relação_total²`.
   - 0,04 são rodas, pneus, freios e semieixos, que giram com a estrada em qualquer marcha;
   - 0,0025 · relação² é o lado do motor (volante, embreagem, entrada do câmbio), visto da roda pelo quadrado da relação.
2. **Onde o fator entra.** Só na força do motor, antes do limite de tração: `força na estrada = min(força do motor / fator, limite de tração)`. A aceleração é essa força dividida pela massa simples.
   - Dividir a força líquida inteira por `m·fator` estava errado: um pneu no limite acelera o carro pela massa dele, e o torque a mais só faz a roda patinar. Esse erro deixava o `high-performance` mais lento que o `performance` num carro de tração dianteira.
3. **Drift segurado (ADR-28) não paga o fator.** Ali as rodas motrizes já patinam numa sobrevelocidade constante: nada acelera junto com o carro, e a força toda chega ao pneu que desliza. Sem essa exceção o RX-7 segurava o drift tanto quanto o carro de tração dianteira (1,50 s contra 1,53 s).
4. **Freio de serviço** não passa pelo fator: ele não depende da força do motor.

## Consequências

- O carro padrão (`standard`, tração dianteira) passa a fazer o 0–100 em **8,12 s** (antes 7,20 s). O teste de 8–14 s deixa de ser `todo`.
- O carro padrão passa a ser limitado pela potência, não pela tração. Por isso a diferença entre pneus no 0–100 encolhe: `all-terrain` 8,26 s, `street` 8,12 s, `semi-slick` 8,06 s, `slick` 8,03 s (antes 7,37 a 6,25 s).
- Os presets ficam entre 3,99 s (`car.formula-1`) e 16,86 s (`car.pioneiro-1900`); o Fusca faz 16,40 s. A faixa do teste de presets passa a 3–18 s.

## Evidência

- Classes do carro padrão (0–100 / 400 m / velocidade no fim dos 400 m / velocidade máxima):

  | Classe | 0–100 (s) | 400 m (s) | Vel. no 400 m (km/h) | Vel. máx. (km/h) |
  | --- | --- | --- | --- | --- |
  | `economy` | 14,32 | 19,75 | 118,6 | 172,6 |
  | `standard` | 8,12 | 16,00 | 143,4 | 209,6 |
  | `performance` | 6,07 | 14,10 | 174,0 | 246,5 |
  | `high-performance` | 5,97 | 13,35 | 203,9 | 274,7 |
  | `work` | 6,79 | 15,04 | 154,1 | 158,5 |

  `high-performance` com tração traseira: 5,89 s; integral: 3,26 s.
- `tests/rotating-mass.test.ts`: o fator soma de 20 a 80 % numa primeira marcha média e menos de 10 % na quinta.
- `tests/dyno.test.ts`: "reaches 100 km/h between 8 and 14 s" ativo e passando; presets entre 3 e 18 s.
- `tests/drive-physics.test.ts`: o grupo do ADR-28 ("lasts longer on the throttle in a powerful rear-driven car…") passa com a exceção do drift. Sem ela, falha.
