# Gauntlet de qualidade

**O que é:** um ciclo de ondas que leva o estúdio ao topo em qualidade gráfica, proceduralidade, modelagem e amplitude de personalização. Um **juiz independente** dá nota de 0 a 10 a cada iteração de implementação, pela [RUBRICA](RUBRICA.md). A iteração se repete até um juiz dar 10 e um segundo juiz confirmar o 10.

**Retomando o trabalho?** Leia nesta ordem:
1. [AGENTS.md](../../AGENTS.md);
2. [ESTADO](ESTADO.md);
3. [PEDIDOS](PEDIDOS.md);
4. [RUBRICA](RUBRICA.md);
5. [LICOES](LICOES.md).

Depois leia o PLANO da onda atual e o último VEREDITO. Os defeitos listados nele são a sua lista de trabalho. Em seguida rode `npm test` e `npm run build` e compare com o ESTADO. Se divergir, registre a divergência antes de qualquer outra coisa. Não refaça vereditos antigos nem mude a rubrica; discordâncias vão para [BLOQUEIOS](BLOQUEIOS.md).

## Precedência

O AGENTS.md e os ADRs vencem este documento. Em toda iteração valem:
- TypeScript estrito;
- as três camadas do ADR-01;
- determinismo headless;
- escolha de peça como `type: 'part'`, com card e miniatura;
- toda opção como comando;
- materiais pelos ADR-02 e ADR-16;
- nenhuma dependência sem ADR;
- nada pronto sem verificação.

**Bloqueio** (mudar a stack, escolher arquitetura que condiciona o resto, ou dois requisitos em contradição):
- registre em [BLOQUEIOS](BLOQUEIOS.md), com contexto, opções e recomendação;
- pause só o trabalho que depende dele;
- siga com a próxima onda independente.

## Papéis

| Papel | Quem | Faz | Não faz |
| --- | --- | --- | --- |
| Orquestrador | Sessão principal | Lê o ESTADO, escreve os PLANOs, despacha implementador e juiz, mantém `docs/gauntlet/`, faz os commits | Não dá nota; não carrega implementações grandes no próprio contexto |
| Implementador | Um subagente por iteração (ou o orquestrador, se não houver subagentes) | Executa a iteração; roda testes, build, capturas e medições; escreve o RELATORIO | Não edita RUBRICA nem JUIZ, não afrouxa testes ou limiares, não se dá nota |
| Juiz | Subagente **novo a cada veredito**, com contexto limpo, que só lê o código | Roda ele mesmo comandos e capturas, abre as imagens, dá nota por critério e lista defeitos ([JUIZ](JUIZ.md)) | Não edita código; não lê o raciocínio do implementador, só o RELATORIO |
| Juiz confirmador | Outra instância nova, de preferência de outro modelo | Julga de novo do zero quando o veredito dá 10 | Não vê a nota do primeiro juiz antes de dar a sua |
| Pesquisador | Subagente | Ondas de pesquisa e pesquisa pontual de um defeito que travou | Não altera código |

No máximo **2 subagentes ao mesmo tempo** (pedido do mantenedor).

Sem subagentes, rode o juiz numa sessão nova que receba só estes arquivos:
- `JUIZ.md`;
- `RUBRICA.md`;
- o PLANO e o RELATORIO da iteração;
- o diff.

**Nunca julgue na mesma sessão que implementou.**

## O ciclo

```
para cada onda do BACKLOG, na ordem:
  PLANO       → escopo fechado, pedidos cobertos, referências, critérios aplicáveis, metas mensuráveis,
                matriz de capturas. O 1º juiz confere se o PLANO cobre tudo o que o mantenedor pediu.
  repita (iteração k):
    IMPLEMENTAR → corrigir TODOS os defeitos do último veredito (do mais grave ao mais leve) e avançar o PLANO
    VERIFICAR   → npm test, npm run build, matriz de capturas, sentinelas, medições → RELATORIO-k.md
    JULGAR      → juiz novo → VEREDITO-k.md + uma linha em placar.json
    REGISTRAR   → ESTADO.md, LICOES.md e commit local "gauntlet(onda-NN.k): <resumo> — nota X,X"
  até juiz = 10 e confirmador = 10
  ENCERRAMENTO.md + ROADMAP, CHANGELOG, fichas e ADRs no mesmo commit
  a cada 3 ondas fechadas: auditoria global
```

**Regras do ciclo**

