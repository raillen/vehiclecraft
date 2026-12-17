# Retomada: onde paramos (trilho Estúdio)

Atualizado em 17/12/2026. Documento para o próximo agente de código (Codex, Claude, outro) continuar o gauntlet do **estúdio** sem o histórico da conversa. O trilho do jogo C++ tem estado próprio em [jogo/ESTADO.md](jogo/ESTADO.md) e não é tratado aqui.

## Resumo em 5 linhas

1. O mantenedor pediu um **gauntlet de qualidade**. Cada iteração é julgada por um juiz independente, com nota de 0 a 10, até sair um 10 confirmado por um segundo juiz. As regras estão em [README](README.md); a rubrica e as instruções do juiz estão congeladas em [RUBRICA](RUBRICA.md) e [JUIZ](JUIZ.md).
2. Duas ondas estão abertas:
   - **00 (infraestrutura de captura):** nota 6,0 na iteração 1 e 7,6 na iteração 2. A próxima é a iteração 3.
   - **01 (pesquisa de customização):** nota 5,0 na iteração 1 e 7,0 na iteração 2. A próxima é a iteração 3.
3. A auditoria de base do carro deu **4,0**. Dela saíram as ondas de base B1–B4 no [BACKLOG](BACKLOG.md).
4. A física está **pausada** a pedido do mantenedor. São esperadas 3 falhas conhecidas no `npm test`.
5. Há uma pergunta aberta ao mantenedor, a **Q1** em [BLOQUEIOS](BLOQUEIOS.md). Ela não trava nada.

## Leia nesta ordem

1. [AGENTS.md](../../AGENTS.md): a constituição do projeto.
2. [ESTADO.md](ESTADO.md): a nota de cada onda e a próxima ação.
3. [README.md](README.md): o ciclo do gauntlet, os papéis e as ferramentas de captura (seção "Ferramentas").
4. [BACKLOG.md](BACKLOG.md), [LICOES.md](LICOES.md) e [BLOQUEIOS.md](BLOQUEIOS.md).
5. A pasta da onda em que você vai trabalhar, em `ondas/`.

## Onde cada onda parou

### Onda 00: infraestrutura (captura em matriz, zebra, regressão visual)

| Item | Estado |
|---|---|
| Iteração 1 | Nota 6,0 ([VEREDITO-1](ondas/00-infraestrutura/VEREDITO-1.md)), commit `27859f9` |
| Iteração 2 | Nota 7,6 ([RELATORIO-2](ondas/00-infraestrutura/RELATORIO-2.md), [VEREDITO-2](ondas/00-infraestrutura/VEREDITO-2.md)). O O3 virou a pergunta Q1. |
| Iteração 3 | **Aberta.** Corrigir N1 (médio: o perfil temporário `vc-capture-*` sobra em `/tmp` no Ctrl+C/SIGTERM, e o teste não confere isso), N2–N7 e O3r (leves). Regravar as folhas de `contato/`, que são da iteração 1 e mostram a porta fechada. Depois, juiz novo. |

### Onda 01: pesquisa de customização (`docs/research/customizacao/`)

| Item | Estado |
|---|---|
| Iteração 1 | Nota 5,0 ([VEREDITO-1](ondas/01-pesquisa-customizacao/VEREDITO-1.md)), commit `1cb09b7` |
| Iteração 2 | Nota 7,0 ([RELATORIO-2](ondas/01-pesquisa-customizacao/RELATORIO-2.md), [VEREDITO-2](ondas/01-pesquisa-customizacao/VEREDITO-2.md)) |
| Iteração 3 | **Aberta.** Corrigir D24–D34. Comece pelo **D26 (grave)**: no catálogo, a largura e a altura do vidro do retrovisor de fábrica estão trocadas (a fonte dá 102 mm de altura × 179 mm de largura). Isso precisa sair antes da Onda 02 (retrovisores). |

O VEREDITO-2 é a lista de trabalho da iteração 3.

Pontos que o pesquisador deixou para o mantenedor ([RELATORIO-2](ondas/01-pesquisa-customizacao/RELATORIO-2.md)):
- a meta de 500 camadas de vinil por carro;
- um ADR para parâmetro do tipo lista, porque `ParameterKind` não tem lista;
- a divergência do GT Sport (750 contra 1 000) com `customizacao-externa/`.

