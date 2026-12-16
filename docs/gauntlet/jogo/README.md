# Gauntlet do jogo C++ (`game/`)

**O que é:** um ciclo de ondas que leva o jogo nativo em `game/` ao ápice em três eixos, nesta ordem de prioridade:
1. **Desempenho** — rodar bem em placas de vídeo de 12 anos (dez/2014). É o critério soberano: nenhum ganho gráfico ou físico justifica piorar o perfil mínimo.
2. **Qualidade gráfica** — iluminação, sombras, materiais, carros, pista e mundo.
3. **Física e dirigibilidade** — sim-cade, em todos os carros. O arcade fica congelado até o resto estar pronto ([P9](PEDIDOS.md); onda J11).

Cada iteração recebe nota de 0 a 10 de um **juiz independente**, pela [RUBRICA](RUBRICA.md). O ciclo só termina com um 10 dado pelo juiz e confirmado por um segundo juiz. Este trilho espelha o processo do [gauntlet do estúdio](../README.md); a rubrica é outra.

**Retomando o trabalho?** Leia nesta ordem:
1. [AGENTS.md](../../../AGENTS.md);
2. [ESTADO](ESTADO.md);
3. [PEDIDOS](PEDIDOS.md);
4. [RUBRICA](RUBRICA.md) e [JUIZ](JUIZ.md);
5. [LICOES](LICOES.md);
6. o PLANO da onda atual e o último VEREDITO (a lista de trabalho).

Depois rode `bash game/scripts/verify.sh` e o benchmark do ESTADO, e compare. Se divergir, registre a divergência antes de qualquer outra coisa. Não refaça vereditos antigos nem mude a rubrica; discordâncias vão para [BLOQUEIOS](BLOQUEIOS.md).

## Precedência

`AGENTS.md` > ADRs (34, 35, 36 e os que eles citam) > este documento > skills.

Leitura obrigatória antes de qualquer ação:
1. `AGENTS.md`;
2. `docs/game/README.md`, `docs/game/handling-spec.md`, `docs/game/backlog-fisica-jogabilidade.md`, `docs/game/hud-corrida.md`;
3. `docs/decisoes/adr-34-stack-cpp-filament.md`, `adr-35-geometria-solida-manifold.md`, `adr-36-fisica-do-jogo-em-cpp.md`;
4. `.agents/skills/cpp-game-development/` (SKILL.md, `references/*`, `checks/cpp-game-checklist.md`) e `cpp-game-kit/README.md`;
5. `docs/CLEAN_CODE.md`.

**Skills obrigatórias em toda iteração** (todos os papéis que escrevem ou julgam código): `.agents/skills/engineering-standards`, `clean-code`, `lang-cpp`, mais as marcadas "sempre" na tabela da `cpp-game-development`. Ao tocar uma camada, carregue a skill dela pela mesma tabela (`rendering-3d`, `performance-native`, `benchmarking`, `physics-tuning`, `physics-testing`, `physics-collision`, `shaders`, `asset-pipeline`, `concurrency-quality`, `memory-management`, `game-ui-ux`, `accessibility`, `audio-engineering`, `camera-systems`, `input-systems`).

**Regras que valem sempre:**
- C++23 com Clang 18 + libc++; `-ffp-contract=off`, nunca `-ffast-math`;
- sim em `double` a 120 Hz, isolado (sem SDL/Filament/RmlUi/JSON/rede/relógio);
- RAII em toda fronteira, `std::expected` como erro tipado;
- sem `new`/`delete` crus, sem cast C, sem `reinterpret_cast` fora de escape hatch registrado em `.prumo/escape-hatches.json`, sem `goto`, sem `#define` de constante, sem variável não inicializada, nenhuma exceção atravessando fronteira;
- nenhuma dependência nova sem ADR (custo e licença);
- referências GPL só como comportamento descrito em palavras (ADR-36); quem implementa não abre os repositórios;
- contrato com o gerador só por GLB + JSON versionado. Mudar o contrato exige ADR e bump de versão nos dois lados (`src/export/game-contract.ts` e `game/source/world`).

## Papéis

