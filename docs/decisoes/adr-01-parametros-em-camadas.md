# ADR-01 — Parâmetros em três camadas por composição de capacidades

- **Status:** aceita (evidência: `tests/schema-and-validation.test.ts`, `tests/determinism.test.ts`, `tests/architecture.test.ts`)
- **Data:** 03/12/2026
- **Revisar se:** uma família precisar mudar o significado (não só o limite) de uma chave de módulo.

## Contexto

Cada veículo precisa do máximo de opções, mas só compartilha o que faz sentido em comum. Uma roda de carro e uma de carroça têm diâmetro de aro; um casco não tem. Requisitos do mantenedor:

- nenhuma família importa outra; módulos não conhecem famílias;
- o schema final é composto de forma explícita no registro;
- alterar um parâmetro de um módulo não muda a randomização de outro;
- estender o `ParameterDefinition` do PropCraft, sem formato novo.

## Alternativas

| Opção | Como seria | Por que não (ou sim) |
| --- | --- | --- |
| Herança (`Vehicle → GroundVehicle → Car`) | Schema herdado por classe | Árvore única não cabe em capacidades cruzadas (avião tem rodas **e** asas). Mudança na base vaza para todos. |
| Mixins | Funções que acrescentam chaves ao schema | Ordem de aplicação implícita, colisão de chaves silenciosa, difícil saber o dono de uma chave. |
| ECS | Entidades com componentes em runtime | Resolve simulação, não autoria de parâmetros. Exige runtime, sistemas e serialização próprios: superdimensionado para um gerador headless. |
| **Composição por capacidades** (escolhida) | Base + lista explícita de módulos + camada da família, unidos por `composeVehicleSchema` | Dono explícito por namespace, composição verificável em teste, módulos reutilizáveis sem conhecer famílias. |

## Decisão

1. **Camada 1 — base universal** (`src/model/modules/base.ts`, namespace `base.*`): escala, paleta, acabamento global, desgaste/sujeira/ferrugem, pivô e eixo frontal. `seed`, `style` e `lod` continuam campos da receita, como no PropCraft.
2. **Camada 2 — módulos de capacidade** (`src/model/modules/<id>.ts` + `src/generators/modules/<id>.ts`): cada um com `id`, `version`, `namespace`, schema, tipos de socket e geometria própria. Ex.: `wheel-set` → `wheels.*`.
3. **Camada 3 — família** (`src/model/families/<categoria>/<família>.ts`): chaves próprias (`car.*`), layout dimensional, validação semântica e a **chamada explícita** `composeVehicleSchema(BASE, [módulos + overrides], família)`.
4. **Overrides só estreitam**: `min`/`max` mais apertados, outro `defaultValue`, subconjunto de `choices`. Ampliar limite, trocar tipo ou criar chave no namespace do módulo falha na composição (`SchemaCompositionError`).
5. **`ParameterDefinition` estendido**, não substituído: ganhou `owner` (camada dona) e o tipo `part` (escolha de parte em cards) com `choices[].description/icon`, `previewTags` e `previewView`. `subSeedComponent` passa a ser `<owner>:<componente>`.
6. **Sub-seeds**: randomização sorteia cada chave com `createComponentRng(seed, família, versão, "<subSeedComponent>:<chave>")` (herdado do PropCraft); texturas e detalhes de cada módulo usam `deriveSubSeedInt(seed, <id do módulo>, <versão do módulo>, componente)`. Nenhuma das duas depende de parâmetros de outro módulo.
7. **Versão**: a família incrementa `generatorVersion` sempre que ela ou qualquer módulo composto mudar a saída; os metadados listam a versão de cada módulo.

## Consequências

- O inspetor agrupa seções por dono e oferece "randomizar só esta seção" (`recipe.randomize { owner }`).
- Uma família nova escreve apenas a camada 3 e os sockets; o teste de arquitetura impede importar outra família.
- Extensão prevista e ainda não implementada: overrides da camada base (ex.: barco restringir `base.pivotMode` a opções sem eixo traseiro).

## Reversão

Se uma família precisar de semântica diferente para uma chave de módulo, o caminho é um módulo novo (ou versão nova do módulo), não um override mais permissivo.