## Próximas ondas (depois de fechar 00 e 01)

As ondas vêm nesta ordem: B1 estufa e tumblehome → 02 retrovisores (urgente) → B2 superfícies → B3 fidelidade por preset → B4 robustez do aleatório → 02b meshoptimizer → 03 aberturas → 04 kits, aero e rodas → 05 interior e corte → 06 portas especiais → 07 pintura e vinil → 08 motor → auditoria final. A justificativa de cada posição está nas Reordenações do [BACKLOG](BACKLOG.md).

## Como fechar uma iteração (o ciclo)

1. **PLANO:** já existe por onda.
2. **IMPLEMENTAR:** corrija todos os defeitos do último veredito.
3. **VERIFICAR:**
   - `npm test`, `npm run build` e `npx tsc --noEmit`;
   - `node scripts/gauntlet-capture.mjs --matrix sentinelas --compare`;
   - a matriz da onda;
   - escreva o `RELATORIO-k.md`.
4. **JULGAR:** sempre com uma instância **nova** de juiz.
   - Ela lê só `JUIZ.md`, `RUBRICA.md`, `PEDIDOS.md`, `FORMATOS.md`, o PLANO, o RELATORIO-k, o veredito anterior e o diff.
   - Ela escreve o `VEREDITO-k.md` e uma linha em `placar.json` (JSON Lines).
   - Ela não edita código.
5. **REGISTRAR:**
   - atualize ESTADO e LICOES;
   - faça um commit local: `gauntlet(onda-NN.k): <resumo> — nota X,X`;
   - inclua no commit **só os arquivos da iteração**. A árvore tem muitas mudanças de outras frentes; não use `git add -A`.
6. **Nota 10:** chame um juiz confirmador, outra instância, de preferência de outro modelo, que não vê a nota anterior.

## Comandos

```bash
npm run dev    # vite na porta 3020; as capturas precisam dele
npm test       # esperado: 1264 testes, 1261 passam, 3 falhas de física
npm run build
node scripts/gauntlet-capture.mjs --matrix sentinelas --compare
```

- **Teste avulso:** `npx tsx --import ./tests/setup-solid-kernel.ts --test tests/<x>.test.ts`.
- **Mudança plantada**, que tem de reprovar as 36 sentinelas: `--patch '{"base.palette":"custom","base.primaryColor":"#d0021b"}'`.
- **As 3 falhas esperadas** são de física, pausada. Não as conte nem as corrija:
  - 2 testes de drift em `tests/drive-physics.test.ts`;
  - a âncora do dossiê em `tests/physics-powertrain.test.ts`.

## Regras que não podem ser quebradas

- **Sem `push` e sem `npm run deploy`** sem autorização do mantenedor. Só commits locais, um por iteração.
- **Escopo congelado:** reduzir o escopo para chegar a 10 é proibido.
- **Platô:** 3 iterações com menos de +0,3 obrigam a replanejar.
- **Limite de iterações:** depois de 8 iterações sem 10, a onda é estacionada.
- RUBRICA, JUIZ e PEDIDOS só mudam com o mantenedor.
- **Agentes:** no máximo 2 subagentes ao mesmo tempo, somando os dois trilhos.
- **Navegador:** uma sessão de Chrome por vez. Não edite `tools/` ou `src/` durante uma captura, porque o HMR do Vite trava a página.
- **Dependências:** nenhuma nova sem ADR.
- **Documentação:** cada entrega atualiza no mesmo trabalho os docs, o ROADMAP e o CHANGELOG.
- **Idioma:** responda ao mantenedor em português, com um resumo de até 6 linhas por onda fechada e a tabela do que falta.

## Trabalho fora do gauntlet que segue sem commit

- **Modelagem de 15–16/12:**
  - grade em colmeia (v23);
  - aros fundidos (`wheel-set` v8, v24);
  - para-choques com nichos cavados (Manifold, v25).

  Afeta `src/generators/ground/car/*`, `src/generators/modules/*`, `src/model/*`, o CHANGELOG e as fichas em `docs/vehicles/`. Já está documentado no CHANGELOG, com build e testes verificados.
- **Física, pausada:** a recalibração da classe `performance` para 206 kW está no CHANGELOG, em "Em andamento".
- **Outras frentes, de outra sessão:** o jogo C++ (`game/`) e a remoção do `rust-game-kit`.