- **Escopo congelado no PLANO.** É proibido reduzir o escopo para chegar a 10. Uma mudança de escopo é decisão registrada no PLANO, e a onda original só fecha quando o escopo original fechar.
- **O veredito vira a lista de trabalho.** Um defeito ignorado sem justificativa escrita no RELATORIO conta como defeito grave.
- **Platô.** Três iterações seguidas sem ganho de pelo menos 0,3 obrigam a replanejar: pesquisa focada no defeito, técnica alternativa ou divisão da onda. Registre em LICOES.
- **Estacionamento.** Depois de 8 iterações sem 10, a onda fica estacionada, com diagnóstico no ESTADO. Volte a ela em no máximo duas ondas.
- **Sem regressão.** As sentinelas rodam em toda iteração. A iteração é rejeitada se uma área fora do escopo perder qualidade: diferença visual acima do limite sem explicação, defeito novo, ou nota menor que a da auditoria anterior.
- **Commits.** Um commit local por iteração, só com os arquivos da iteração (a árvore pode ter trabalho de outras frentes). Nada de `push` nem `npm run deploy` sem autorização do mantenedor.

## Definição de pronto (toda peça, variante, modelo e estilo)

Nada entra como pronto sem a nota 10 confirmada e sem **todos** estes itens:

1. **Os três estilos** (`realistic-pbr`, `stylized-hq`, `retro-ps1`), cada um com tratamento próprio:
   - o PS1 é facetado e legível, sem buracos;
   - o estilizado tem forma simplificada que ainda se lê como a peça;
   - um estilo novo refaz essa verificação em tudo o que já existe.
2. **LOD 0, 1 e 2 dentro do orçamento** da família, e cada LOD mais leve que o anterior.
3. **Todas as carrocerias, contagens de porta e épocas compatíveis.** O que não for compatível usa `availableWhen`, com explicação didática no card.
4. **Sorteio coerente (ADR-10):**
   - pesos por arquétipo e época;
   - sub-seed própria;
   - nenhuma combinação absurda em 500 receitas × 3 LODs × 3 estilos.
5. **Parâmetro novo com padrão que reproduz a saída anterior.** Se não reproduzir:
   - suba `generatorVersion`;
   - migre a receita;
   - justifique o golden peça por peça.
6. **Card `type: 'part'` com miniatura fiel** (ADR-07). Valores contínuos usam slider, toggle ou cor.
7. **Comando no registro,** com teste de sucesso, teste de erro e mensagens didáticas em português.
8. **Detectores de encaixe verdes:** nada flutua, nada atravessa, sockets com a ocupação correta.
9. **GLB com pivôs e clipes,** e round-trip da receita.
10. **Materiais pelo ADR-16,** com o mapa assado como verdade.
11. **Documentação atualizada:**
    - ficha;
    - ADR, quando muda contrato;
    - ROADMAP e CHANGELOG;
    - dossiê da onda.

## Avaliação

- **Rubrica:** [RUBRICA.md](RUBRICA.md), congelada. Só o mantenedor altera a rubrica, o `JUIZ.md` e os limiares dos testes.
- **Sentinelas (toda iteração):**
  - presets `car.base`, `car.hot-hatch`, `car.suv-urbano`, `car.picape-cabine-dupla`, `car.tuner-rx7` e `car.eletrico-urbano`;
  - vistas `three-quarter` e `rear-three-quarter`;
  - os três estilos, em LOD 0;
  - comparação com a base aprovada: `node scripts/gauntlet-capture.mjs --matrix sentinelas --compare`.
- **Matriz da onda (no PLANO):**
  - cada variante nova em todas as vistas em que aparece, nos três estilos;
  - close-ups com `--eye/--at`;
  - ambiente zebra (`--env zebra`) quando a onda mexe em lataria;
  - poses abertas quando mexe em painel móvel;
  - LOD 1 e 2;
  - vistas `interior` e `cabin` quando mexe na cabine;
  - combinações sorteadas com outras categorias.
- **Auditoria global** (Onda 0, a cada 3 ondas fechadas e na Onda final):
  - presets `car.base`, `car.hot-hatch`, `car.sedan-familiar`, `car.perua`, `car.suv-urbano`, `car.picape-cabine-dupla`, `car.tuner-rx7`, `car.eletrico-urbano`, `car.cupe-classico`, `car.conversivel-roadster` e `car.fusca`;
  - as 8 vistas mais a pose aberta;
  - os três estilos, e LOD 1 e 2 em duas vistas;
  - todos os 13 critérios.

  Comando: `node scripts/gauntlet-capture.mjs --matrix global`.
