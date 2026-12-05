# ADR-13 — Perfil lateral do teto por pontos de controle

- **Status:** aceita (evidência: `tests/profile.test.ts` — 5 casos sobre 19 presets e 15 combinações carroceria × traseira; capturas Chrome + SwiftShader de 05/12/2026: compacto, sedã, SUV, picape e hatch em ¾)
- **Complementa:** [ADR-08](adr-08-carroceria-loft.md) (o teto continua sendo a altura de estação do loft).
- **Revisar se:** um blueprint por carroceria for medido (protocolo do dossiê, Apêndice C.6), ou se o para-brisa precisar ser curvo.

## Contexto

O teto era uma parábola simétrica entre o topo do para-brisa e o topo do vidro traseiro, com queda de no máximo 2,2 cm. O ápice caía no meio do teto: 67–73 % do comprimento a partir da frente nos hatches, contra 42–50 % no dossiê (Apêndice C.2). Teto chapado, sem a descida para a traseira que distingue hatch, perua e SUV. O plano (2.3) pedia um `SideProfile` por Bézier cúbico substituindo também capô e `REAR_ANGLES`.

Medindo os 19 presets antes de mudar: cowl, nariz e fim do teto já caem nas faixas; o que estava fora era o ápice e a queda traseira. Nariz e cintura baixos em SUV e picape vêm dos parâmetros dos presets, não da forma da curva (item 2.2).

## Decisão

1. **Pontos de controle como dados** em `src/model/families/ground/car/profile.ts` (`ROOF_PROFILE`, por carroceria × traseira): posição do ápice em % do comprimento (meio da faixa C.2) e queda do ápice até o topo do vidro traseiro em fração da altura da cabine. Os anos 80 usam 60 % da queda; frente quadrada com traseira reta, 50 %.
2. **Ápice** (`layout.zRoofApex`): o alvo da faixa quando o teto o alcança; se o topo do para-brisa já passou da faixa, logo atrás dele (12 % do teto, ou o filete); nunca nos 35 % traseiros.
3. **Teto em dois arcos parabólicos** que se encontram com inclinação zero no ápice (exatamente `yRoof`). A quina dianteira mantém a queda suave de antes; a traseira cai pela tabela (inclinação ≤ 0,2 na quina).
4. **Filetes de Hermite cúbico** nas quinas do para-brisa e do vidro traseiro, casando altura e inclinação nas duas pontas. Entre dois planos é idêntico ao filete quadrático anterior; ao lado do arco elimina a quina que o quadrático deixava (salto de inclinação 0,028 no carro base).
5. **Para-brisa e vidro traseiro continuam planos.** `windshieldZAt`, `rearZAt` e o módulo `glazing` dependem disso; um Bézier único cowl → ápice → fim do teto curvaria o vidro.

## Consequências

- O ápice foi de 67–73 % para 47–58 %; picapes, sedãs, perua, F1 e elétrico dentro da faixa; hatches a 53–58 %, limitados pelo topo do para-brisa (44–54 %). Encurtar o para-brisa é parâmetro (inclinação, dash-to-axle: itens 2.2/2.4), não forma.
- Queda traseira de 0,9 cm (cupê dos anos 80) a 7,7 cm (SUV inclinado).
- `generatorVersion` 5: geometria do teto e sementes de textura mudam; receitas antigas migram com `RECIPE_MIGRATED`.
- O preset `abandonado` ganhou as molduras das portas dianteiras: a janela cresceu o bastante para o recuo da moldura caber.
- Os valores da tabela são faixas de projeto (⚠️, sem blueprint medido) e estão marcados com `shortcut:` no código.

## Reversão

`ROOF_PROFILE` com `rearDropRatio` 0 e `apexFraction` no meio do teto reproduz a simetria antiga (os filetes de Hermite ficam).
