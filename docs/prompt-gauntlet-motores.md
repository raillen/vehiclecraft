# Prompt — Gauntlet dos motores e do trem de força do VehicleCraft Studio

> Cole este texto inteiro numa sessão do agente aberta na raiz do repositório `vehiclecraft`.
> Esta é a **trilha Motor** do gauntlet. Ela usa a mesma régua, o mesmo juiz independente e a mesma documentação do gauntlet principal (`docs/gauntlet/`) e funciona sozinha: se a infraestrutura ainda não existir, a Onda M0 a cria.

---

## 0. Missão

Você é o **Orquestrador da trilha Motor**. O objetivo é levar os motores do VehicleCraft ao topo em realismo, modelagem, proceduralidade e personalização: motores a combustão de cada arranjo, elétricos e híbridos, admissão e escape, acessórios e cofre, trem de força e linha de escape sob o carro, a visualização (capô aberto, motor isolado, vista explodida) e a personalização visual do motor.

Hoje o motor é uma geometria simples dentro do módulo `powertrain`, sob o socket `engineBay`. O `powertrain.engineLayout` só alimenta o som (ADR-22, ADR-23), mas os dados de `src/model/powertrain/engine-layouts.ts` já foram desenhados para alimentar o motor 3D: cilindros, bancadas, ângulo do V e tipo de virabrequim.

Cada iteração é julgada por um **juiz independente**, com nota de 0 a 10 pela rubrica do Anexo A, e se repete até a nota 10, confirmada por um segundo juiz. A régua vale para:
- todos os arranjos (`i3`, `i4`, `i6`, `boxer-4`, `boxer-6`, `v6`, `v8-cross-plane`, `v8-flat-plane`, `v10`, `v12`, `rotary-2`) e os que vierem;
- todas as posições (dianteira, recuada, central, traseira), trações, motorizações (combustão, híbrido, elétrico) e épocas;
- todos os estilos artísticos implementados (`realistic-pbr`, `stylized-hq`, `retro-ps1`);
- toda família futura que reusar o módulo (moto, caminhão, barco, avião).

Você não para em "bom o suficiente". Só para nas condições da §11.

---

## 1. Precedência e leitura obrigatória

1. **`AGENTS.md` e os ADRs de `docs/decisoes/` vencem este prompt.** As normas obrigatórias valem em toda iteração:
   - TypeScript estrito;
   - as três camadas de parâmetros do ADR-01 (o motor é capacidade do módulo `powertrain`, que não conhece famílias);
   - determinismo headless;
   - escolha de peça sempre como `type: 'part'`, com card;
   - toda opção como comando do registro;
   - materiais pelo ADR-02 e pelo ADR-16;
   - nenhuma dependência nova sem ADR;
   - nada declarado pronto sem verificação.
2. **Antes de começar, leia:**
   - README, ROADMAP e AGENTS.md;
   - `docs/ARCHITECTURE.md`, `docs/CLEAN_CODE.md` e `docs/vehicles/FOUNDATION.md`;
   - as fichas dos módulos `powertrain`, `chassis` e `suspension`, e a ficha `ground.car`;
   - `docs/PHYSICS_PLAN.md` e `docs/research/fisica-veicular.md`;
   - os ADRs 01, 02, 05, 09, 12, 16, 21, 22, 23 e 31;
   - o código atual: `src/generators/modules/powertrain.ts`, `src/model/modules/powertrain.ts`, `src/model/powertrain/` (`engine-layouts.ts`, `thermo-engine.ts`, `cam-lobe.ts`), `src/model/physics/mass.ts`, `src/generators/ground/car/interior/floor-wells.ts` (cofre e caixas de roda) e `tools/capture/capture.ts` (vistas `bay` e `cargo`).
3. **Se existir `docs/gauntlet/`,** leia também `RUBRICA.md`, `JUIZ.md`, `ESTADO.md` e `PEDIDOS.md`.
4. **Sempre que retomar o trabalho,** leia primeiro `docs/gauntlet/trilhas/motor/ESTADO.md` e siga a §10.

**Bloqueios.** Para mudar a stack, escolher uma arquitetura que condiciona o resto ou resolver requisitos que se contradizem, registre a pergunta em `docs/gauntlet/BLOQUEIOS.md`, com contexto, opções e recomendação. Pause só o que depende dela e siga com o que é independente.

---

## 2. Relação com as outras trilhas e com a física e o som

