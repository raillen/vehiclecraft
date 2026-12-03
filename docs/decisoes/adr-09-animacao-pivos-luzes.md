# ADR-09 — Animação por pivôs aninhados, canais de luz e pose de sessão

- **Status:** aceita (evidência: `tests/export-and-materials.test.ts` — posição mundial pela hierarquia do GLB = transform da peça; `tests/commands.test.ts` — `pose.*`; capturas WebGL de 3 carrocerias abertas)
- **Revisar se:** um consumidor precisar animar cor/intensidade de material (aí `KHR_animation_pointer` com plugin), ou uma família precisar de juntas não lineares (suspensão, braço articulado).

## Contexto

O usuário pediu portas, porta-malas, teto solar, faróis, luzes e pneus animáveis. A v0.1 tinha só pivôs de roda, sem hierarquia, e peças soltas no nó raiz (ADR-05).

## Decisão

1. **Pivô** (`NamedPivot`): `kind` (rotação/translação), `role`, `origin`, `axis`, `limits` e `parentPivotId`. Esterço é pai do giro (`wheel.front.left.steer` → `.spin`).
2. **Peças presas** por `attachGroup`: um painel e tudo o que vai nele (vidro, maçaneta, lanterna da tampa) entram no `partIds` do pivô. A peça vai para baixo do pivô mais profundo que a contém.
3. **Canais de luz** (`LightChannel`): função (`low-beam`, `brake`, `indicator-left`…), peças emissoras, `defaultOn`, `blinks`. Ligar/desligar = escala 1/0 do nó do emissor; a lente e a carcaça continuam visíveis.
4. **Clipes padrão** (`buildStandardAnimations`) gerados a partir de pivôs e canais: abrir cada tipo de abertura, girar rodas, esterçar, cada função de luz, setas e pisca-alerta. Qualquer família ganha o mesmo vocabulário.
5. **GLB**: raiz → nós de pivô (translação relativa ao pivô pai) → nós de peça; clipes como canais `rotation`/`translation` dos pivôs e `scale` dos emissores. Canais desligados por padrão saem com escala 0.
6. **Pose de sessão** (`VehiclePose`: valores por pivô, luzes, rodas girando) fica fora da receita: não muda geometria, seed, histórico nem exportação. Comandos `pose.get`, `pose.set`, `pose.reset`; a UI tem a aba "Animação".

## Alternativas rejeitadas

- **`KHR_animation_pointer` para emissão**: o three.js não carrega sem plugin ([needle-tools](https://github.com/needle-tools/three-animation-pointer)); escala funciona em qualquer leitor glTF.
- **Pose dentro da receita**: abrir uma porta viraria passo de undo e mudaria o hash da receita.

## Consequências

- Viewport e GLB usam a mesma hierarquia (`buildPartsGroup` com pivôs).
- Peças em painel móvel têm a origem do nó na dobradiça; emissores, no próprio centro.
- O giro da roda não é valor de pose (é movimento contínuo): `wheelsSpinning`.
