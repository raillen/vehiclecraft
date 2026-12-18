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
- **A UI segue o layout aprovado do VehicleCraft Studio sobre os tokens do PropCraft** (`src/styles.css`, `src/ui/`): barra superior fixa (`h-12`) com marca, métricas, busca (`Ctrl+K`/`/`), `Restaurar`, ajuda (`?`), tema claro/escuro e `Exportar 3D`; viewport 3D em tela cheia com pílula superior central (desfazer/refazer, `Ocultar UI`, `Estilo`, `Estúdio`, `Perspectiva / Orto`), bússola `N/E/S/W`, barra inferior esquerda agrupada (Pan/Orbit, zoom/enquadrar, captura PNG, animações, rotação automática, grade/wireframe/overlays) e dock inferior direito (`Aleatório`, `Arquivo ▾`; o botão `Dirigir` está desligado por `DRIVE_MODE_ENABLED = false` em `src/model/settings.ts`, que também esconde a entrada pela sala do dinamômetro); painel único "Personalização" com 5 abas (`Modelos`, `Carroceria`, `Equipamentos`, `Pintura`, `Animação`), cards de parte e rádio segmentado. `Dirigir` e o dinamômetro são telas cheias que escondem essa interface; o Dirigir só volta ao estúdio pelo `Sair` do menu de pausa (ADR-25). Antes de mexer em UI, confira no Chrome headless + SwiftShader; veja [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#interface).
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
| **Juiz do gauntlet** | Depois de cada iteração do [gauntlet](docs/gauntlet/README.md) | `docs/gauntlet/JUIZ.md`, `RUBRICA.md`, `PEDIDOS.md`, PLANO e RELATORIO da iteração, diff | `VEREDITO-k.md` + linha em `placar.json`, com capturas próprias | Instância nova a cada veredito; só lê e roda comandos; não edita código nem vê o raciocínio do implementador. |
| **Juiz confirmador** | Quando um veredito dá 10 | As mesmas do juiz, sem o veredito anterior | `CONFIRMACAO.md` + linha em `placar.json` | Outra instância nova, de preferência de outro modelo; não vê a nota do primeiro juiz antes de dar a sua. |
| **Pesquisador** | Ondas de pesquisa do gauntlet ou defeito travado | PLANO da onda + docs de pesquisa existentes | Dossiê em `docs/research/` com fonte por afirmação | Não altera código; número sem fonte é marcado como hipótese. |

## Gauntlet

O trabalho de qualidade segue o gauntlet: cada iteração é julgada por um juiz independente com nota de 0 a 10, até um 10 confirmado. A rubrica e as instruções do juiz de cada trilho são congeladas; só o mantenedor as altera. Há dois trilhos; **ao retomar, leia primeiro o ESTADO do trilho em que vai trabalhar**:

| Trilho | Processo | Estado | Escopo |
| --- | --- | --- | --- |
| Estúdio (modelagem) | [docs/gauntlet/README.md](docs/gauntlet/README.md) | [docs/gauntlet/ESTADO.md](docs/gauntlet/ESTADO.md) | gerador TS, peças, estilos, LODs |
| Jogo C++ (`game/`) | [docs/gauntlet/jogo/README.md](docs/gauntlet/jogo/README.md) | [docs/gauntlet/jogo/ESTADO.md](docs/gauntlet/jogo/ESTADO.md) | desempenho em GPU de 2014 (soberano), gráfico e física do jogo nativo |

Os papéis de juiz, confirmador e pesquisador da tabela acima valem para os dois trilhos, cada um com os arquivos do próprio trilho. No trilho do jogo, o implementador é o DeepSeek V4.1 Flash 1214 e o juiz é o Opus 5.5 high. O limite de 2 subagentes simultâneos é somado entre os dois trilhos.

## Skills

Em `.agents/skills/`: clean-code, lang-typescript, architecture-quality, refactoring, testing-quality, redesign-ui, accessibility, lang-css, nd-explain, docs-governance, living-docs-governance, generate-agents-md (copiadas do PolyCraft com apêndice do projeto), as do game C++ copiadas do sistema com o mesmo apêndice — engineering-standards, lang-cpp, clang-context-indexing, rendering-3d, rendering-2d, lang-c, lang-glsl, performance-native, memory-management, concurrency-quality, error-handling, benchmarking, game-engine-architecture, physics-tuning, physics-testing, physics-collision, shaders, shader-programming, asset-pipeline, input-systems, camera-systems, audio-engineering, game-ui-ux, multiplayer-networking, realtime-synchronization, serialization, steam-publish, supply-chain-security — e as do projeto: **vehicle-family-authoring**, **vehicle-module-authoring**, **procedural-material-porting**, **part-card-thumbnails**, **cpp-game-development** (padrão de games em C++ — stack do ADR-34 + template/agentes em `cpp-game-kit/`; carregar sempre que o trabalho envolver o game em C++).

README = mapa e comandos; ROADMAP = estado e aceite; CHANGELOG = histórico factual; AGENTS = constituição; docs = especificações. Atualize os documentos afetados no mesmo trabalho.

## Verificação

`npm test` e `npm run build` sempre. Para geometria e UI, verifique também no navegador com WebGL (uma sessão por vez). Sem GPU, use Chrome headless com SwiftShader (`--use-angle=swiftshader --enable-unsafe-swiftshader`). Registre o que não pôde ser verificado.

## Padrão de engenharia

Antes de escrever ou revisar código, carregue a skill `engineering-standards` (em `.agents/skills/engineering-standards/`). As regras deste arquivo têm precedência; a skill preenche o que ele omite.