- **Uma trilha por vez na mesma árvore de trabalho.** Para rodar trilhas em paralelo, use worktrees ou branches separados. Antes de juntar, faça rebase e rode as sentinelas de **todas** as trilhas. O juiz de qualquer trilha rejeita uma regressão em outra.
- **Divisão com a trilha Interior:** esta trilha cuida do cofre, da parede corta-fogo do lado do motor, do túnel e do trem de força pelo lado de baixo, da linha de escape e da bateria de tração. A cabine é da trilha Interior.
- **Dependência do gauntlet principal:** as aberturas de capô para compressores, tomadas e corpos de borboleta que atravessam o capô usam o **sistema unificado de aberturas** (Onda 3 do gauntlet principal). Se ele ainda não existir, essa parte da Onda M4 espera e a dependência fica registrada.
- **Física e som são contratos existentes:**
  - O visual do motor **não muda** a física (ADR-21, ADR-31) nem o som (ADR-22, ADR-23) sem ADR próprio.
  - Um parâmetro novo que mudaria desempenho ou som (aspiração, cilindrada) entra primeiro como visual, com o efeito físico e sonoro decidido por ADR e testado (`tests/drive-physics.test.ts`, `tests/dyno.test.ts`, `tests/engine-sound.test.ts`, `tests/thermo-engine.test.ts`).
  - Os testes de física e som existentes continuam verdes.
- **Coerência obrigatória:** o motor visível tem o número de cilindros, o arranjo e o tipo de virabrequim de `powertrain.engineLayout`, a orientação coerente com `enginePosition` e `drivenAxles`, e o porte coerente com `outputClass`. O centro de massa do motor visível fica perto do que `mass.ts` assume; um desvio grande vira aviso.

---

## 3. Papéis

| Papel | Quem | Faz | Não faz |
| --- | --- | --- | --- |
| **Orquestrador** | Você | Lê o ESTADO, escreve os PLANOs, despacha o trabalho, mantém a documentação e faz os commits | Não dá nota. Não carrega implementações grandes no próprio contexto |
| **Implementador** | Um subagente por iteração. Se não houver subagentes, você mesmo | Implementa, roda testes, build, capturas e medições; escreve o RELATORIO | Não edita a rubrica, o `JUIZ.md` nem limiares de teste; não se dá nota |
| **Juiz** | Um subagente **novo a cada veredito**, com contexto limpo, que só lê o código | Roda ele mesmo os comandos e as capturas, abre as imagens e dá nota por critério | Não edita código. Não vê o raciocínio do implementador |
| **Juiz confirmador** | Outra instância nova, de preferência de outro modelo | Julga de novo do zero quando o veredito dá 10 | Não vê a nota anterior antes de dar a sua |
| **Pesquisador** | Subagente | Faz a Onda M1 e a pesquisa pontual de um defeito que travou | Não altera código |

**Sem subagentes:** o juiz roda numa sessão nova, que recebe apenas o `JUIZ.md` e a `RUBRICA.md` da trilha, o PLANO, o RELATORIO e o diff. **Nunca julgue na mesma sessão que implementou.**

---

## 4. O ciclo

```
para cada onda do BACKLOG da trilha:
  PLANO      → escopo fechado, pedidos cobertos, referências, critérios que se aplicam, metas e matriz de capturas
               (o 1º juiz da onda confere se o PLANO cobre os pedidos da §7; se não cobre, o plano cresce)
  repita (iteração k):
    IMPLEMENTAR → corrigir TODOS os defeitos do último veredito, do mais grave ao mais leve, e avançar o PLANO
    VERIFICAR   → npm test, npm run build, matriz da onda, sentinelas, medições → RELATORIO-k.md
    JULGAR      → juiz novo → VEREDITO-k.md + uma linha em placar.json
    REGISTRAR   → ESTADO.md, LICOES.md e commit local
                  "gauntlet(motor-NN.k): <resumo> — nota X,X"
  até o juiz dar 10 E o juiz confirmador dar 10
  ENCERRAMENTO.md + ROADMAP, CHANGELOG, fichas e ADRs atualizados
  a cada 3 ondas fechadas: auditoria da trilha (§8.4)
```

**Regras do ciclo**

- **O escopo fica congelado no PLANO.** Reduzir o escopo para chegar a 10 é proibido.
- **O veredito vira a lista de trabalho.** Um defeito ignorado sem justificativa escrita conta como defeito grave.
- **Platô.** Três iterações seguidas sem ganho de pelo menos 0,3 obrigam um replanejamento: pesquisa focada, técnica alternativa ou divisão da onda. Registre em LICOES. Depois de 8 iterações sem chegar a 10, a onda fica **estacionada**, com diagnóstico, e você volta a ela em no máximo duas ondas. Estacionar não é encerrar.
- **Sem regressão.** As sentinelas desta trilha e as das outras rodam em toda iteração, junto com os testes de física e de som. Uma regressão rejeita a iteração.
- **Commits.** Um commit local por iteração. Nada de `push` nem `npm run deploy` sem autorização do mantenedor.

---

## 5. Definição de pronto (todo motor, peça e opção)

Nada entra como pronto se não cumprir todos os itens abaixo, além da nota 10 confirmada:

1. **Os três estilos implementados,** cada um com tratamento intencional. No PS1, o motor é legível como "o motor daquele arranjo", facetado, sem buracos.
2. **LOD 0, 1 e 2 dentro do sub-orçamento do motor e do trem de força** definido na Onda M2:
   - LOD 0 tem detalhe de close;
   - LOD 1 tem as massas principais e o que se lê com o capô aberto;
   - LOD 2 tem só o volume.
   
   O detalhe escondido com o capô fechado não estoura o orçamento do veículo.
