# Onda 00 — Relatório da iteração 1 (itens 2 a 5 do PLANO)

Só fatos: o que mudou, o que foi rodado, os números medidos e o que não foi verificado. Sem nota. A linha de base (item 6 do PLANO) e os itens 1 do PLANO não fazem parte deste relatório.

Ambiente de todas as medições: esta máquina (Linux, 12 CPUs), Node v26, Chrome 159 headless com SwiftShader (sem GPU), dev server Vite em `http://127.0.0.1:3020/` (já estava de pé; não foi derrubado), TypeScript 7.0.2.

## 1. O que mudou

| Item do PLANO | Mudança |
| --- | --- |
| 3 | `tools/capture/capture.ts` agora carrega o núcleo Manifold (`loadSolidKernel`, ADR-35) antes de gerar. Antes não carregava, e qualquer LOD 0 com peça sólida falhava. |
| 2 | A sessão Chrome/DevTools foi extraída de `scripts/capture.mjs` para `scripts/capture-session.mjs`. `scripts/capture.mjs` ficou como cliente fino, com a mesma CLI. A sessão registra erros de console e exceções por tomada. |
| 2 | `scripts/gauntlet-capture.mjs` (CLI) e `scripts/gauntlet-matrices.mjs` (definição das matrizes). |
| 4 | Ambiente `env=zebra` em `tools/capture/zebra.ts`: faixas claras e escuras no estúdio e lataria trocada por material espelhado neutro. Só existe em `tools/capture/`; não toca `src/`. |
| 5 | Métrica pura em `tools/capture/image-difference.ts`, folhas de contato em `tools/capture/contact-sheet.ts`, ponte para a página em `tools/capture/capture-tools.ts` (`window.__CAPTURE_TOOLS__`, ativada por `?tools=1`). |
| 5 | Testes `tests/capture-image-difference.test.ts` (9) e `tests/capture-contact-sheet.test.ts` (7). |
| doc | Seção `## Ferramentas` em `docs/gauntlet/README.md`, antes de `## Documentos`. Nenhuma outra seção alterada. `RUBRICA.md`, `JUIZ.md`, `ESTADO.md`, `BACKLOG.md` e `placar.json` não foram tocados. |

Nada em `src/` foi alterado por esta onda (os arquivos de `src/` marcados como modificados no `git status` já estavam assim antes). Nenhuma dependência nova. Sem commit, push ou deploy.

### Arquivos

Criados: `scripts/capture-session.mjs` (194 linhas), `scripts/gauntlet-capture.mjs` (335), `scripts/gauntlet-matrices.mjs` (94), `tools/capture/capture-tools.ts` (117), `tools/capture/contact-sheet.ts` (162), `tools/capture/image-difference.ts` (96), `tools/capture/zebra.ts` (62), `tests/capture-contact-sheet.test.ts` (68), `tests/capture-image-difference.test.ts` (101), `docs/gauntlet/base/sentinelas/` (36 JPEGs), `docs/gauntlet/ondas/00-infraestrutura/contato/` (40 folhas).

Editados: `scripts/capture.mjs` (61 linhas), `tools/capture/capture.ts` (247), `docs/gauntlet/README.md` (seção Ferramentas).

### Como funciona (resumo)