- **Só o mantenedor valida** (o juiz marca como "validação humana" em BLOQUEIOS; não conta contra a nota):
  - sensação e desempenho em GPU real (as capturas usam SwiftShader);
  - gosto que a referência não decide;
  - licença.

## Ferramentas

Todas rodam com o dev server no ar (`npm run dev`, porta 3020) e Chrome headless com SwiftShader. Uma sessão de navegador por vez. A saída é diferente de 0 se qualquer tomada falhar, passar do limite ou ficar sem base.

```
node scripts/gauntlet-capture.mjs --matrix sentinelas|global|onda [--plano <PLANO.md>] [--out <pasta>]
       [--contact-dir <pasta>] [--compare | --approve] [--patch '<json>'] [--base <url>]
node scripts/capture.mjs --shot <preset>:<vista>:<lod> --env zebra     # uma tomada avulsa
```

- **`--base` é a URL do dev server** (padrão `http://127.0.0.1:3020`), não uma pasta. A pasta da base é fixa: `docs/gauntlet/base/<rótulo>/`.

- **Matrizes.**
  - `sentinelas`: 36 tomadas (6 presets × `three-quarter` e `rear-three-quarter` × 3 estilos, LOD 0).
  - `global`: 429 tomadas (11 presets × 39: 8 vistas + pose aberta + LOD 1 e 2 em `three-quarter` e `side`, todos × 3 estilos).
  - `onda`: o bloco ` ```gauntlet-matrix ` do PLANO indicado. Cada tomada aceita `preset`, `view`, `style`, `lod`, `open`, `env`, `eye`, `at` e `patch`. A pasta da onda dá o rótulo (`onda-00-infraestrutura`).
- **Ambiente `env=zebra`:** faixas pretas e brancas contínuas no lugar do estúdio. Curvatura suave dá faixas contínuas; vinco ou descontinuidade quebra a faixa. Só existe na ferramenta de captura, não no estúdio.
- **Saída:** capturas em `captures/<matriz>/` (JPEG 1000×600, fora do git) e `report.json` com uma linha por tomada (triângulos, erros de console, tempo, diferença). Sem `--contact-dir`, as folhas vão para `<out>/contato`. Para o dossiê da onda: `--contact-dir docs/gauntlet/ondas/NN-<slug>/contato`.
- **Folhas de contato:** grade rotulada (preset, vista, estilo, LOD, ambiente), 15 tomadas por folha, JPEG de até 400 KB. Com mais de 15 tomadas, uma sequência de folhas por preset.
- **Regressão visual:** `--compare` mede cada tomada contra `docs/gauntlet/base/<rótulo>/<nome>.jpg`.
  - Métrica: diferença por pixel = maior variação entre R, G e B. Conta como mudado o pixel com diferença acima de 24 (de 255).
  - Limite: reprova se mais de **0,002 %** dos pixels mudaram (cerca de 12 px em 1000×600) **ou** a diferença média passou de **0,5**.
  - Calibração: o limite é a menor mudança que importa, não uma folga de ruído. Ruído medido (mesma máquina, SwiftShader): 0 nas duas medidas, em duas rodadas de `--compare` nas sentinelas. Mudanças plantadas nas 36 sentinelas: espelho +10 mm muda de 111 a 1112 px (0,019 % a 0,185 %); maçaneta +5 mm muda de 30 a 329 px (0,005 % a 0,055 %). O limite antigo de 0,2 % não pegava nenhuma das duas (0 de 36); com 0,002 % as duas saem 36 de 36 reprovadas. Um pixel solto continua passando. A média fica para deslocamentos globais.
  - Em outra máquina o ruído pode deixar de ser 0: nesse caso meça de novo o ruído (duas rodadas de `--compare`) antes de manter o limite.
  - Reprovada: grava um painel `[base | atual | diferença]` em `<out>/diff/<nome>.jpg`.
- **Nomes das tomadas:** `<preset>_<vista>_<estilo>[_lodN][_env]`. Tomada com `eye`, `at` ou `patch` na matriz ganha um sufixo curto de hash (`_closeup_<hash6>` com `eye`, `_<hash6>` sem), então duas tomadas que só diferem nesses campos não se sobrescrevem; nome repetido é recusado antes de capturar. O `--patch` da linha de comando não altera os nomes, para a mudança plantada comparar com os mesmos arquivos da base.
- **Vista `interior`:** abre a porta do motorista (`door.front.left`) para mostrar o assento; a vista `cabin` (olho do motorista) fica com as portas fechadas de propósito.
- **Zebra:** faixas de 12° (cerca de 0,2 m de largura num flanco a 1 m do espelho); faixas mais estreitas viram moiré a 1000 px.
- **Ctrl+C / SIGTERM:** fecham o Chrome filho e apagam o perfil temporário (teste em `tests/capture-session-signal.test.ts`).
- **Geometria da página × Node (O3):** a mesma receita gera contagens de triângulos um pouco diferentes na página (Chrome 159, V8 do navegador) e no Node (v26.15.0), por exemplo hot-hatch 60389 × 60373 e eletrico-urbano `stylized-hq` 43795 × 43840. A causa medida é a libm do motor: `Math.sin`, `cos`, `atan2`, `tan`, `exp`, `log` e `cbrt` diferem no último bit entre os dois (`Math.sin(69.93)`: Node 0.7276992751373665, Chrome 0.7276992751373664; 55 de 1999 entradas `i·0.37` divergem); `hypot` e `pow` são idênticos. No eletrico-urbano a diferença se reduz a `body.greenhouse` (996 × 1000), `interior.headliner` (960 × 964), `glazing.fixed.glass` (126 × 131) e `glazing.fixed.frame` (608 × 640), peças com contagem sensível a um arredondamento. As duas rotas do Node dão o mesmo número, então não é a ferramenta. Por isso **a página é a fonte canônica da base visual**: regrave a base com `--approve` ao trocar de versão do Chrome. Corrigir de vez exigiria trocar essas funções por versões determinísticas em `src/`, fora do escopo da onda; fica registrado como pendência para o mantenedor. O +16 do hot-hatch não foi remedido na página.
- **Aprovar a base:** `--approve` regrava `docs/gauntlet/base/<rótulo>/` com as tomadas que saíram sem erro. Só aprove depois de olhar as folhas e quando a mudança visual for intencional. `--compare` e `--approve` não rodam juntos.
- **Mudança plantada:** `--patch '{"base.palette":"custom","base.primaryColor":"#d0021b"}'` repinta todos os presets. Sem `base.palette=custom`, as paletas nomeadas (`racing`, `midnight` etc.) ignoram `base.primaryColor` e o patch não aparece.
- **Não mexa** em arquivos de `tools/capture/` nem de `src/` com uma captura em andamento: o recarregamento automático do Vite derruba a página e a execução trava.

## Documentos

```
docs/gauntlet/
  README.md              este resumo
  RUBRICA.md, JUIZ.md    congelados (Anexos A e B); FORMATOS.md (Anexo C)
  PEDIDOS.md             texto original do mantenedor
  DECISOES-INICIAIS.md   o que os "sim" aprovaram
  ESTADO.md              o primeiro arquivo a ler
  BACKLOG.md             ondas, ordem, estado e reordenações
  BLOQUEIOS.md           perguntas ao mantenedor e validações humanas
  LICOES.md              o que funcionou, o que falhou e por quê
  placar.json            uma linha JSON por veredito
  base/                  base visual aprovada das sentinelas (JPEG)
  ondas/NN-<slug>/       PLANO, RELATORIO-k, VEREDITO-k, CONFIRMACAO, ENCERRAMENTO, contato/
```

As capturas brutas ficam em `captures/` (fora do git). Só as folhas de contato (JPEG de até 400 KB) vão para o dossiê da onda.

## Quando parar

O gauntlet termina só quando as três condições valem ao mesmo tempo:
1. todas as ondas estão fechadas com 10 confirmado;
2. a auditoria global final deu 10 com o juiz e com o confirmador;
3. só restam validações humanas em BLOQUEIOS.

Fora isso, ele só para por ordem do mantenedor, ou quando **todas** as ondas restantes dependem de uma resposta dele.

## Comunicação

- O que é local e reversível roda sem pedir confirmação.
- Ao fechar uma onda, o orquestrador manda um resumo de até 6 linhas:
  - nota final;
  - critérios que mudaram;
  - o que mudou para o usuário;
  - validações humanas pendentes;
  - próxima onda.
- As perguntas ficam agrupadas em BLOQUEIOS e não interrompem o ciclo.