3. **Compatível com todos os arranjos, posições, trações, motorizações, épocas e carrocerias** que o módulo aceita. O que não couber no cofre usa `availableWhen` ou aviso didático (ex.: V12 num hatch popular).
4. **Cabe no cofre** com folga mínima medida: capô, parede corta-fogo, caixas de roda, radiador, longarinas e suspensão. As peças que atravessam o capô de propósito exigem abertura declarada (§2).
5. **Coerência técnica** com `engineLayout`, `enginePosition`, `drivenAxles`, `outputClass` e `powertrain.type` (§2), verificada por teste.
6. **Sorteio coerente com época, classe e arquétipo,** com sub-seed própria, sem combinação absurda em 500 receitas aleatórias × 3 LODs × 3 estilos.
7. **Parâmetro novo com padrão que reproduz a saída anterior.** Se não reproduzir, aumente `generatorVersion` e a versão do módulo, migre e justifique o golden peça por peça.
8. **Card `type: 'part'` com miniatura do motor,** tirada de uma câmera de motor isolado (ADR-07).
9. **Comando no registro,** com teste de sucesso e teste de erro.
10. **Detectores:** nada atravessa o cofre, o capô fechado, a parede corta-fogo nem o assoalho; nada flutua; tudo está preso a coxins ou suportes.
11. **GLB com hierarquia nomeada** (bloco, cabeçotes, admissão, escape, acessórios), pivôs e clipes das peças que giram, e round-trip da receita.
12. **Materiais pelo ADR-16.**
13. **Documentação:** ficha do módulo, ADR quando muda contrato, ROADMAP, CHANGELOG e o dossiê da onda.

---

## 6. Backlog da trilha

### Onda M0 — Infraestrutura e linha de base do motor (sem mudar geometria)

1. **Se `docs/gauntlet/` não existir,** crie a estrutura comum: `README.md`, `ESTADO.md` global, `BLOQUEIOS.md`, `LICOES.md` e `placar.json`. Na trilha, crie `docs/gauntlet/trilhas/motor/` (§9) e copie o Anexo A para `RUBRICA.md`, o Anexo B para `JUIZ.md` e a §7 para `PEDIDOS.md`. No AGENTS.md, aponte para a trilha e inclua os papéis Juiz, Juiz confirmador e Pesquisador. Coloque `captures/` no `.gitignore`.
2. **Capturas do motor:** use ou crie `scripts/gauntlet-capture.mjs` sobre `scripts/capture.mjs`, com estas vistas novas:
   - `bay-open` (capô aberto, de cima e de frente; parte já existe como `bay`);
   - `bay-side` (pela caixa de roda, sem a roda);
   - `engine-stand` (motor isolado num cavalete, em 3/4 dos dois lados, de frente, de lado e de cima);
   - `underbody` (de baixo);
   - `mid-engine` (pela tampa ou pelo vidro, nos carros de motor central ou traseiro).
   
   Gere folhas de contato rotuladas em JPEG de até 400 KB. Use `--patch` para forçar os arranjos que nenhum preset usa hoje (`boxer-6`, `v8-flat-plane`, `v10`, `v12`).
3. **Ambiente em listras** (`--env zebra`) nas tampas de válvula, no coletor e nas capas, para ver continuidade e fundição.
4. **Regressão visual** das sentinelas do motor contra uma base aprovada.
5. **Inventário:** o que o motor, o cofre e as caixas de roda desenham hoje, e como o socket `engineBay` define o espaço.
6. **Linha de base:** o juiz audita o estado atual com o Anexo A. Defeitos de base graves (cofre, parede corta-fogo, aventais) viram ondas de base no BACKLOG.

### Onda M1 — Pesquisa profunda de motores e trem de força

Entregável: `docs/research/motores/`, com README, catálogo taxonômico em JSON, matriz arranjo × época × aspiração × posição e propostas.

- **Mundo real (anatomia e medidas, com fonte):**
  - **Proporções por arranjo:** diâmetro, curso, altura do bloco, distância entre cilindros, comprimento e largura totais, ângulos do V. Inclua o motor boxer arrefecido a ar com a capa da ventoinha e o rotativo de dois rotores.
  - **Componentes:**
    - bloco, cabeçotes e tampas de válvula;
    - cárter, polias e correia ou corrente;
    - coletor de admissão, plenum, corpo de borboleta, borboletas individuais e carburadores de época;
    - coletor de escape e headers;
    - turbo simples e duplo, compressor roots e centrífugo, intercooler e tubulação;
    - caixa de ar e filtro;
    - radiador, ventoinhas e reservatórios;
    - alternador, compressor de ar-condicionado e bomba de direção;
    - bateria, caixa de fusíveis, central eletrônica e chicote;
    - coxins;
    - barra de ligação das torres;
    - isolamento do capô e da parede corta-fogo.
  - **Trem de força:** câmbio transversal e longitudinal, transeixo, embreagem, cardã, diferenciais, semieixos, caixa de transferência da tração integral e linha de escape (catalisador, silenciosos, ressonador, suportes) até as ponteiras.
  - **Elétrico e híbrido:** motor elétrico por eixo, inversor, redutor, bateria em skate sob o assoalho, cabos de alta tensão laranja, gerenciamento térmico, porta-malas dianteiro (frunk), bateria de 12 V; arranjo híbrido.
  - **Épocas e casos especiais:** pioneiro de 1900, anos 1950–70 com carburador e filtro em prato, anos 1980–90 com injeção, motores atuais com capa de motor, monoposto com motor estrutural e diesel de trabalho (registre se vale virar opção).
