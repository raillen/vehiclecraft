---
name: vehicle-module-authoring
description: Criar ou evoluir um módulo de capacidade compartilhado do VehicleCraft (wheel-set, hull, wing-set...) que várias famílias compõem sem que o módulo conheça nenhuma delas.
---

# Autoria de módulo de capacidade

## Gatilho

Uma família precisa de capacidade que nenhum módulo oferece, ou um módulo existente precisa de variante nova (ex.: rodado duplo em `wheel-set`).

## Padrão de engenharia

Antes de escrever código, carregue também a skill global `engineering-standards`. O `AGENTS.md`, o [`CLEAN_CODE.md`](../../../docs/CLEAN_CODE.md#padrão-de-engenharia-global) e os ADRs vencem quando divergem dela. Em resumo: chave nova escreve a unidade por extenso (`springRateNewtonsPerMeter`), sem números mágicos, no máximo 3 parâmetros por função.

## Passos

1. **Ficha** em `docs/vehicles/modules/<id>.md` no nível de `wheel-set.md`: escopo, referências, schema (`<ns>.*` com limites **largos** — famílias estreitam), sockets consumidos (interfaces TypeScript), derivados puros, geometria por LOD, materiais, peças e tags, pivôs, testes.
2. **Model** `src/model/modules/<id>.ts`: `<ID>_MODULE_ID`, `<ID>_MODULE_VERSION`, interfaces de socket, derivados puros, schema com `owner = '<id>'` e `subSeedComponent = '<id>:<componente>'`, objeto `CapabilityModuleSchema`.
3. **Gerador** `src/generators/modules/<id>.ts`: `build<Nome>(context, sockets…) → ModuleBuildOutput` (`parts`, `pivots`, `occupiedSocketIds`, `groundContacts`). Sementes só por `deriveComponentSeed(context, ID, VERSION, componente)`. Peças com `ownerModule = ID`.
4. **Nunca** importe `model/families` ou `generators/<cat>/…` nem escreva IDs de família (gate de arquitetura).
5. **Evolução**: mudou a saída para a mesma receita → `VERSION + 1` e `generatorVersion + 1` em toda família consumidora; registre no CHANGELOG.
6. **Testes**: composição (namespace, overrides), isolamento de sub-seed contra os demais módulos de uma família consumidora, ocupação de sockets, pivôs na origem.

## Checklist

- [ ] Sockets descrevem **onde** e **quanto espaço**; o módulo nunca calcula posições na carroceria.
- [ ] Formas ficam dentro dos limites do socket.
- [ ] Toda escolha de parte é `type: 'part'`.
- [ ] Ficha do módulo e tabela de `docs/vehicles/modules/README.md` atualizadas.
