# Onda 00 — Infraestrutura do gauntlet e linha de base

Estado: em andamento · Aberta em 16/12/2026 · **Não muda geometria nem `generatorVersion`.**

## Escopo (congelado)

1. **`docs/gauntlet/`**:
   - estrutura do README;
   - RUBRICA e JUIZ congelados e PEDIDOS;
   - DECISOES-INICIAIS, ESTADO, BACKLOG, BLOQUEIOS, LICOES e `placar.json`;
   - seção "Gauntlet" no AGENTS.md e os papéis Juiz, Juiz confirmador e Pesquisador na tabela de subagentes;
   - `captures/` no `.gitignore`.
2. **`scripts/gauntlet-capture.mjs`**, que reaproveita a sessão Chrome/DevTools de `scripts/capture.mjs` (extraída para um módulo comum, sem duplicar código) e a página `tools/capture/`.
   - **Matrizes nomeadas:**
     - `sentinelas`: 6 presets × 2 vistas × 3 estilos, LOD 0;
     - `global`: 11 presets × (8 vistas + pose aberta) × 3 estilos, mais LOD 1 e 2 em `three-quarter` e `side`;
     - `onda`: lida de um bloco ` ```gauntlet-matrix ` em JSON no PLANO indicado por `--plano <arquivo>`.
   - **Opções por tomada:**
     - estilo (`realistic-pbr`, `stylized-hq`, `retro-ps1`);
     - LOD;
     - pose aberta (`open`);
     - close-up (`eye`/`at`);
     - `env` (`studio` | `zebra`);
     - `patch`.

     As vistas `interior` e `cabin` estão entre as 8 vistas.
   - **Folhas de contato** em JPEG de até 400 KB cada, rotuladas com preset, vista, estilo e LOD. A montagem é feita em canvas na própria página de captura, sem dependência nova; a qualidade do JPEG desce até caber no limite. As capturas brutas ficam em `captures/` (fora do git); só as folhas vão para `docs/gauntlet/ondas/NN-<slug>/contato/` com `--contact-dir`.
   - **Falha explícita:** uma tomada com erro de geração ou de console aparece no relatório e faz o script sair com código ≠ 0.
3. **Página de captura carrega o núcleo Manifold** (`loadSolidKernel`, como `src/main.ts`). Hoje não carrega, e por isso qualquer LOD 0 com peça sólida falha.
4. **Ambiente zebra** (`env=zebra`): estúdio com faixas claras e escuras, e a lataria trocada por um material espelhado neutro, para ler a continuidade das superfícies pelas linhas de reflexo (análise de superfícies classe A).
5. **Regressão visual** (pendência F0 do ROADMAP):
   - `--compare` compara cada tomada da matriz com a base aprovada em `docs/gauntlet/base/<matriz>/`;
   - `--approve` grava a base (JPEG) e só deve ser usado junto com uma justificativa no RELATORIO;
   - a métrica é uma função pura, testada em `tests/`, e documentada com o limite no README do gauntlet;
   - uma mudança plantada (`--patch '{"base.palette":"custom","base.primaryColor":"#d0021b"}'`) precisa ser detectada. *Correção do orquestrador em 16/12, depois do VEREDITO-1: o patch original só com `base.primaryColor` não muda os presets com paleta nomeada (12/36); o objetivo do item continua o mesmo.*
6. **Linha de base:** auditoria global (todos os 13 critérios) pelo juiz, com a lista de defeitos. Os defeitos graves viram **ondas de base** no BACKLOG, antes das ondas que dependem deles. Já conhecidos pelo ROADMAP:
   - janelas laterais fixas (quarter) sem furo exato;
   - os 6 defeitos de gerador do Fusca e a cauda baixa;
   - os 6 presets bloqueados como "Em calibração";
   - o para-brisa dos hatches;
   - a calibração do `ROOF_PROFILE` por blueprint.

## Pedidos do mantenedor cobertos

O ciclo do gauntlet ([PEDIDOS](../../PEDIDOS.md), parágrafo de abertura) e o registro do que os "sim" aprovaram ([DECISOES-INICIAIS](../../DECISOES-INICIAIS.md)).

## Critérios aplicáveis

- **Infraestrutura (itens 1 a 5):** critérios 12 (Engenharia e desempenho) e 13 (Documentação e retomada). O juiz verifica:
  - se a matriz roda;
  - se as folhas de contato são legíveis;
  - se o zebra mostra as descontinuidades;
  - se a regressão detecta a mudança plantada.
- **Linha de base (item 6):** todos os 13 critérios sobre o estado atual. Essa nota é a referência de "sem regressão" das próximas ondas, e não entra na nota de fechamento da Onda 0.

## Metas mensuráveis

- `sentinelas` (36 tomadas) termina sem erro e gera folhas legíveis de até 400 KB.
- `global` termina sem erro; o tempo total é registrado.
- `--compare` duas vezes seguidas sobre o mesmo código: 0 tomadas acima do limite. Com a mudança plantada: todas as tomadas acima do limite.
- `npm test` sem falha nova: só as 3 falhas de física conhecidas, pausadas a pedido do mantenedor (PEDIDOS › Outros pedidos). `npm run build` verde.

## Matriz de capturas da onda

Sentinelas e global (os itens 2 e 6 já as definem). O zebra roda nas sentinelas `three-quarter` em `realistic-pbr`.

```gauntlet-matrix
{
  "shots": [
    { "preset": "car.hot-hatch", "view": "three-quarter", "style": "realistic-pbr", "env": "zebra" },
    { "preset": "car.sedan-familiar", "view": "side", "style": "realistic-pbr", "env": "zebra" },
    { "preset": "car.fusca", "view": "three-quarter", "style": "realistic-pbr", "env": "zebra" },
    { "preset": "car.hot-hatch", "view": "rear-three-quarter", "style": "realistic-pbr", "eye": "1.6,0.7,-3.4", "at": "0,0.45,-1.9" }
  ]
}
```

## Fora do escopo

Qualquer mudança de geometria, material ou UI do estúdio. Os defeitos que a linha de base achar viram ondas, não correções nesta onda.