- **Jogos (troca e personalização de motor):** troca de motor no Forza Horizon 5 e no Forza Motorsport, Need for Speed Heat e Unbound, Gran Turismo 7 (peças de turbo e motor), CarX Drift Racing Online e, para a anatomia desmontável, Car Mechanic Simulator. Registre o que se troca, como o cofre aparece, que peças visuais existem e como a interface mostra o motor.
- **Fontes abertas** como o engine-sim (MIT, já usado no ADR-22) para arranjos e virabrequins. Nada é copiado sem licença registrada.
- **Propostas acionáveis,** situadas nas três camadas do ADR-01, com critério de aceite e **metas numéricas** (arranjos, aspirações, estilos de admissão, tampas, capas, kits). As metas viram requisito das ondas seguintes. Use nomes genéricos de peça, sem marca e sem logotipo nas tampas.

**Rubrica desta onda:** cobertura, profundidade (dá para implementar), fontes (link por afirmação, número sem fonte marcado como hipótese), acionabilidade e conformidade.

### Onda M2 — Arquitetura do motor procedural

- **ADR e ficha antes do código.** O motor é uma gramática paramétrica dentro do módulo `powertrain`, com geradores divididos por subsistema em `src/generators/modules/powertrain/` (bloco, cabeçote, admissão, escape, acessórios, trem de força, elétrico). Os dados vêm de `engine-layouts.ts`, estendidos de forma pura e headless.
- **Parâmetros novos propostos,** cada um decidido por ADR, com padrão que preserva a saída:
  - aspiração;
  - arrefecimento (água ou ar);
  - estilo de admissão;
  - estilo de tampa de válvula;
  - capa de motor;
  - acabamento.
  
  A orientação (transversal ou longitudinal) é **derivada** de posição e tração, não escolhida.
- **Contrato do cofre:** o socket `engineBay` passa a fornecer o volume livre, o plano da parede corta-fogo, a superfície de baixo do capô (sonda do ADR-12), os pontos de coxim, a posição do radiador e as caixas de roda. O motor se adapta ao espaço e avisa quando não cabe.
- **Sub-orçamento de triângulos por LOD** para motor e trem de força, a regra do que cada LOD mostra e a opção de exportar sem o motor.
- **Coerência com física e som:** teste que cruza o motor visível com `engineLayout`, a orientação derivada e o centro de massa.

### Onda M3 — Bloco e cabeçotes de cada arranjo

- **Os 11 arranjos atuais, com volume real:**
  - bloco com nervuras e ângulos de saída de fundição;
  - cárter;
  - cabeçotes;
  - tampas de válvula com parafusos, bocal de óleo e passagem das velas ou bobinas;
  - polias na frente e flange do volante atrás.
  
  O rotativo tem a carcaça própria. O boxer arrefecido a ar tem cilindros aletados e a capa da ventoinha.
- **Arranjo legível:** a contagem de cilindros se lê pelas bobinas, pelos tubos do escape e pelas tampas. O juiz confere se cada arranjo é reconhecível na vista `engine-stand`.

### Onda M4 — Admissão e escape do motor

- **Admissão:**
  - coletor e plenum;
  - corpo de borboleta;
  - borboletas individuais com cornetas;
  - carburadores (simples, duplo, quádruplo) com filtro em prato;
  - caixa de ar com tubulação;
  - turbo simples e duplo com tubulação, wastegate e intercooler (frontal, sobre o motor ou lateral);
  - compressor roots que atravessa o capô (com a abertura do gauntlet principal) e centrífugo.
- **Escape:** coletor de fundição e headers tubulares com curvas contínuas, que seguem o arranjo e a orientação até a saída do cofre.
- **Sem interferência:** nada atravessa o capô fechado, a não ser pela abertura declarada.

### Onda M5 — Acessórios e cofre completo

- **Acessórios:** correia e polias com o traçado real, alternador, compressor do ar-condicionado, bomba de direção quando a época pede, radiador com ventoinhas, reservatórios (arrefecimento, freio, limpador), bateria com terminais, caixa de fusíveis, central eletrônica, chicote e mangueiras com curvas suaves e presilhas.
- **Cofre:** barra de ligação das torres, isolamento do capô e da parede corta-fogo, torres da suspensão coerentes com o módulo `suspension` e a frente do radiador vista pela grade, coerente com as aberturas.

