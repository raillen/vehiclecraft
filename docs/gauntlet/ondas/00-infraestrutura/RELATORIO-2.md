# Onda 00 — Relatório da iteração 2 (defeitos do VEREDITO-1)

Só fatos: o que mudou, o que foi rodado, os números medidos e o que não foi verificado. Sem nota. A onda é só ferramenta: nada em `src/` foi alterado, nenhuma dependência nova, sem commit, push ou deploy. `RUBRICA.md`, `JUIZ.md`, `ESTADO.md`, `BACKLOG.md`, `placar.json`, o PLANO e o VEREDITO-1 não foram tocados.

Ambiente: a mesma do RELATORIO-1 (Linux, Node v26.15.0, Chrome 159.0.8154.58 headless com SwiftShader, dev server Vite em `http://127.0.0.1:3020/` que já estava de pé).

## 1. O que mudou

| Defeito | Mudança | Arquivos |
| --- | --- | --- |
| O1 (grave) | A vista `interior` agora abre a porta do motorista (`door.front.left`), antes só havia o parâmetro `open=1` que abria tudo e a vista não abria nada. A vista `cabin` (olho do motorista) continua com tudo fechado, de propósito. | `tools/capture/capture.ts` |
| O2 | Limite da regressão visual: de 0,2 % para **0,002 %** dos pixels (`changedPixelFraction` 0,00002; a média continua 0,5). Calibrado pela menor mudança que importa, com os números abaixo. Teste novo: 30 px repintados em 1000×600 reprovam, 1 px solto não. | `tools/capture/image-difference.ts`, `tests/capture-image-difference.test.ts`, `docs/gauntlet/README.md` |
| O3 | **Sem correção de código** (exigiria `src/`; ver 3). Causa medida e documentada. | `docs/gauntlet/README.md` |
| O4 | F0 "Regressão visual automatizada" marcada no ROADMAP; entrada nova no CHANGELOG antes de "Em andamento — recalibração". | `ROADMAP.md`, `CHANGELOG.md` |
| O5 | `--base` é a URL do dev server (padrão `http://127.0.0.1:3020`); a pasta da base é fixa em `docs/gauntlet/base/<rótulo>/`. | `docs/gauntlet/README.md` |
| O6 | `tools/` entra no `tsc` do portão (`include`), com `allowJs` para os testes importarem os `.mjs`. | `tsconfig.json` |
| O7 | Os `.mjs` deixam de rodar `main()` quando importados e exportam `parseCommandLine`, `resolveOptions`, `loadMatrix`, `applyCommandLinePatch`, `assertUniqueNames`, `UsageError`, `USAGE`. `tests/capture-cli.test.ts` (12 testes): argumentos e padrões, `--base` é URL, exigências de matriz/plano/`--compare` × `--approve`, validação de número e patch, 36 e 429 tomadas com nomes únicos, nomes das sentinelas inalterados, nomes distintos por `eye`/`at`/`patch`, patch de linha de comando não muda nomes, recusa de duplicata, `parseWaveMatrix` válido e inválido. | `scripts/gauntlet-capture.mjs`, `scripts/gauntlet-matrices.mjs`, `tests/capture-cli.test.ts` |
| O8 | Nome da tomada com `eye`, `at` ou `patch` ganha sufixo de hash de 6 caracteres (`_closeup_<hash6>` com `eye`, `_<hash6>` sem). Sem esses campos o nome é o mesmo de antes, então a base das sentinelas não mudou. O `--patch` de linha de comando não entra no nome (a planta compara com os mesmos arquivos da base). Duplicata continua recusada antes de capturar. | `scripts/gauntlet-matrices.mjs` (`shotName`), `scripts/gauntlet-capture.mjs` |
| O9 | Zebra: `STRIPE_DEGREES` 6 → 12 (menos moiré; comparei 6, 9 e 12 em hot-hatch `three-quarter` `stylized-hq`). Ctrl+C: `killChromeOnExit` também apaga o perfil temporário; teste que abre uma sessão real, manda SIGINT e SIGTERM e confere que o Chrome filho morre. | `tools/capture/zebra.ts`, `scripts/capture-session.mjs`, `tests/capture-session-signal.test.ts` |

Criados: `tests/capture-cli.test.ts`, `tests/capture-session-signal.test.ts`. Editados: os demais da tabela. Nada de `docs/gauntlet/base/` foi regravado: nenhuma correção alterou as sentinelas (`three-quarter` e `rear-three-quarter`, ambiente estúdio; O1 e a zebra não as afetam). As duas rodadas limpas abaixo confirmam.

## 2. Comandos e resultados

### 2.1 O1 — porta aberta na vista `interior`

Capturas antes e depois da correção (hot-hatch, `interior`): antes a porta aparecia fechada, depois a porta do motorista aparece aberta e o assento fica visível. Arquivos no scratchpad da sessão (`$SP/o1-after/`); não ficam no git. A vista `cabin` não muda.

### 2.2 O2 — calibração do limite (36 sentinelas, `--compare`)

