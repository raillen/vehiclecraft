# ADR-05 — Coordenadas, pivô do veículo e pivôs nomeados

- **Status:** aceita (evidência: `tests/car.test.ts` — pivôs na origem do nó, conversões de pivô/eixo/escala; `tests/export-and-materials.test.ts` — translação do nó = origem do pivô)
- **Revisar se:** um consumidor exigir hierarquia aninhada (esterço com caster/KPI real, suspensão).

## Decisão

1. **Sistema interno**: metros, mão direita, **+Y para cima, +Z para a frente do veículo, +X para a esquerda do motorista** (convenção glTF: a frente do asset olha para +Z).
2. **Origem interna**: no chão (y = 0), no centro do entre-eixos (z = 0), na linha de centro (x = 0).
3. **Conversão única no fim** (`src/generators/shared/assembly.ts`): `base.pivotMode` (`ground-center`, `rear-axle`, `bounds-center`), `base.forwardAxis` (`+z`, `-z`, `+x`, `-x`) e `base.scaleMultiplier` são aplicados uma vez a malhas, nós, pivôs, sockets e contatos. A geometria relativa não muda.
4. **Pivôs nomeados** (`NamedPivot`): `id`, `kind` (rotation/translation), `role` (`wheel-spin`, `wheel-steer`, `door-hinge`, `hatch-hinge`, `propeller-spin`, `rotor-spin`, `rudder`, `aileron`, `landing-gear`, `handlebar-steer`), `origin`, `axis`, `limits` (graus ou metros; ±360 = sem batente) e `partIds`.
5. **Invariante**: toda peça listada em `partIds` tem a origem do nó **exatamente** em `origin`. Assim, um consumidor gira o nó sem recentralizar. No GLB, cada peça é um nó com `translation` = origem.
6. Sem animação. Pivôs só são declarados para peças que existem como nós próprios (portas do hatch ainda não são peças separadas, então não há `door-hinge` no slice).

## Consequências

- Hierarquia plana (raiz → peças). Esterço e giro compartilham a origem no centro do cubo: simplificação registrada como `shortcut:` em `generators/modules/wheel-set.ts`.
- `bounds-center` é calculado; os demais pivôs vêm de âncoras declaradas pela família (`pivotAnchors`).