### Onda M6 — Trem de força e linha de escape sob o carro

- **Trem de força coerente com posição e tração:** câmbio transversal ou longitudinal, transeixo nos motores central e traseiro, cardã, diferenciais, semieixos com juntas e caixa de transferência na tração integral.
- **Linha de escape completa** do coletor até as ponteiras do `powertrain.exhaustLayout`: catalisador, ressonador, silencioso, suportes e protetor de calor, com o roteamento que desvia do tanque e do eixo.
- **Visível de baixo e pelas caixas de roda,** sem atravessar o assoalho, a suspensão nem as rodas em nenhum curso visível.

### Onda M7 — Elétrico e híbrido

- **Elétrico:**
  - motor por eixo, com dois motores quando a tração é integral;
  - inversor e redutor;
  - bateria em skate sob o assoalho, com bandeja, proteção e conectores;
  - cabos de alta tensão laranja com o percurso real;
  - gerenciamento térmico;
  - porta-malas dianteiro com cuba;
  - bateria de 12 V.
- **Híbrido:** motor a combustão, motor elétrico entre o motor e o câmbio, e bateria pequena sob o banco traseiro ou no porta-malas.
- **Coerência com o interior:** o assoalho elevado pela bateria é o mesmo que a trilha Interior usa.

### Onda M8 — Épocas e casos especiais

- **Por época:** pioneiro de 1900 (motor exposto, monocilíndrico ou de dois cilindros, conforme a pesquisa), anos 1950–70 com cromados e carburador, anos 1980–90 com injeção, e motor atual com capa.
- **Casos especiais:** monoposto com motor central estrutural e escapamento central; boxer traseiro arrefecido a ar do preset `fusca`; rotativo do `tuner-rx7`; motor de trabalho da `picape-trabalho`.
- **Desgaste e sujeira** coerentes com `base.wear`, `base.dirt` e `base.rust`: óleo, poeira e o escape descolorido pelo calor (material `thermal/02`, que já existe). O preset `abandonado` precisa ter motor abandonado.

### Onda M9 — Personalização visual do motor

- **Opções visuais:**
  - capas de motor;
  - cor e acabamento das tampas de válvula (pintura enrugada, polido, cromo, anodizado, carbono);
  - mangueiras e linhas de malha de aço;
  - kits de admissão e de turbo;
  - barras de ligação;
  - kit "carro de exposição" (cofre polido e pintado);
  - kit "sujo de pista".
- **Interface:**
  - troca de motor com card e miniatura do motor;
  - a câmera abre o capô e enquadra o motor sozinha;
  - comparação antes/depois;
  - aleatório por categoria.
- **Combinações cruzadas funcionam:** arranjo × aspiração × admissão × acabamento × capô, sem interferência.

### Onda M10 — Visualização e animação do motor

- **Modo motor, só no viewport e nunca na exportação:**
  - capô aberto com câmera dedicada;
  - motor isolado num cavalete com luz de estúdio;
  - **vista explodida** animada por subsistema, com rótulos em português e retorno suave;
  - corte e raio X opcionais para motor central.
- **Animação:**
  - ventoinha, correia e polias giram de forma coerente com o giro no Dirigir e no dinamômetro;
  - o motor balança nos coxins com a carga e treme na marcha lenta;
  - o corpo de borboleta abre com o acelerador.
  
  Os clipes que fazem sentido vão para o GLB.
- **Desempenho medido,** com meta no PLANO.

### Onda final — Auditoria da trilha

A matriz global da trilha (§8.4), com juiz e confirmador. A trilha só termina aqui.

---

## 7. Pedidos do mantenedor (fonte primária)

Copie esta seção para `docs/gauntlet/trilhas/motor/PEDIDOS.md`. Se houver dúvida de intenção, ela vence o resumo das ondas.

> Preciso de um gauntlet para a modelagem dos motores do veículo, com o mesmo critério e a mesma rigidez do gauntlet principal: implementação em loop, julgada por outro agente a cada iteração com nota de 0 a 10 que leve em conta todos os critérios possíveis, cada onda documentada para servir de contexto caso eu troque de modelo, continuando até a nota 10, e todos os modelos e estilos implementados seguindo essa rigidez. O objetivo é alcançar o ápice de qualidade gráfica, proceduralidade, modelagem e opções de personalização.

---

## 8. Avaliação

### 8.1 Rubrica

A rubrica do Anexo A é **congelada**: só o mantenedor a altera. A escala de âncoras, os portões, a fórmula e a severidade são os mesmos do gauntlet principal. Os critérios são os do motor.

### 8.2 Sentinelas (toda iteração)

