# ADR-10 — Aleatoriedade coerente por arquétipo

- **Status:** aceita (evidência: `tests/determinism.test.ts` — 40 sorteios com comprimento travado sem erro; sonda de 200 sorteios × 3 LODs sem erro de geometria após a correção do para-choque)
- **Revisar se:** uma família nova não couber em "carroceria + época", ou o mantenedor quiser sorteio guiado por referência real (modelo/ano).

## Contexto

Na v0.1 cada parâmetro era sorteado de forma independente dentro do seu limite. Resultado: picape de 3,4 m, sedã com aro 13 e para-brisa de esportivo, combinações que nenhum carro real tem.

## Decisão

1. Cada definição pode declarar `randomOrder`, `randomRangeWhen(parâmetros)` (faixa triangular condicionada) e `randomWeightsWhen(parâmetros)` (pesos condicionados). Esses campos só entram por override da família e só estreitam (ADR-01).
2. O sorteador percorre as chaves por `randomOrder`; cada valor sorteado já vale para as faixas das chaves seguintes. Sub-seed por chave continua igual (ADR-01, §3 da Fundação), então travar uma chave não muda o sorteio das outras.
3. `ground.car` sorteia primeiro carroceria e época; depois proporções pelo envelope da carroceria e estilo pelo envelope da época (`archetypes.ts`).
4. Depois do sorteio aplica-se `normalizeParameters` (paridade de portas, kammback) e a validação semântica; se falhar, tenta novas sub-seeds até um limite e devolve diagnóstico se não achar.

## Consequências

- Sorteios parecem carros de verdade e continuam determinísticos.
- Funções ficam no modelo; agentes recebem só o resultado avaliado (`describeChoices` remove regras e envia `available`).
