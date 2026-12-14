# ADR-22 — Som do motor por carro: síntese procedural em TypeScript portada do engine-sim

- **Status:** aceita (13/12/2026 — decisão do mantenedor registrada no briefing da tarefa; evidência em "Evidência")
- **Data:** 13/12/2026
- **Revisar se:** o timbre sintetizado não agradar ao ouvido do mantenedor (avaliação que só ele pode fazer, ver "Não verificado"), se o custo do núcleo no worklet passar de ~50 ms por segundo de áudio no hardware alvo, ou se o motor 3D exigir acústica acoplada à geometria real (cofre, posição dos escapamentos).
- **Relaciona-se com:** [ADR-01](adr-01-parametros-em-camadas.md) (o arranjo é chave do módulo `powertrain`) · [ADR-02](adr-02-materiais-cpu.md) (mesma filosofia: algoritmo de referência reescrito em TS, sem dependência em tempo de execução) · [ADR-21](adr-21-fisica-por-carro.md) (giro, acelerador e corte vêm da física que este ADR estende) · [ADR-18](adr-18-modo-dirigir.md) (Modo Dirigir) · [ADR-23](adr-23-motor-termodinamico.md) (o núcleo termodinâmico que alimenta esta síntese, com partida/backfire/espacialização).

## Contexto

Nenhum carro tinha som. O mantenedor decidiu que **cada carro tem o som do seu próprio motor**, gerado proceduralmente a partir da receita e guiado pelo giro e pelo acelerador que a física já produz: prioridade 1 no Modo Dirigir; prioridade 2 na sala de dinamômetro, com a mesma voz seguindo o giro da puxada.