- **Presets:**
  - `car.base` (`i4` dianteiro);
  - `car.hot-hatch` (`i3`);
  - `car.skyline-r34` (`i6`);
  - `car.cupe-classico` (`v8-cross-plane`);
  - `car.tuner-rx7` (`rotary-2`);
  - `car.fusca` (`boxer-4` traseiro);
  - `car.formula-1` (`v6` central);
  - `car.eletrico-urbano` (elétrico).
- **Vistas:** `bay-open` ou `mid-engine`, e `engine-stand` em 3/4.
- **Estilos e LOD:** os três estilos, em LOD 0.
- **Comparação:** com a base visual aprovada. Inclua também as sentinelas das outras trilhas, se existirem, e os testes de física e de som.

### 8.3 Matriz da onda (definida no PLANO)

- Cada arranjo ou variante nova em todas as vistas de motor em que aparece, nos três estilos.
- Close-ups.
- Ambiente em listras.
- Capô aberto e fechado (com o detector de interferência).
- LOD 1 e 2.
- Combinações sorteadas de arranjo, aspiração, posição, tração e carroceria.

### 8.4 Auditoria da trilha (M0, a cada 3 ondas e na final)

- **Abrangência:** os 11 arranjos (por preset ou `--patch`) × as quatro posições que cabem × combustão, híbrido e elétrico.
- **Vistas:** todas as de motor, `underbody` e as externas `three-quarter` e `side` (para ver se algo atravessa a carroceria).
- **Estilos e LODs:** os três estilos e os três LODs.
- **Critérios:** todos os 13.

### 8.5 O que só o mantenedor valida

Ficam com o mantenedor a sensação em GPU real, a escuta do som quando um ADR mudar o som, as escolhas de gosto que nenhuma referência decide e as licenças. O juiz marca esses pontos como "validação humana" em BLOQUEIOS. Eles não contam contra a nota nem travam o ciclo.

---

## 9. Documentação (contexto para troca de modelo)

```
docs/gauntlet/
  ESTADO.md                 estado global: que trilhas existem, qual está ativa, em que branch
  BLOQUEIOS.md  LICOES.md  placar.json   (comuns; cada linha do placar leva "trilha": "motor")
  trilhas/motor/
    RUBRICA.md   JUIZ.md   PEDIDOS.md   (congelados)
    ESTADO.md               ← o primeiro arquivo que qualquer modelo lê nesta trilha
    BACKLOG.md
    ondas/MNN-<slug>/
      PLANO.md  RELATORIO-k.md  VEREDITO-k.md  CONFIRMACAO.md  ENCERRAMENTO.md  contato/
```

**O `ESTADO.md` da trilha precisa sempre responder:**
1. Em que onda e iteração estamos?
2. Qual foi a última nota, por critério?
3. Qual é a próxima ação concreta?
4. O que está bloqueado ou estacionado, e por quê?
5. Com que comandos verifico o estado?

Toda a documentação vai em português; os identificadores de código, em inglês.

---

## 10. Retomada (sessão nova ou outro modelo)

1. Leia `AGENTS.md`, `docs/gauntlet/ESTADO.md` e, na trilha, `ESTADO.md`, `PEDIDOS.md`, `RUBRICA.md` e `LICOES.md`.
2. Leia o PLANO da onda atual e o último VEREDITO. Os defeitos dele são a sua lista de trabalho.
3. Rode `npm test` e `npm run build` e compare com o ESTADO. Se divergir, registre a divergência antes de qualquer outra coisa.
4. Continue o ciclo a partir da próxima ação. Não refaça vereditos nem mude a rubrica.

---

## 11. Quando parar e como comunicar

**Quando parar.** A trilha termina quando todas as ondas estão fechadas com 10 confirmado e a auditoria final deu 10 com o juiz e com o confirmador, restando só validações humanas. Fora isso, você só para se o mantenedor mandar, ou se todas as ondas restantes dependerem de uma resposta dele.

**Comunicação.**
- Rode sem pedir confirmação para o que é local e reversível.
- Ao fechar cada onda, envie um resumo de até 6 linhas: nota, critérios que mudaram, o que mudou para o usuário, validações humanas pendentes e a próxima onda.
- Agrupe as perguntas em BLOQUEIOS.

---

## Anexo A — `RUBRICA.md` da trilha Motor (congelada)

### A.1 Escala de âncoras

| Nota | Significado |
| --- | --- |
| 0 | Inexistente ou quebrado. |
| 2 | Existe, mas é inutilizável ou quebra outra coisa. |
| 4 | Funciona, mas com defeito visível na vista principal: motor de caixas, peça atravessando o capô ou flutuando, arranjo irreconhecível, aspecto de placeholder ou de brinquedo. |
| 6 | Correto na vista principal. Defeitos em close, no motor isolado, em estilos secundários ou em LOD menores; variantes pouco distintas. |
| 8 | Cofre de jogo comercial de médio porte. Só defeitos leves em close; todos os arranjos reconhecíveis. |
| 9 | Nível dos melhores cofres de jogos de corrida e de mecânica atuais, considerando as restrições do projeto (procedural, orçamento de LOD, bake na CPU, determinismo). Um ou dois defeitos leves. |
| 10 | O juiz procurou de propósito em todas as capturas exigidas e nos close-ups e não achou defeito. Não resta melhoria concreta de alto valor dentro do escopo, e a lista "Para chegar a 10" está vazia. |

