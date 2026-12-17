# Contrato de assets — gerador ⇄ game (ADR-34)

O gerador (hoje TypeScript; amanhã, ver `docs/roadmap/gerador-cpp.md`) e o
game C++ se falam **só** por este contrato. Nenhum dos dois importa o outro.

## O que atravessa

| Peça | Formato | Identificação |
|---|---|---|
| Malha, hierarquia de pivôs, materiais, animações | GLB 2.0 | pivôs nomeados na origem do nó (ADR-05) |
| Veículo: receita, resumo de física, pivôs, materiais | JSON | campo de contrato `vehiclecraft.vehicle`, **versão 1** |
| Circuito: traçado, largada, superfícies | JSON | campo de contrato `vehiclecraft.circuit`, **versão 1** |

Resumo de física é o subconjunto que o sim consome (peso, suspensão, tração,
motor — o mesmo que hoje vai em `metadata.physics` / `extras.vehiclecraft.physics`
no GLB, ADR-21/29/31). O GLB continua sendo a verdade visual; o JSON do veículo
continua sendo a verdade de parâmetros. Divergência entre os dois é erro de
contrato, não ajuste de última hora no game.

## Regras de versão

1. Todo JSON do contrato carrega nome e versão (`vehiclecraft.vehicle` v1,
   `vehiclecraft.circuit` v1). O consumidor rejeita versão que não conhece
   com erro claro — nunca tenta "interpretar" versão futura.
2. Mudou o contrato? Bump nos dois lados **no mesmo trabalho**: exportador e
   consumidor, com teste dos dois lados (`docs/game/` e a suíte do gerador).
3. Campo novo opcional com padrão seguro pode entrar na mesma versão;
   campo removido, renomeado ou com semântica nova exige versão nova.
4. O game valida o JSON na borda (esquema + faixas) e só então converte para
   os tipos do sim. JSON inválido nunca vira estado parcial.

## Onde mora

- Exportador no gerador: `src/export/` (mais `scripts/export-game-assets.ts`).
- Consumidor no game: leitura GLB via `gltfio` no render; JSON via
  nlohmann/json na borda do `app`/`server`, nunca dentro do sim.
- Especificação viva do contrato no game: `docs/game/README.md`.
