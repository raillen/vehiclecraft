---
name: vehicle-family-authoring
description: Especificar e implementar uma família de veículo do VehicleCraft (ex.: ground.motorcycle) a partir da ficha, compondo módulos de capacidade sem importar outra família.
---

# Autoria de família de veículo

## Gatilho

Pedido para especificar ou implementar uma família do catálogo (`docs/vehicles/README.md`), ou para promover um esqueleto de ficha a "especificada".

## Entradas obrigatórias

AGENTS.md · `docs/vehicles/FOUNDATION.md` · a ficha da família · as fichas dos módulos que ela usa · `tests/car.test.ts` como modelo.

## Passos

1. **Ficha primeiro.** Complete as 10 seções do `TEMPLATE.md`: referências reais com link, anatomia (`partId`, tags, dono, motor), chaves `<ns>.*` com limites e unidade, overrides de módulo (só estreitam), regras semânticas com `relatedPaths`, ≥ 5 presets, sockets com fórmulas, materiais, orçamento por LOD, aceite. Se um módulo necessário não existir ou não tiver o socket certo, **pare** e abra o trabalho de módulo (skill `vehicle-module-authoring`).
2. **Model** (`src/model/families/<cat>/<família>.ts`): schema com `owner = '<cat>.<família>'` e `subSeedComponent = '<id>:<componente>'`; `composeVehicleSchema(BASE_MODULE, [...], {...})`; defaults; `create…Recipe`; layout dimensional **puro**; `validate…Semantics` com mensagens didáticas.
3. **Gerador** (`src/generators/<cat>/<família>/`): corpo com os motores de `generators/shared`; ofertas de sockets tipados; chamada a cada builder de módulo; `SocketRecord` com ocupação; `assembly.finalize` com `pivotAnchors`, `modules` e orçamento por LOD.
4. **Registro**: descritor em `src/generators/registry.ts`; `implemented: true` em `src/model/catalog.ts`; presets em `src/model/presets.ts`.
5. **Testes** `tests/<família>.test.ts`: presets × LOD sem erro e dentro do orçamento, LOD decrescente, módulos usados, dimensões = parâmetros, pivôs na origem dos nós, ocupação de sockets, convenções universais, ≥ 30 receitas aleatórias sem erro.
6. **Verificar**: `npm test`, `npm run build`, capturas WebGL (navegador ou Chrome headless + SwiftShader) de presets em 3 vistas.
7. **Documentar**: ficha (estado, números medidos), ROADMAP, CHANGELOG.

## Checklist

- [ ] Nenhum import de outra família (gate de arquitetura passa).
- [ ] Toda escolha de parte é `type: 'part'` com `description`, `icon`, `previewTags`, `previewView`.
- [ ] Nenhum `Math.random`, DOM, Three.js ou relógio no model/generators.
- [ ] Todo socket oferecido aparece em `metadata.sockets` com `occupied` correto.
- [ ] Mensagens de erro em português com `hint` e todos os `relatedPaths`.
- [ ] Ficha e ROADMAP só marcam o que tem evidência.