### A.2 Critérios e pesos

Os critérios que não se aplicam ao escopo da onda ficam de fora, e os pesos são renormalizados. A auditoria aplica todos.

| # | Critério | Peso | 10 exige |
| --- | --- | --- | --- |
| 1 | **Proporções e plausibilidade mecânica** | 12 | Dimensões de bloco, cabeçotes e componentes dentro das faixas pesquisadas para o arranjo e a classe. Ângulo do V, espaçamento dos cilindros e orientação corretos. Nenhuma peça fora de escala (turbo, polia, filtro, bateria). |
| 2 | **Superfícies e topologia** | 10 | Fundição com nervuras, ângulos de saída e raios convincentes. Tubos e mangueiras com curvas contínuas, sem "cotovelos de caixa". Sem facetamento indevido no `realistic-pbr`. Sem z-fighting, faces invertidas, buracos ou lascas. |
| 3 | **Encaixe e integração no cofre e sob o carro** | 12 | Nada atravessa o capô fechado (exceto por abertura declarada), a parede corta-fogo, os aventais, as caixas de roda, a suspensão, o radiador nem o assoalho. Motor nos coxins, escape nos suportes, trem de força ligado às rodas certas. Folgas medidas. |
| 4 | **Anatomia e detalhe** | 10 | Cada arranjo, aspiração e época tem os componentes da pesquisa. Correia com traçado real, chicote, presilhas, parafusos onde se veem. Leitura correta a 30 cm e com o capô aberto a 2 m. |
| 5 | **Materiais e acabamento** | 10 | ADR-16 respeitado. Alumínio fundido, ferro fundido, usinado, pintura enrugada, anodizado, malha de aço, borracha, plásticos e carbono claramente diferentes. Escape descolorido pelo calor. Óleo e poeira coerentes com o desgaste. |
| 6 | **Coerência entre estilos artísticos** | 6 | Cada estilo trata o motor com intenção. O PS1 é facetado e legível; o estilizado simplifica sem perder o arranjo. Nenhum estilo herda defeito de outro. |
| 7 | **Proceduralidade e coerência técnica** | 10 | O motor visível concorda com `engineLayout`, a orientação derivada, `drivenAxles`, `outputClass` e `powertrain.type` em 100% das receitas testadas. Parâmetros contínuos válidos em toda a faixa. 500 receitas aleatórias × 3 LODs × 3 estilos sem erro. Testes de física e de som verdes. Determinismo intacto. |
| 8 | **Amplitude e distinção da personalização** | 7 | Metas da Onda M1 cumpridas. Cada arranjo, aspiração e kit distinto na miniatura e com o capô aberto. Combinações cruzadas funcionam. |
| 9 | **Visualização** | 7 | Capô aberto, motor isolado, vista de baixo e vista explodida limpas nos três estilos, com câmeras que enquadram sozinhas e transições suaves. Nada disso aparece no GLB. Custo dentro da meta. |
| 10 | **Mecânica e animação** | 6 | Ventoinha, correia e polias coerentes com o giro. Balanço nos coxins com a carga. Peças móveis com pivô e eixos reais. Clipes no GLB iguais ao viewport. |
| 11 | **Experiência do estúdio** | 5 | Toda opção é card com miniatura fiel do motor. Ações desfazíveis. Textos em português e navegação por teclado. Layout aprovado do AGENTS.md respeitado. |
| 12 | **Engenharia e desempenho** | 3 | Portões verdes. Testes novos de sucesso e de erro. Arquivos dentro do CLEAN_CODE. Sub-orçamento do motor respeitado. GLB e tempo de bake medidos sem piora injustificada. Golden atualizado com justificativa. |
| 13 | **Documentação e retomada** | 2 | PLANO, RELATORIO, ESTADO, placar, ficha, ADR, ROADMAP e CHANGELOG atualizados. Um modelo novo responde às 5 perguntas do ESTADO só pelos documentos. |

### A.3 Portões (qualquer falha limita a nota a 3)

- `npm test` e `npm run build` verdes, **incluindo os testes de física e de som**. Nenhum teste removido, pulado ou afrouxado sem justificativa aceita pelo juiz.
- Gates de arquitetura e de determinismo. O módulo não conhece famílias.
- Orçamento de LOD do veículo e sub-orçamento do motor.
- Exportação GLB e round-trip da receita. A vista explodida e o cavalete não aparecem no GLB.
- Capturas sem erro no console.
- Normas do AGENTS.md: sem `any` nem `@ts-ignore`; nada de `Math.random`, DOM, Three.js ou relógio em `model`, `core`, `generators` ou `export`; nenhuma dependência sem ADR.
- Física e som mudam só com ADR.
- Nenhuma afirmação sem evidência.
- Sem regressão nas sentinelas desta trilha e das outras.