| Papel | Modelo | Como despachar | Faz | Não faz |
|---|---|---|---|---|
| Orquestrador | sessão principal | — | Lê o ESTADO, escreve o PLANO, despacha, mantém `docs/gauntlet/jogo/`, faz commits locais | Não dá nota nem carrega implementação grande |
| Implementador | **DeepSeek V4.1 Flash 1214** (`opencode` · `opencode-go/deepseek-v4.1-flash`, variante `high`) | `delegate_task` | Executa a iteração, roda verify/benchmark/capturas, escreve o RELATORIO-k (só fatos) | Não edita RUBRICA, JUIZ nem limiares; não afrouxa nem remove testes; não se dá nota |
| Juiz | **Opus 5.5, esforço high** | instância **nova a cada veredito**, contexto limpo | Roda tudo ele mesmo, abre as imagens, dá nota por critério e lista defeitos ([JUIZ](JUIZ.md)) | Não edita código; não lê o raciocínio do implementador, só o RELATORIO |
| Juiz confirmador | outro modelo (padrão: Sonnet 5.5 xhigh, B-02) | instância nova | Julga do zero quando o veredito dá 10 | Não vê a nota do primeiro juiz antes de dar a sua |
| Pesquisador | qualquer modelo disponível | subagente | Ondas de pesquisa; pesquisa de defeito travado; dossiê em `docs/research/jogo/` com fonte por afirmação | Não altera código; número sem fonte fica marcado como hipótese |

- Se o modelo do implementador sumir do catálogo, registre bloqueio e pare esse papel, **sem trocar de modelo por conta própria**. O mesmo modelo existe também como `qwen-token-plan/deepseek-v4.1-flash-1214` (mesmo rótulo); usar essa rota não é troca de modelo.
- **No máximo 2 subagentes ao mesmo tempo, somando este trilho e o gauntlet do estúdio.** O resto vai para fila.
- O juiz recebe só: `JUIZ.md`, `RUBRICA.md`, `PEDIDOS.md`, o PLANO, o RELATORIO-k, o VEREDITO anterior, o comando do diff (`git diff <base>..HEAD`) e leitura livre do repositório. Escreve apenas em `ondas/<onda>/` e em `placar.json`.
- **Nunca julgue na mesma sessão que implementou.**

## Perfil de hardware alvo

Padrão até resposta do mantenedor em [B-01](BLOQUEIOS.md).

| Perfil | Hardware de referência | API | Meta |
|---|---|---|---|
| **Mínimo** | GTX 660 ou 750 Ti 2 GB / Radeon HD 7850 ou R7 265 2 GB; CPU 4 núcleos ~2012; 8 GB RAM | OpenGL 4.1 core ou Vulkan 1.0 | 1280×720 a 60 fps no preset baixo, **pior 1% dos quadros ≤ 16,7 ms**; 1080p60 como meta estendida (orçamento em [ORCAMENTO](../../research/jogo/ORCAMENTO.md)) |
| Integrado (estendido) | Intel HD 4600 | OpenGL | 1280×720 a 30 fps |
| Alto | GPU atual | Vulkan | o melhor visual, sem quebrar o mínimo |

**Como medir sem a GPU antiga** (o RELATORIO marca cada número como "medido" ou "hipótese"):
- (a) Medir só em build Release (`-O2`, `-ffp-contract=off` mantido). Número de `-O0` é recusado.
- (b) Modo `--benchmark` determinístico: volta do piloto automático com carro, estilo, preset, backend e resolução fixos; 5 repetições com a máquina livre (registrar o load average). Saída em JSON com ms de CPU por fase (sim, sessão, submissão do render, UI), ms de GPU pelo `FrameInfo` quando existir, p50/p95/p99/máximo, vsyncs perdidos, draw calls, triângulos, memória de texturas e buffers, variantes de material.
- (c) Orçamento por contadores determinísticos, que não dependem da GPU: draw calls, triângulos visíveis, MB de textura, passes de sombra. Os limites saem da J01 com fonte; até lá são hipótese.
- (d) Perfil mínimo emulado: backend OpenGL 4.1 core e `FeatureLevel` mais baixo do Filament (conferir nos headers do 1.82), preset baixo, 720p. O fator de escala entre a GPU de dev (RTX 3060) e a GPU alvo é **hipótese documentada**, nunca prova.
- (e) Validação humana em GPU real vai para [BLOQUEIOS › Validações humanas](BLOQUEIOS.md) e não conta contra a nota.

## O ciclo

```
para cada onda do BACKLOG, na ordem:
  PLANO       → escopo fechado, pedidos cobertos, critérios aplicáveis, metas mensuráveis (ms, contadores,
                faixas de aceite físico), matriz de capturas e de benchmark. O 1º juiz confere a cobertura.
  repita (iteração k):
    IMPLEMENTAR → DeepSeek corrige TODOS os defeitos do último veredito (do mais grave ao mais leve) e avança o PLANO,
                  em lotes que compilam e testam sozinhos
    VERIFICAR   → verify.sh, ctest, benchmark (matriz), capturas (matriz + sentinelas), HUD compare → RELATORIO-k.md
    JULGAR      → juiz Opus 5.5 high NOVO → VEREDITO-k.md + linha no placar.json
    REGISTRAR   → ESTADO.md, LICOES.md, commit local "gauntlet-jogo(JNN.k): <resumo> — nota X,X"
  até juiz = 10 e confirmador = 10
  ENCERRAMENTO.md + docs/game/README.md, ROADMAP, CHANGELOG, handling-spec e ADRs no mesmo commit
  a cada 3 ondas fechadas e na última: auditoria global (todos os critérios, matriz completa)
```

