# ADR-29 — Suspensão visível no Dirigir: a carroceria rola e arfa nas molas, e as rodas ficam no chão

- **Status:** provisória (15/12/2026). Há testes em `tests/body-attitude.test.ts`. Rodou no navegador; falta o mantenedor julgar em GPU real (ver "Evidência").
- **Data:** 15/12/2026
- **Complementa:** [ADR-21](adr-21-fisica-por-carro.md) (física por carro, Fase 2 da suspensão) e [ADR-18](adr-18-modo-dirigir.md) (modo Dirigir). O carro arcade, sem `metadata.physics`, continua desenhado nivelado.
- **Altera:** o contrato `VehiclePhysicsSuspensionAxle` ganha `visualJounceMillimeters` (campo novo; nenhum campo antigo muda).
- **Revisar se:** entrar geometria de suspensão na malha, barra estabilizadora como parâmetro, anti-dive ou anti-squat, ou se a carroceria precisar devolver carga à física.

## Contexto

A Fase 2 deriva rigidez, amortecimento e curso por eixo, e a física do Dirigir já transfere carga entre as rodas. Na tela, porém, a carroceria só inclinava subindo uma lombada: ela não rolava na curva, não afundava o nariz ao frear e não agachava ao acelerar. O levantamento da física em 15/12/2026 apontou isso como a camada que faltava, e o mantenedor a escolheu como próximo passo.

A [avaliação de repositórios externos](../research/referencias-fisica-externas.md) já tinha anotado a ideia: inclinar a malha visual pela aceleração ("atitude estática"), sem simular a suspensão.

## Decisão

1. **Um módulo puro**, `src/model/play/body-attitude.ts`, sem DOM nem Three.js:
   - `bodyAttitudeSpecOf(physics, dynamics)` calcula quanto a carroceria rola por m/s² lateral e quanto arfa por m/s² longitudinal.
   - `stepBodyAttitude(...)` move a carroceria como uma mola com amortecedor, a cada passo de 1/120 s.
2. **Rolagem:** `m·(h − h_rc) / K_rolagem`.
   - `K_rolagem = (k_d·t_d²/2 + k_t·t_t²/2) / (1 − 0,4)`: as molas mais a barra estabilizadora.
   - `h_rc = 0,1 m` é a altura do centro de rolagem.
   - As duas constantes são `design-range` e dão de 2,5 a 3,7°/g nos presets.
3. **Arfagem:** `m·h / K_arfagem`, com `K_arfagem = 2·(k_d·a² + k_t·b²)`. Sem anti-dive nem anti-squat, dá de 1,6 a 2,7°/g.
4. **Dinâmica:** a carroceria segue o alvo na frequência de rodagem e com o ζ do próprio carro. Por isso ela passa um pouco do nível ao soltar a curva e depois assenta, e uma suspensão mais macia rola mais.
5. **Batente:** a roda mais baixa nunca sobe além do curso visível (`visualJounceMillimeters`, a lacuna 11 da Fase 2). Se passar, rolagem e arfagem são reduzidas juntas até o limite. A conta usa o ângulo, que nunca é menor que o seno, então o pneu não atravessa o arco.
6. **Contrato:** `visualJounceMillimeters` entra no resumo por eixo (`metadata.physics.suspension`). `model/play` não importa a família e precisa do vão visual.
7. **Desenho** (`src/rendering/viewport/viewport.ts`):
   - A raiz do carro gira pela inclinação em torno de um ponto no chão, sob o centro de massa (escalado pelo entre-eixos real do ativo).
   - Os nós de roda de topo recebem a rotação inversa e ficam no chão.
   - Ao sair do Dirigir, as rodas voltam à posição do estúdio.

## Depois desta decisão: o bloco de suspensão na HUD (15/12/2026)

- No canto inferior esquerdo, entre o bloco de aderência e a linha de deriva, um painel mostra **Rolagem** (o carro visto de trás, inclinando) e **Arfagem** (o carro visto de lado, mergulhando o nariz), com o ângulo real em graus. Os desenhos exageram o ângulo ×3, porque 2° não se veem num ícone.
- Ao lado de cada barra de aderência, uma barra fina mostra o curso visível usado por aquela roda (`wheelTravelSharesOf` em `body-attitude.ts`, mesma geometria do batente). Ela fica vermelha a partir de 85 %, perto do batente. A legenda passa a "Aderência | curso da suspensão".
- Carros que não inclinam (sem `metadata.physics`) não mostram o painel nem as barras finas.
- Teste: "reads the travel used per wheel for the HUD" em `tests/body-attitude.test.ts`.

## O que ficou de fora

- **A carroceria não devolve nada à física.** A transferência de carga do passo dinâmico continua a mesma, e nenhuma força muda.
- **Movimento vertical (heave)**, anti-dive e anti-squat.
- **Barra estabilizadora como parâmetro da receita.** A parcela é uma constante.
- **Geometria da suspensão na malha.** A ficha do módulo continua "sem geometria".

## Consequências

- No Dirigir, o carro inclina para fora na curva, abaixa o nariz ao frear e agacha ao acelerar, com a intensidade da suspensão de cada preset.
- Em curva forte e freada forte, o curso visível limita a inclinação. A 1 g de freada, o Fusca fica em 1,4° e o carro padrão em 2,4°.
- `metadata.physics` ganha um campo, e o `extras.vehiclecraft.physics` do GLB passa a levá-lo. Não muda receita, geometria nem `generatorVersion`.

## Evidência

- Probe sem navegador (alvo em regime, mola assentada):

  | Carro | Rolagem (°/g) | Arfagem (°/g) | Rolagem a 0,9 g | Arfagem a 1 g de freada |
  | --- | --- | --- | --- | --- |
  | padrão | 3,12 | 2,44 | 2,81° | 2,44° |
  | Fusca | 3,68 | 2,68 | 3,09° (batente) | 1,36° (batente) |
  | Fórmula 1 | 2,50 | 1,56 | 2,25° | 1,31° |
  | picape cabine dupla | 3,71 | 1,91 | 2,72° (batente) | 1,54° (batente) |
  | RX-7 | 2,70 | 2,15 | 2,43° | 1,75° |

- `tests/body-attitude.test.ts`, 9 casos:
  - sentido da rolagem e da arfagem;
  - regime igual ao alvo estático;
  - um único sobressinal ao voltar ao nível;
  - batente em cinco combinações até 1,5 g;
  - suspensão macia rola mais;
  - faixa por g em todos os presets;
  - resumo sem curso é recusado;
  - curso visível no resumo.
- `npm test` e `npm run build`: ver o [CHANGELOG](../../CHANGELOG.md).
- **No navegador** (15/12/2026, Chrome do app com SwiftShader, porta 3022):
  - o Dirigir roda com o código novo, sem erro no console;
  - o carro padrão fez curvas a 0,7 g e freou a 0,9 g com as rodas no chão;
  - a inclinação de 2° a 3° aparece, mas as capturas não separam a rolagem da guinada do carro em relação à câmera (a placa pende para o mesmo lado da guinada nas duas curvas). O sentido e a intensidade ficam provados pelos testes.
- **Não verificado:** a sensação em GPU real, que fica com o mantenedor.