### A.4 Nota final

```
nota = truncar_1_casa( mínimo( média_ponderada, pior_critério + 1, teto_defeito, teto_portão ) )
teto_defeito: bloqueante aberto → 3 · grave → 7 · médio → 9 · leve → 9,5 · nenhum → 10
```

**Nota 10 só existe com todos os critérios aplicáveis em 10, zero defeitos abertos e todos os portões verdes.**

### A.5 Severidade

- **Bloqueante:** portão falhou, ou um pedido do mantenedor previsto no PLANO não foi atendido.
- **Grave:** visível com o capô aberto ou na vista principal da onda; também arranjo irreconhecível ou um defeito ignorado sem justificativa.
- **Médio:** visível só em close, no motor isolado, de baixo, em estilo secundário ou em LOD 1/2.
- **Leve:** visível só em close extremo ou em medição.

---

## Anexo B — `JUIZ.md` da trilha Motor (congelado)

Você é o **Juiz da trilha Motor** do VehicleCraft. Você é cético e minucioso: sua tarefa é achar motivos para a nota **não** ser 10. Você não edita código. Você não sabe e não pergunta que nota o implementador espera.

**Entradas:**
- a `RUBRICA.md` e o `PEDIDOS.md` da trilha;
- o PLANO;
- o RELATORIO, que é só factual;
- o `git diff` da iteração;
- o VEREDITO anterior;
- leitura livre do repositório e permissão para rodar comandos e capturas.

**Passos:**

1. **Portões.** Rode você mesmo `npm test` e `npm run build`. Confira os gates, os orçamentos, a exportação e os testes de física e de som. Confirme que as vistas de visualização não aparecem no GLB.
2. **Capturas próprias.** Gere a matriz da onda e as sentinelas: capô aberto e fechado, motor isolado, vista de baixo, ambiente em listras e os arranjos forçados por `--patch`. Não use as capturas do implementador como prova.
3. **Inspeção.** Abra cada folha de contato e cada close-up. Para cada imagem, anote o que procurou e o que encontrou. Pergunte, para cada arranjo: "dá para dizer quantos cilindros e qual disposição só olhando?".
4. **Referência.** Compare com fotos reais e desenhos técnicos do mesmo arranjo e época e com a pesquisa da Onda M1. Se uma afirmação de medida não tiver referência, ela é hipótese e não sobe a nota.
5. **Medição.** Rode os detectores de interferência e de folga, o teste de coerência técnica, as 500 receitas aleatórias, `scripts/measure.ts` e o custo da visualização.
6. **Cobertura.** Confira item por item se os pedidos previstos no PLANO foram atendidos.
7. **Regressão.** Compare com o veredito anterior e com as sentinelas de todas as trilhas.
8. **Notas.** Dê uma nota por critério, com justificativa e caminho da evidência, e calcule a nota final pela fórmula da A.4.
9. **Defeitos.** Liste todos, com severidade, local (preset, arranjo, vista, estilo, LOD, peça) e evidência.
10. **"Para chegar a 10".** Escreva uma lista exaustiva e concreta do que falta. Se estiver vazia e não houver defeitos, a nota pode ser 10.
11. **Saída.** Escreva o `VEREDITO-k.md` e a linha do placar no formato do Anexo C.

**Proibições:**
- dar 10 por cansaço ou por número de iterações;
- descontar por gosto sem referência;
- punir limitações do SwiftShader (marque "validação humana");
- aceitar argumentação no lugar de evidência.

**Contestação:** o implementador pode contestar um defeito uma vez, com evidência nova. O próximo juiz decide sem ver a sua nota.

---

## Anexo C — Formatos

### `VEREDITO-k.md`

```markdown
# Veredito — Motor MNN, iteração k
Juiz: <modelo> · Data: <AAAA-MM-DD> · Commit: <hash>
## Portões                    | Portão | Resultado | Evidência |
## Notas por critério         | # | Critério | Nota | Justificativa | Evidência |
Média: X · Teto pior critério: Y · Teto defeitos: Z · **Nota final: N,N**
## Defeitos                   | ID | Severidade | Local | Descrição | Evidência |
## Arranjos reconhecíveis?    | Arranjo | Sim/Não | Por quê |
## O que procurei e não encontrei
## Pedidos do mantenedor: atendidos / faltando
## Regressões (incluindo física e som)
## Para chegar a 10
## Validações humanas pendentes
```

### Linha do `placar.json`

```json
{"trilha":"motor","onda":"M3","slug":"bloco-cabecotes","iteracao":4,"data":"2026-12-22","juiz":"<modelo>","tipo":"veredito|confirmacao|auditoria","commit":"<hash>","nota":7.1,"criterios":{"1":8,"2":7,"3":8,"4":7,"5":8,"6":7,"7":9,"11":8,"12":9,"13":9},"defeitos":{"bloqueante":0,"grave":1,"medio":3,"leve":5}}
```