O repositório de referência é o [engine-sim](https://github.com/ange-yaghi/engine-sim) (ange-yaghi, MIT): ele simula pistões, virabrequim, coletores e escape físico, e sintetiza o som a partir dos pulsos de combustão por cilindro. Reutilizar o método sem importar a máquina de simulação inteira é a decisão deste ADR.

Três decisões do mantenedor vieram com a tarefa e não são reabertas aqui: (1) portar o método de síntese para TypeScript, sem WASM nem amostras gravadas; (2) criar um parâmetro novo de arranjo do motor (`powertrain.engineLayout`, `type: 'part'`, cards com ícone SVG), desenhado para servir depois à geometria do motor 3D; (3) o elétrico pode ter um zumbido simples proporcional à rotação, ou silêncio — decidido abaixo.

## Decisão

1. **Portar para TypeScript, em `src/core/audio/`, só o método de síntese do engine-sim** (estudado no clone de leitura `85f7c3b`, fora do worktree, sem executar nada dele):
   - **Filtros** (`filters.ts`): Butterworth passa-baixas, passa-baixas de um polo e ressonador passa-faixa, reescritos na forma dos do engine-sim.
   - **Pulso de escape por cilindro** (`exhaust-pulse-table.ts`, `cam-lobe.ts`): cada ignição abre a válvula de escape do seu cilindro alguns graus depois; a forma do pulso é o lóbulo harmônico de came do engine-sim (levantamento, duração e expoente `gamma` da mesma família de parâmetros), drenado pelo próprio fluxo.
   - **Canal de escape por banco** (`exhaust-channel.ts`, `exhaust-resonator.ts`): os pulsos de cada banco atravessam uma cadeia de ressonadores+filtros que faz o papel da linha de atraso/coletor do engine-sim em versão reduzida.
   - **Ruído entre admissão e escape**, filtro de jitter, leveler de ganho e `LevelingFilter` para nenhum arranjo estourar nem sumir (o ganho vai até 40×; a loudness final sai da curva `loudness()` do volume).
   - **Síntese de combustão** (`combustion-engine-synthesizer.ts`): avança o ângulo do virabrequim pelo `revolutionsPerMinute` que a física reporta e dispara os pulsos na ordem de ignição do arranjo. Ruído de PRNG semeado (Mulberry32/FNV-1a de `core/random`), nunca `Math.random`.
   - **Síntese elétrica** (`electric-motor-synthesizer.ts`): três parciais fixas (6ª, 12ª e 18ª ordens do eixo), ganho que cresce com a rotação e com o acelerador, silêncio absoluto parado. É o "zumbido simples de inversor" da decisão 3 — um elétrico seu-verdadeiro, não um motor de combustão disfarçado.
   - **Controlador puro** (`engine-sound-control.ts`): rampa de acelerador (pressiona devagar, solta rápido), corte de ignição de ~120 ms na troca de marcha, corte do limitador com o pedal embaixo perto do corte, e sanitização de qualquer valor que chegue (a borda de confiança é a porta do worklet). Produz o `EngineSoundControl` que o sintetizador consome — o mesmo objeto nos testes offline e no navegador.
   - **Renderização offline idêntica à do worklet** (`render-engine-sound.ts`): blocos de 128 amostras, para o teste em Node provar o sinal que o navegador vai tocar.

2. **Tabela de arranjos em dado puro, em `src/model/powertrain/engine-layouts.ts`**: cilindros, disposição (`inline`/`boxer`/`v`/`rotary`), número de bancos, ângulo entre bancos (180° no boxer, ângulo do V), tipo de virabrequim (`flat-plane`, `cross-plane`, `three-plane`, `split-pin`, `five-plane`, `eccentric`) e a sequência completa de ignições (cilindro, banco e ângulo em 720°, somando 720°). Ordens de ignição e virabrequins de passeio conferidos contra os scripts de motor do engine-sim (`assets/engines/atg-video-2`: 2JZ I6, GM LS V8, Ferrari F136 V8, Lexus LFA V10, V6 even-fire). Arranjos: `i3`, `i4`, `i6`, `boxer-4`, `boxer-6`, `v6`, `v8-cross-plane`, `v8-flat-plane`, `v10`, `v12` e `rotary-2` (o décimo primeiro além do mínimo do briefing: o preset `car.tuner-rx7` é um RX-7, e rotativo não é nenhum dos outros dez).
   - **O V8 tem os dois virabrequins, como arranjos separados** (`v8-cross-plane` e `v8-flat-plane`). Não é preciosismo de catálogo: os dois têm intervalos até iguais (90°), mas o cruzado dispara duas vezes seguidas o mesmo banco (`01011010`) e o plano alterna (`01010101`) — é essa a diferença que o ouvido reconhece no "ronco irregular" americano contra o "grito regular" de corrida, e é também um campo distinto (`crankshaftType`) para o futuro virabrequim 3D. Os presets clássicos americanos recebem o cruzado.
   - `shortcut:` o `v6` é o 60° even-fire de passeio (split-pin), não o 90° de F1 atual nem um odd-fire; trocar quando um preset pedir o outro (`src/model/powertrain/engine-layouts.ts`).

3. **Perfil sonoro derivado, sem tocar o contrato** (`src/model/powertrain/engine-sound-profile.ts`, `deriveEngineSoundProfile`): recebe a receita e o `VehiclePhysicsSummary` que o ativo já traz e devolve marcha lenta e corte (das curvas existentes), "corpo" do pulso (do torque de pico), comprimento/abertura do escape (de `powertrain.exhaustLayout` e `powertrain.exhaustTipDiameterMm`: dois canais só quando o arranjo tem dois bancos **e** o escape os separa) e o texto da semente de ruído (arranjo|classe|escape|diâmetro — o mesmo carro soa sempre igual, carros diferentes quase nunca). **Nenhum campo novo em `AssetMetadata`/`VehiclePhysicsSummary`**: o perfil é derivável da receita a qualquer momento, então não há o que migrar nem o que versionar no GLB.

4. **Casca de áudio no navegador, em `src/rendering/audio/`** (fora de `core`, que segue headless e sem DOM):
   - `engine-sound-worklet.ts`: o `AudioWorkletProcessor` — recebe o perfil uma vez e o controle por quadro, roda o núcleo puro de `core/audio` nos blocos de 128 do navegador e copia o mono para os dois canais. Se o controle parar de chegar (aba oculta, sala fechada), o volume zera em 0,3 s em vez de deixar um ronco pendurado.
   - `engine-sound-player.ts`: dona do `AudioContext` e do nó. Contexto só nasce **depois de um gesto** (pointerdown/keydown capturados; entrar no Dirigir é um clique).
   - `engine-sound-messages.ts`: o contrato das mensagens entre página e worklet, validado na borda (`isEngineSoundWorkletMessage`, `sanitizeEngineSoundControl`).
   - O carregamento é `engine-sound-worklet.ts?worker&url`: o Vite empacota o worklet como chunk separado no build (ver "Evidência").

5. **Entrada pelo laço que já roda a física**, em `src/rendering/viewport/viewport.ts`:
   - **Dirigir**: a cada quadro, `DriveState.engineRevolutionsPerMinute`, o acelerador (`driveInput.throttle`), o `gearIndex` (a troca corta a ignição por ~120 ms no controlador) e o corte do limitador (inferido do giro×pedal no controlador). Carro no modelo arcade (sem `dynamics`) **fica mudo**: não há giro de motor para seguir.
   - **Dinamômetro**: o mesmo player seguindo o giro da puxada, com o pedal no fundo; o quadro de playback (`DynoPlaybackFrame`) ganhou `revolutionsPerMinute` e `gearNumber` para isso. Fora dos dois modos (estúdio), `silence()` apaga a voz.
   - Troca de carro (`setAsset`) recalcula o perfil; montar o viewport chama `dispose()` do player.

6. **Liga/desliga e volume são configurações de viewport**, via o comando existente `session.setViewport` (campos `engineSoundEnabled`, padrão `true`, e `engineSoundVolume`, 0–1, padrão `0,6`, validados no registro em `src/model/settings.ts`): não entram na receita nem no histórico, como as demais opções de exibição. UI: um switch e um slider (`src/ui/engine-sound-controls.ts`) no HUD do Dirigir e no cabeçalho da sala do dinamômetro — os dois lugares onde o som toca — acessíveis (switch com `role="switch"`/`aria-checked`, slider com rótulo, foco visível pelo `:focus-visible` global) e sincronizados do snapshot; soltar o slider devolve o foco ao documento para as setas do volante não brigarem com o volume.

7. **Módulo `powertrain` v7 e `CAR_GENERATOR_VERSION` 21**: a chave `powertrain.engineLayout` é `type: 'part'` (cards com ícone SVG `engine-layout-*`, nunca dropdown), `affects: 'metadata'`, sorteada depois da classe de motor (`randomOrder: 2`, pesos por classe em `randomWeightsWhen` — um V12 nunca cai num carro econômico). No elétrico ela fica **indisponível por `visibleWhen`** (dado, não `if` na UI) e a família fixa o valor no padrão enquanto elétrico (`normalizeCarParameters`, mesmo padrão de `enginePosition`), então receita antiga abre com o padrão `i4` e sem erro. Os presets reais receberam o arranjo verdadeiro onde ele difere do padrão (tabela na ficha do `powertrain`, seção v7; o teste pinha o arranjo efetivo dos 29).

## Alternativas rejeitadas

| Alternativa | Por que não |
|---|---|
| Compilar o engine-sim para WASM | Arrasta C++, simulação de pistão/virabrequim inteira e a cadeia de build para tocar um som cujo giro já vem de `stepDrive`. O método (pulsos por cilindro → coletor → filtros) é pequeno e portável; a física dele, não. Custo de manutenção alto para zero ganho de timbre provado. |
| Amostras gravadas (loops por carro/arranjo) | O som precisa ser contínuo em qualquer giro e qualquer acelerador, e mudar quando o usuário troca escape ou classe: amostra não interpola isso, e um banco de loops por arranjo×giro×escape é peso morto no repositório com problema de licença das gravações. Procedural a partir da receita é a única forma de o Fusca soar Fusca e o Evo soar Evo sem gravar Evo nenhum. |
| Portar o engine-sim inteiro (pistão, came, fluxo de gás) | O briefing manda portar **o método de síntese**, não o simulador. O giro já é física nossa (ADR-21); duplicar a de lá criaria duas físicas brigando pelo mesmo número. |
| Fork `Engine-Simulator/engine-sim-community-edition` como fonte | O GitHub não detecta licença nele. Fonte sem licença reconhecível não entra nem como referência de leitura. |
| Silêncio no elétrico | Desperdiça o modo: um zumbido de inversor proporcional à rotação marca o carro elétrico como distinto sem fingir combustão, e custa um oscilador por parcial. (O mantenedor pode reverter com um campo na mesma tela — a decisão está registrada na ficha.) |
| Um único V8 (só cruzado, o americano) | Apagaria o flat-plane de corrida, que é sonoramente outra assinatura (bancos alternados) e uma geometria de virabrequim distinta no futuro motor 3D. Dois ids numa tabela de dados custam menos que uma exceção no código. |

## Licença

O método, as fórmulas e os parâmetros portados vêm do [engine-sim](https://github.com/ange-yaghi/engine-sim), de ange-yaghi, **MIT** (`Copyright 2022 AngeTheGreat (Ange Yaghi)`), estudado no clone somente-leitura em `85f7c3b` (depth 1, sem submodules, nada executado nem compilado dele). Atribuição integral em [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md), no mesmo formato da entrada do GLSL Studies. Nenhuma dependência entra em tempo de execução: o código portado é reescrito em TypeScript neste repositório.

## Consequências e limites

- **`core` ganhou um subdomínio** (`core/audio/`): continua headless (sem DOM, sem Web Audio, sem relógio) e é testado em Node; a fronteira nova (`rendering/audio/` → `core/audio` → `model/powertrain`) está pinada em `tests/architecture.test.ts` (direção de camadas e ausência de ciclos — a interface `EngineSoundSource` vive sem importar os sintetizadores justamente para isso).
- **O som não entra no GLB nem na receita**: é sessão (viewport), como grade e wireframe. Exportar o carro não exporta o ronco — se um dia o produto quiser "som na exportação", é ADR novo.
- **O escape era uma cadeia de ressonadores**: substituída na segunda rodada (ver "Completude do porte") pela linha de atraso + convolução com a resposta do tubo. O comprimento do tubo por `exhaustLayout` segue dado de tabela (`design-range`), não medição. Intake e ruído mecânico são aproximações por ruído filtrado, não modelos.
- **Limites medidos, não ouvidos**: em marcha lenta com o pé fora, V8 e V12 saem muito baixos (RMS 0,016 e 0,005 a volume 0,9 nos WAVs de medição) — o leveler segura os picos da varredura, não o sussurro da lenta. Se o mantenedor achar a lenta magra demais, o ajuste é de parâmetro no sintetizador/perfil, não de arquitetura.
- **O rotativo é simplificado**: dois rotores, quatro pulsos por ciclo do eixo excêntrico, sem a geometria de faces do Wankel real. Basta para o RX-7 do preset soar rotativo e não-pistão.
- **Fora do escopo**: som de partida, backfire/afterfire, pneu e vento, skid, buzina; espacialização/posição do escape no carro; ganho por distância de câmera. Tudo isso é evolução natural sobre o mesmo núcleo (o controle já é um objeto nomeado).

## Completude do porte (13/12/2026, segunda rodada)

A pedido do mantenedor ("porte tudo que ainda falta"), a cadeia de síntese foi completada no método do engine-sim, sobre a base já mergeada:

- **Atraso de primário por cilindro** (`primaryDelaySecondsForRank`): cada evento atrasa `(0,40 m + 0,06 m × posição no banco)/343` antes de somar no banco — o blowdown viaja o tubo do cabeçote, como o `DelayFilter` por cilindro do simulador de pistões deles.
- **Coletor por banco**: a soma passa por um passa-baixas unipolar com corte do volume (comprimento × abertura), o papel do volume do coletor do `ExhaustSystem`.
- **Convolução com a resposta do tubo**: o banco de ressonadores vira convolução particionada (FFT de 256, partições de 128 — a forma direta deles custaria ~200 M MAC/s num worklet) com IR **gerada da geometria** (chegada direta em `L/c` + modos de quarto de onda `f(n)=(2n−1)c/4L` com decaimento `Q≈2,5+4·abertura`), mix `0,85+0,15·abertura` (≈ o `convolution = 1.0` padrão deles, cuja IR vem de WAV). O particionado foi verificado contra a convolução direta nos testes (erro < 1e-4).
- **Admissão por cilindro**: o mesmo lobo rodado 180° (centro em +450°), passa-baixas, ganho só com o acelerador — a respiração que no original entra pela mistura de derivada.
- **Ticks de válvula**: rajada curta de ruído a cada início de abertura (escape e admissão), decaindo em ~4 ms.
- **Lenta audível**: piso de loudness 0,25→0,30 e ataque do blowdown com `√lift` (doze lobos largos somavam quase constante e apagavam a fundamental do V12; o teste de fundamental por arranjo voltou a passar nos 11). RMS de lenta medido: V8 cross-plane 0,091 e V12 0,082 a volume 0,9, contra 0,016/0,005 da primeira rodada.
- **Não portado, por decisão registrada**: a simulação termodinâmica inteira (pistões/gases) — o giro e a carga já vêm da nossa física, e a alternativa foi rejeitada acima; o som de partida (não há evento de partida na UX); o `FeedbackCombFilter` deles é código morto no original (sem nenhum uso), então não entrou. Espacialização pelo escape segue fora de escopo.

## Evidência

- **Testes do núcleo e dos dados** (`tests/engine-layouts.test.ts`, `tests/engine-sound.test.ts`, `tests/commands.test.ts`): a tabela soma 720° por arranjo com cada cilindro uma vez por ciclo (rotor, duas); a frequência de ignição medida no sinal renderizado (Goertzel) é `rpm/60 × cilindros/2` em 7 arranjos × 2 giros, >60× acima das frequências entre harmônicos; mesma entrada ⇒ mesmo buffer, sem NaN, pico ≤ 1 em varredura com cortes; silêncio exato com volume zero; bloco a bloco = renderização inteira; valores hostis do worklet sanitizados; perfil por preset (Fusca boxer-4, Skyline i6, os 29 pinados); migração sem o parâmetro; comandos `session.setViewport` com os campos novos (sucesso e erro). Contagem completa da suíte e do build: ver a entrada no [CHANGELOG](../../CHANGELOG.md).
- **Build**: `npm run build` verde e o worklet empacotado como chunk próprio (`dist/assets/engine-sound-worklet-*.js`, ~12 kB) — o `?worker&url` passa no Vite.
- **Navegador** (Chrome headless + SwiftShader, Vite na porta 3060, entrada confiável via CDP): entrar no Dirigir cria um `AudioContext` em estado `running` com um nó de worklet; acelerar leva o HUD a 46 km/h e 6.261 rpm com o som seguindo; o switch desliga (slider desabilita) e religa; na sala do dinamômetro os mesmos controles aparecem no cabeçalho e o contexto segue `running` durante a puxada; nenhum erro de página no console além do `404 /favicon.ico` pré-existente. Capturas em `captures/` fora do commit (ver CHANGELOG).
- **WAVs de medição** (`captures/som-motor/`, fora do commit): Fusca (boxer-4), `car.evo-sedan` (i4), um V8 (`car.cupe-classico`, cross-plane) e um V12 sintetizado por receita (não há preset V12) em marcha lenta, 3.000 rpm e varredura até o corte com limitador — fundamental de ignição conferida, picos e maior passo entre amostras reportados no CHANGELOG.
- **Segunda rodada (13/12/2026):** `tests/engine-sound.test.ts` com 47 testes (equivalência do convolutor particionado vs. direta, chegada/decaimento da IR gerada, atraso de primário, piso de lenta nos V8/V12); WAVs novos em `captures/som-motor-v2/` (lenta RMS 0,082–0,146; picos de varredura ≤ 0,90); navegador na 3020 sem erros além do favicon pré-existente. O timbre segue sem julgamento de ouvido humano além da escuta do mantenedor.

## Não verificado

- **O timbre.** Ninguém ouviu: nem o autor (sem saída de áudio no ambiente), nem uma pessoa. Os WAVs estão em `captures/som-motor/` para o mantenedor escutar e dizer se o Fusca ronca, se o V8 cruza e se a lenta do V12 não sumiu. Até lá, "soa bem" é hipótese, não resultado — o que foi verificado é frequência, nível, ausência de cliques e de NaN.
- GPU real e áudio em hardware real (o teste foi headless com SwiftShader; o Chrome headless sem GPU ainda assim roda o áudio de verdade no perfil de teste).
- Tempos de troca de marcha reais do Dirigir e o offset de latência do `AudioContext` em máquinas fracas (o player usa `latencyHint: 'interactive'`; um corte de 120 ms com latência alta pode soar atrasado — ajuste é de parâmetro, não de estrutura).