| Medição | Fração de pixels mudados | Com o limite antigo (0,2 %) | Com o novo (0,002 %) |
| --- | --- | --- | --- |
| Ruído, rodada limpa 1 e 2 | 0 em 36 de 36 (mín. e máx. 0) | 0 reprovadas | 0 reprovadas |
| Maçaneta +5 mm (`car.handleShiftUpMm`) | 0,005 % a 0,055 % (30 a 329 px) | 0 de 36 | **36 de 36** |
| Espelho +10 mm (`car.mirrorShiftUpMm`) | 0,019 % a 0,185 % (111 a 1112 px) | 0 de 36 | **36 de 36** |

Rodadas: `--matrix sentinelas --compare` duas vezes (129,5 s cada) → `total 36, ok 36, erro 0, acimaDoLimite 0, semBase 0`; `--patch '{"car.mirrorShiftUpMm":10}'` e `--patch '{"car.handleShiftUpMm":5}'` → `acimaDoLimite 36, erro 0, semBase 0`. A menor mudança medida (maçaneta, 0,005 %) fica 2,5 vezes acima do limite. Um pixel solto (0,0002 % em 1000×600) continua abaixo.

### 2.3 O3 — página × Node

Reproduzi o eletrico-urbano `stylized-hq` na página: 43795 contra 43840 no Node. Decompus por peça: só `body.greenhouse` (996 × 1000), `interior.headliner` (960 × 964), `glazing.fixed.glass` (126 × 131) e `glazing.fixed.frame` (608 × 640) diferem. As duas rotas do Node (script e `tsx`) dão o mesmo 60373 / 43840, então não é a ferramenta de captura. Sonda de 200 mil entradas: `Math.sin(x)` diverge em 55 de 1999 entradas `x = i·0,37` entre o V8 do Node (v26.15.0, V8 14.6.202.34) e o do Chrome 159 (ex.: `x = 69,93`: Node 0.7276992751373665, Chrome 0.7276992751373664). `Math.sin`, `cos`, `atan2`, `tan`, `exp`, `log` e `cbrt` diferem no último bit; `hypot` e `pow` são idênticos. A contagem de triângulos de peças com filtro por ângulo ou área (arredondamento perto de um limiar) muda com isso.

### 2.4 Verificações estáticas e testes

- `npx tsc --noEmit`: saída 0 (os arquivos de `tools/capture/` e os testes novos aparecem em `--listFiles`).
- `npm run build`: passa.
- `npx tsx --test tests/capture-cli.test.ts tests/capture-session-signal.test.ts`: 14 de 14. `tests/capture-image-difference.test.ts`: 10 de 10.
- `npm test` completo: ver 2.5.

### 2.5 `npm test` completo

`npm test`: 1264 testes, 1261 passam e 3 falham (1249 anteriores + 15 novos: 12 de CLI, 2 de sinal, 1 de métrica). As 3 falhas são as de física já conhecidas: 2 de drift em `drive-physics` ("lasts longer on the throttle in a powerful rear-driven car…" e "a rear-driven car on the throttle can be held at a drift angle…") e a âncora `dossie` em `physics-powertrain`. Nenhuma falha nova.

## 3. Defeitos e limitações

- **O3 não foi corrigido.** A causa é a libm do motor JavaScript (V8 do Node contra V8 do Chrome), e corrigir de verdade exige trocar `Math.sin/cos/atan2/tan/exp/log/cbrt` por versões determinísticas dentro do gerador (`src/`). A regra da onda manda parar e reportar. O efeito prático: o gerador não é bit a bit idêntico entre Node e navegador, apesar do princípio de determinismo headless; os goldens de `npm test` valem para o Node e a base visual vale para o Chrome desta máquina. A página é a fonte canônica da base visual; ao trocar a versão do Chrome, regrave com `--approve`. **Decisão do mantenedor.**
- **Zebra: troca de compromisso.** Com faixas de 12° o moiré cai, mas o capô fica mais ralo e escuro. Com 9° o moiré ainda aparecia no arco do paralama. Não há valor sem os dois efeitos.
- **Cabine fechada.** A vista `cabin` não abre porta de propósito; quem quiser o interior com a porta aberta usa `interior`.
- **Hash do nome não é estável por receita.** Muda se o `eye`, `at` ou `patch` da matriz mudar (é o objetivo), então editar um desses numa tomada de uma matriz `onda` pede regravar a base daquela tomada.

## 4. O que não foi verificado

- Que o +16 do hot-hatch (60389 × 60373) tem a mesma causa: só o −45 do eletrico-urbano foi reproduzido e decomposto na página.
- Não existe teste de paridade Node × navegador no `npm test` (precisa de Chrome); só o teste do sinal (que se ignora sem Chrome).
- Outra máquina: o ruído medido é 0 em SwiftShader nesta máquina; com GPU real ou outra versão do Chrome o ruído pode passar de 0 e o limite de 0,002 % pode reprovar sem mudança real. Meça duas rodadas antes de confiar.
- Os `.mjs` ficam tipados como `any` nos testes (`allowJs`).
- A matriz `global` (429 tomadas) não foi rodada de novo nesta iteração; só as 36 sentinelas.
- Sobraram perfis temporários `vc-capture-*` em `/tmp` de origem desconhecida (de execuções anteriores, não deste trabalho); não mexi neles.
- ARM, Windows e macOS.