**Regras**
- **Escopo congelado no PLANO.** É proibido reduzir escopo para chegar a 10.
- **O veredito é a lista de trabalho.** Defeito ignorado sem justificativa escrita no RELATORIO conta como grave.
- **Platô:** 3 iterações seguidas com ganho menor que 0,3 obrigam a replanejar (pesquisa focada, técnica alternativa ou divisão da onda). Registre em LICOES.
- **Estacionamento:** depois de 8 iterações sem 10, a onda é estacionada com diagnóstico no ESTADO. Volte a ela em no máximo duas ondas.
- **Sem regressão:** as sentinelas e o benchmark do perfil mínimo rodam em toda iteração.
- **Commits:** um commit local por iteração, só com os arquivos dela (a árvore tem trabalho de outras frentes). Nada de `push`.
- **Contestação:** o implementador pode contestar um defeito uma vez, com evidência nova. O próximo juiz decide sem ver a nota anterior.

## Sentinelas (toda iteração)

- carros: `car.evo-sedan`, `car.opala`, `car.popular-classico`;
- estilos: `arcade` e `simcade`;
- telas: menu, direção a 4 s de piloto automático, pausa, `--hud-demo`;
- backend Vulkan e (depois da J03) OpenGL;
- presets baixo e alto (depois da J05);
- câmeras perseguição, capô e órbita;
- benchmark do perfil mínimo emulado e do alto;
- `python3 game/scripts/compare-race-hud.py` com saída 0.

## Definição de pronto

Vale para todo carro, estilo, preset e modelo novo. Nada entra como pronto sem o 10 confirmado e sem **todos** estes itens:
1. **Todo carro** de `GAME_CAR_PRESET_IDS` (hoje evo-sedan, opala e popular-clássico) e todo carro que entrar depois.
2. **Os dois estilos de direção** com os 9 testes de aceite da `handling-spec.md`, o piloto automático completando a volta e determinismo bit a bit.
3. **Todos os presets de qualidade × os dois backends**, sem erro nem artefato.
4. **Orçamento do perfil mínimo cumprido no preset baixo**, medido em Release.
5. **Estilos e LODs:** se o jogo passar a consumir LOD 1/2 ou os estilos artísticos do estúdio (`realistic-pbr`, `stylized-hq`, `retro-ps1`), cada um precisa de tratamento próprio, orçamento e capturas. Um estilo ou LOD novo refaz a verificação em tudo o que já existe. Mudar o contrato exige ADR e bump de versão.
6. `verify.sh` verde: formato, sim sem includes proibidos, build `-Werror`, clang-tidy, ctest, ASan+UBSan, e TSan e cppcheck a partir da J00.
7. Nenhum arquivo nosso acima de 350 linhas e nenhuma função acima de 40 linhas úteis sem exceção registrada (CLEAN_CODE).
8. Teste novo de sucesso e de erro para cada comportamento novo; validação na borda com mensagem em português.
9. Docs atualizados: README do jogo, handling-spec, ADR quando muda contrato, ROADMAP, CHANGELOG e dossiê da onda.

## Documentos

```
docs/gauntlet/jogo/
  README.md              este processo
  RUBRICA.md, JUIZ.md    Anexos A e B do prompt, literais e CONGELADOS
  FORMATOS.md            Anexo C
  PEDIDOS.md             texto original do mantenedor, literal
  ESTADO.md              o primeiro arquivo a ler
  BACKLOG.md             ondas, ordem, estado e reordenações com motivo
  BLOQUEIOS.md           perguntas ao mantenedor e validações humanas
  LICOES.md              o que funcionou, o que falhou e por quê
  placar.json            JSON Lines, uma linha por veredito
  base/                  base visual e de benchmark aprovada das sentinelas
  ondas/JNN-<slug>/      PLANO, RELATORIO-k, VEREDITO-k, CONFIRMACAO, ENCERRAMENTO, contato/
```

Capturas brutas ficam fora do git, em `captures/jogo/`. No dossiê entram só folhas de contato em JPEG de até 400 KB.

## Comunicação

- O que é local e reversível roda sem pedir confirmação.
- Ao fechar uma onda, o orquestrador manda um resumo de até 6 linhas: nota final; critérios que mudaram; números de desempenho antes e depois; o que mudou para o jogador; validações humanas pendentes; próxima onda. Termina com a tabela do que falta.
- Respostas em português do Brasil.
