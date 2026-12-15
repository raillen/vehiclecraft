# VehicleCraft Studio

Estúdio web de veículos 3D procedurais, modulares, determinísticos e exportáveis — família do [PropCraft](https://github.com/raillen/propcraft).

## Antes de implementar

1. Leia [README](README.md), [ROADMAP](ROADMAP.md) e as entradas pertinentes do [CHANGELOG](CHANGELOG.md).
2. Leia [Fundação](docs/vehicles/FOUNDATION.md), a ficha da família em [docs/vehicles/families/](docs/vehicles/README.md) e as fichas dos módulos que ela usa em [docs/vehicles/modules/](docs/vehicles/modules/README.md). Isso deve bastar: se faltar informação, **pare e registre a lacuna na ficha** em vez de adivinhar.
3. Consulte [arquitetura](docs/ARCHITECTURE.md), [clean code](docs/CLEAN_CODE.md) e os [ADRs](docs/decisoes/README.md) antes de mudar contratos.

Decisões locais e reversíveis: decida e registre. Pare e pergunte ao mantenedor antes de: mudar a stack base, escolher caminho de arquitetura que condiciona o resto, ou seguir quando dois requisitos se contradizem.

## Normas obrigatórias

- TypeScript estrito (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`); entradas externas como `unknown` validadas na borda; sem `any` nem `@ts-ignore`.
- **Três camadas de parâmetros** (ADR-01): base universal (`base.*`), módulos de capacidade (namespace próprio), família (`<família>.*`). Nenhuma família importa outra. Módulos não conhecem famílias. A composição é explícita em `composeVehicleSchema`; overrides só estreitam.
- **Determinismo headless**: `model`, `core`, `generators` e `export` sem DOM, Three.js, `Math.random`, relógio ou hash com `sin()`. Sub-seeds por (seed, dono, versão do dono, componente).
- **Toda escolha de parte é `type: 'part'`** e aparece como grade de cards com miniatura (ou ícone SVG), nunca dropdown. Valores contínuos usam slider, toggle ou cor.
- **A UI segue o layout aprovado do VehicleCraft Studio sobre os tokens do PropCraft** (`src/styles.css`, `src/ui/`): barra superior fixa (`h-12`) com marca, métricas, busca (`Ctrl+K`/`/`), `Restaurar`, ajuda (`?`), tema claro/escuro e `Exportar 3D`; viewport 3D em tela cheia com pílula superior central (desfazer/refazer, `Ocultar UI`, `Estilo`, `Estúdio`, `Perspectiva / Orto`), bússola `N/E/S/W`, barra inferior esquerda agrupada (Pan/Orbit, zoom/enquadrar, captura PNG, animações, rotação automática, grade/wireframe/overlays) e dock inferior direito (`Dirigir`, `Aleatório`, `Arquivo ▾`); painel único "Personalização" com 5 abas (`Modelos`, `Carroceria`, `Equipamentos`, `Pintura`, `Animação`), cards de parte e rádio segmentado. `Dirigir` e o dinamômetro são telas cheias que escondem essa interface; o Dirigir só volta ao estúdio pelo `Sair` do menu de pausa (ADR-25). Antes de mexer em UI, confira no Chrome headless + SwiftShader; veja [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#interface).
- **Toda opção é comando** do registro (`src/agent/commands.ts`); a UI é cliente. Cada comando tem teste de sucesso e de erro.
- Toda família tem pivôs nomeados na origem dos nós, sockets tipados, bounds, materiais, diagnósticos didáticos em português (`message`, `hint`, `path`, `relatedPaths`), orçamento por LOD e teste de exportação.
- Materiais novos seguem ADR-02 (CPU, bake no GLB) e a skill `procedural-material-porting`, com atribuição em [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md).
- Nenhuma dependência nova sem justificar custo e licença em ADR.
- Nunca declare pronto ou testado algo que não foi verificado; registre comandos e resultados.

## Papéis de subagente

Use subagentes só para estas tarefas concretas. Cada um recebe apenas os arquivos listados.

| Papel | Quando | Entradas | Saída | Limites |
| --- | --- | --- | --- | --- |
| **Implementador de família** | Uma ficha de família está "especificada" | AGENTS.md, FOUNDATION, ficha da família, fichas dos módulos, `tests/car.test.ts` como modelo | Arquivos `model/families/…`, `generators/<cat>/<família>/…`, presets, `tests/<família>.test.ts`, registro e catálogo atualizados; `npm test` e `npm run build` verdes | Não altera módulos, base, contratos nem outra família. Lacuna na ficha → para e reporta. |
| **Autor de módulo** | Uma família precisa de capacidade nova | FOUNDATION, ficha do módulo, skill `vehicle-module-authoring` | `model/modules/<id>.ts`, `generators/modules/<id>.ts`, ficha atualizada, testes de isolamento | Não importa nem cita famílias. Mudança de módulo existente = bump de versão e de `generatorVersion` das famílias consumidoras. |
| **Revisor de contratos** | Antes de aceitar mudança em `model/assets/*`, módulos ou registro | Diff + ADR-01/05 + FOUNDATION | Lista de quebras de contrato, overrides que ampliam, chaves fora de namespace, pivôs fora da origem | Só lê; não edita código. |
| **Verificador de docs** | Ao fim de cada entrega | Diff + docs afetados | Links quebrados, estado divergente entre ROADMAP/ficha/código, números sem evidência | Só lê; propõe correções. |

## Skills

Em `.agents/skills/`: clean-code, lang-typescript, architecture-quality, refactoring, testing-quality, redesign-ui, accessibility, lang-css, nd-explain, docs-governance, living-docs-governance, generate-agents-md (copiadas do PolyCraft com apêndice do projeto) e as do projeto: **vehicle-family-authoring**, **vehicle-module-authoring**, **procedural-material-porting**, **part-card-thumbnails**, **rust-game-development** (padrão de games em Rust — stack do ADR-33 + template/agentes em `rust-game-kit/`; carregar sempre que o trabalho envolver o game em Rust).

README = mapa e comandos; ROADMAP = estado e aceite; CHANGELOG = histórico factual; AGENTS = constituição; docs = especificações. Atualize os documentos afetados no mesmo trabalho.

## Verificação

`npm test` e `npm run build` sempre. Para geometria e UI, verifique também no navegador com WebGL (uma sessão por vez). Sem GPU, use Chrome headless com SwiftShader (`--use-angle=swiftshader --enable-unsafe-swiftshader`). Registre o que não pôde ser verificado.

## Padrão de engenharia

Antes de escrever ou revisar código, carregue a skill `engineering-standards` (global, em `~/.claude/skills/`). As regras deste arquivo têm precedência; a skill preenche o que ele omite.