- CLI: `node scripts/gauntlet-capture.mjs --matrix sentinelas|global|onda [--plano <arquivo>] [--out <dir>] [--contact-dir <dir>] [--compare | --approve] [--patch '<json>'] [--base <dir>] [--chrome <caminho>] [--w] [--h] [--quality] [--timeout] [--limit-fraction] [--limit-mean]`.
- Matriz `onda`: lê o bloco ` ```gauntlet-matrix ` (JSON) do PLANO indicado por `--plano`. Chaves aceitas por tomada: `preset`, `view`, `style`, `lod`, `open`, `env`, `eye`, `at`, `patch`.
- Saída: `captures/<matriz>/` (JPEGs 1000×600, qualidade 72) e `report.json` com resumo, folhas e uma entrada por tomada (status, problemas, segundos, triângulos, bytes, diferença). Código de saída ≠ 0 se qualquer tomada falhar, se uma folha passar de 400 KB ou se alguma tomada ficar acima do limite no `--compare`.
- Folhas: 3 colunas, miniatura de 400 px, 15 células por folha, JPEG ≤ 400 KB (qualidade desce de 0,9 a 0,26 até caber). Matrizes com mais de 15 tomadas agrupam por preset. Nome `<rótulo>_<preset|todas>_folha<n>.jpg`. Rótulo da célula em 2 linhas: preset · vista e estilo · LOD · ambiente.
- Métrica: por pixel, Δ = máx(|ΔR|,|ΔG|,|ΔB|); o pixel conta como mudado se Δ > 24. Uma tomada fica acima do limite se a fração de pixels mudados > 0,002 (0,2 %) ou a média de Δ nos três canais > 0,5.
- Base: `docs/gauntlet/base/<rótulo>/<nome>.jpg`; `--approve` grava só tomadas sem erro e não vale junto com `--compare`.
- Os scripts `.mjs` não importam TS: métrica, comparação, painel de diferença e folhas rodam na própria página (`window.__CAPTURE_TOOLS__`).

## 2. Comandos e resultados

### 2.1 Verificações estáticas e testes

| Comando | Resultado |
| --- | --- |
| `npx tsc --noEmit` | exit 0, sem saída |
| `npx tsc --noEmit` ad hoc sobre os 5 arquivos de `tools/capture/` (tsconfig fora do repositório, `typeRoots` apontando para `@types/node`) | exit 0 |
| `npx tsx --import ./tests/setup-solid-kernel.ts --test tests/capture-image-difference.test.ts tests/capture-contact-sheet.test.ts tests/architecture.test.ts` | 23 testes, 23 aprovados, 0 falhas (453 ms); refeito depois da última edição de `image-difference.ts` |
| `npm run build` | `built in 7.78s`; aviso preexistente de chunk > 500 kB; `dist/` não aparece no `git status` |
| paridade de triângulos `preset.apply` × `recipe.create` + `recipe.import` (Node) | `car.base` 50334 = 50334; `car.hot-hatch` 60373 = 60373 |

`npm test` completo **não foi rodado** (instrução do coordenador).

### 2.2 `--matrix sentinelas` (36 tomadas)

| Execução | Comando (resumo) | Resultado |
| --- | --- | --- |
| Aprovação da base | `--matrix sentinelas --approve --contact-dir docs/gauntlet/ondas/00-infraestrutura/contato` | exit 0; 36 ok, 0 erro; 36 aprovadas; 142,4 s; 6 folhas |
| Compare, 1ª vez | `--matrix sentinelas --compare` | exit 0; 36 ok; 0 acima do limite; 155,1 s |
| Compare, 2ª vez | `--matrix sentinelas --compare` | exit 0; 36 ok; 0 acima do limite; 169,2 s |

Folhas das sentinelas: 6, de 110.962 a 126.626 bytes (base 111.547; eletrico-urbano 121.488; hot-hatch 126.626; picape-cabine-dupla 110.962; suv-urbano 113.509; tuner-rx7 120.871). Nenhuma passou de 400 KB. Base gravada: 36 arquivos, 1364 KB em `docs/gauntlet/base/sentinelas/`.

### 2.3 Ruído medido e limite escolhido

Nas duas execuções de `--compare` contra a base aprovada, a fração máxima de pixels mudados foi 0 e a diferença média máxima de canal foi 0 nas 36 tomadas (renderização idêntica byte a byte nos limiares usados). O limite de 0,2 % de pixels e 0,5 de média foi **mantido**: com ruído medido 0, ele é uma folga para outras máquinas (arredondamento de GPU/driver), não um valor ajustado a ruído observado. O comentário em `DEFAULT_DIFFERENCE_LIMITS` registra isso.

### 2.4 Mudança plantada (36 tomadas)

| Tentativa | Patch | Resultado |
| --- | --- | --- |
| 1 | `{"base.primaryColor":"#d0021b"}` (o comando do PLANO) | exit 1; 178,1 s; **12 de 36 acima do limite**; 24 tomadas com diferença 0,00 |
| 2 | `{"base.palette":"custom","base.primaryColor":"#d0021b"}` | exit 1; 169 s; **36 de 36 acima do limite** (`ok 0, erro 0, acimaDoLimite 36, semBase 0`); 6 folhas, nenhuma > 400 KB |

Causa da tentativa 1 parcial: `resolvePalette` (`src/model/modules/base.ts`) usa as paletas nomeadas (`factory-classic`, `urban-pastel`, `utility`, `racing`, `midnight`) quando `base.palette` ≠ `custom` e ignora `base.primaryColor`. Os presets `base`, `hot-hatch`, `tuner-rx7` e `eletrico-urbano` usam paleta nomeada; só `suv-urbano` e `picape-cabine-dupla` reagiram ao patch só com a cor. O comando do PLANO (`base.primaryColor` sozinho) portanto **não** detecta todas as tomadas; o comando que detecta é o da tentativa 2, e é o que a seção Ferramentas do README documenta.

Tentativa 2, menor detecção: 1,19 % de pixels e média 3,80 (`base_rear-three-quarter_retro-ps1`), ou seja, acima dos dois limites (0,2 % e 0,5). Faixas por preset (fração de pixels mudados / média do canal):

| Preset | Fração | Média |
| --- | --- | --- |
| base | 1,2 % a 16,8 % | 3,8 a 6,5 |
| hot-hatch | 22,1 % a 24,3 % | 27,2 a 30,7 |
| suv-urbano | 20,0 % a 20,4 % | 20,1 a 25,1 |
| picape-cabine-dupla | 13,6 % a 18,4 % | 6,5 a 10,0 |
| tuner-rx7 | 20,5 % a 21,1 % | 23,7 a 28,1 |
| eletrico-urbano | 22,2 % a 24,2 % | 24,2 a 26,4 |

Os 36 painéis `[base | atual | diferença]` ficaram em `captures/sentinelas-plantado/diff/` (2064 KB, fora do git). Abri um painel: a região repintada aparece em vermelho no terceiro quadro. Os outros 35 não foram abertos um a um.

### 2.5 `--matrix onda` (PLANO da Onda 00)

Comando: `--matrix onda --plano docs/gauntlet/ondas/00-infraestrutura/PLANO.md --out captures/onda-00-infraestrutura --contact-dir docs/gauntlet/ondas/00-infraestrutura/contato`. Exit 0; 4 de 4 ok; 38 s (relatório: 37,4 s); 0 problemas de console; 1 folha de 89.440 bytes.

| Tomada | Segundos | Triângulos | JPEG (bytes) |
| --- | --- | --- | --- |
| hot-hatch · three-quarter · realistic-pbr · zebra | 11,70 | 60.389 | 53.502 |
| sedan-familiar · side · realistic-pbr · zebra | 8,24 | 57.041 | 40.228 |
| fusca · three-quarter · realistic-pbr · zebra | 8,83 | 51.049 | 48.136 |
| hot-hatch · rear-three-quarter · realistic-pbr · close-up | 6,54 | 60.389 | 36.405 |

A base `onda-00-infraestrutura` **não** foi gravada (sem `--approve`).

### 2.6 `--matrix global` (429 tomadas)

Comando: `--matrix global --contact-dir docs/gauntlet/ondas/00-infraestrutura/contato` (sem `--approve` e sem `--compare`).

| Métrica | Valor |
| --- | --- |
| Código de saída | 0 |
| Tomadas | 429 ok, 0 erro |
| Tempo total | **1477,1 s (24,6 min)** |
| Tempo por tomada | 2,38 a 6,24 s; média 3,43 s |
| Problemas de console/exceção | 0 |
| Presets | 11 |
| Folhas de contato | 33, de 132.787 a 292.624 bytes (soma 7.266 KB); nenhuma > 400 KB |
| JPEGs brutos | 14,8 a 47,0 KB cada; 13,5 MB no total (`captures/global/`, fora do git) |
| Triângulos LOD 0 (297 tomadas) | 23.352 a 60.389 |
| Triângulos LOD 1 (66 tomadas) | 10.763 a 18.993 |
| Triângulos LOD 2 (66 tomadas) | 6.811 a 9.620 |

Composição: 11 presets × 39 tomadas (8 vistas × 3 estilos = 24, pose aberta × 3 estilos = 3, LOD 1 e LOD 2 em `three-quarter` e `side` × 3 estilos = 12). Os 11 preset ids do global existem; **nenhum precisou de substituição**.

A pasta `docs/gauntlet/ondas/00-infraestrutura/contato/` tem 40 arquivos (6 sentinelas + 1 onda + 33 global), 7.960 KB no disco.

Leitura visual: abri `global_base_folha1.jpg` (15 tomadas): rótulos de duas linhas legíveis, as vistas side/front/back/top/three-quarter nos 3 estilos distinguíveis lado a lado. O corpo do preset `base` aparece vermelho em todas as vistas.

### 2.7 Zebra

Lido em `captures/onda-00-infraestrutura/hot-hatch_three-quarter_realistic-pbr_zebra.jpg`: faixas contínuas ao longo da lataria, curvatura legível, com moiré fino onde a curvatura é alta. Em `sedan-familiar_side_realistic-pbr_zebra.jpg` as faixas se interrompem em manchas brancas em bloco na lateral inferior; não investiguei se é defeito da superfície ou artefato do material/ambiente zebra.

## 3. Defeitos, limitações e observações

- **O comando de mudança plantada do PLANO detecta 12 de 36.** O patch `base.primaryColor` sozinho é ignorado pelas paletas nomeadas (seção 2.4). O README do gauntlet documenta o patch com `base.palette=custom`. O PLANO não foi alterado (arquivo congelado do escopo desta onda).
- **Edição de arquivo durante a captura derruba a página.** Editei `tools/capture/image-difference.ts` com uma captura em andamento; o HMR do Vite recarregou a página e a execução travou na tomada 2 de 36 (0,1 % de CPU, mais de 3 min). Matei só os processos que eu iniciei (node e Chrome daquela execução) e refiz a execução. O aviso está no README. Nenhuma edição em `tools/` ou `src/` ocorreu durante as execuções que valem como resultado.
- **Processos órfãos de Chrome:** a sessão agora trata `SIGINT` e `SIGTERM` (sai com 128 pelo caminho `exit`, que fecha o Chrome). Sem isso o Chrome ficava órfão depois de Ctrl+C ou `kill`. Verifiquei só por leitura do código e pelo fim limpo das execuções normais; **não testei** um `kill` real da CLI.
- **Triângulos do hot-hatch:** a paridade em Node deu 60373; na matriz da onda (página, estilo `realistic-pbr`, zebra) deu 60389 (16 a mais). Não investiguei a diferença (pode ser o estilo/ambiente, o close-up ou a ordem de carga).
- **`tools/` e `scripts/` estão fora do `include` do `tsconfig.json`** (`src`, `tests`, `vite.config.ts`). O `npx tsc --noEmit` do projeto só confere `image-difference.ts` e `contact-sheet.ts`, que os testes importam. Os outros três de `tools/capture/` foram conferidos só pelo tsconfig ad hoc fora do repositório; o `include` do projeto não foi alterado.
- **Ruído 0 vale para esta máquina com SwiftShader.** Em GPU real ou em outra máquina o ruído pode ser maior que o limite de 0,2 % / 0,5.
- **Diagnóstico `CAR_HEADLAMP_HEIGHT`** (nível info) aparece em todas as 429 tomadas do global; o campo `diagnostics` do `report.json` guarda o texto dos diagnósticos, não uma contagem. Não é erro.
- `--approve` só grava tomadas sem erro e nunca junto com `--compare`; ele não exige justificativa por código, só por convenção (PLANO: justificar no RELATORIO). **Justificativa desta aprovação:** base inicial das 36 sentinelas, primeira gravação, sem base anterior a comparar.

## 4. O que não foi verificado

- Execução em GPU real e em outra máquina (ruído, tempo, folhas).
- `--matrix global --compare` e `--approve`: a base `docs/gauntlet/base/global/` não foi gravada, então a comparação do global nunca rodou.
- `--approve` e `--compare` da matriz `onda`.
- `kill`/Ctrl+C real da CLI (seção 3).
- Causa do moiré e das manchas brancas do zebra (seção 2.7) e dos 16 triângulos a mais do hot-hatch (seção 3).
- `npm test` completo.
- Funcionamento em outra versão do Chrome (usado: 159).
- Item 6 do PLANO (linha de base pelo juiz): fora deste relatório.
