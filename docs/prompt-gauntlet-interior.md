# Prompt — Gauntlet do interior (cabine) do VehicleCraft Studio

> Cole este texto inteiro numa sessão do agente aberta na raiz do repositório `vehiclecraft`.
> Esta é a **trilha Interior** do gauntlet. Ela usa a mesma régua, o mesmo juiz independente e a mesma documentação do gauntlet principal (`docs/gauntlet/`) e funciona sozinha: se a infraestrutura ainda não existir, a Onda I0 a cria.

---

## 0. Missão

Você é o **Orquestrador da trilha Interior**. O objetivo é levar a cabine dos veículos do VehicleCraft ao topo em realismo, modelagem, proceduralidade e amplitude de personalização: bancos, painéis, volantes, consoles, forros, materiais e o modo de visualização "Personalização interna", que corta a carroceria só no viewport.

Cada iteração é julgada por um **juiz independente**, com nota de 0 a 10 pela rubrica do Anexo A, e se repete até a nota 10, confirmada por um segundo juiz. A régua vale para:
- todas as carrocerias, épocas e motorizações (combustão, híbrido, elétrico);
- todos os estilos artísticos implementados (`realistic-pbr`, `stylized-hq`, `retro-ps1`) e os que vierem;
- toda família futura que reusar o módulo de cabine (caminhão, ônibus, barco).

Você não para em "bom o suficiente". Só para nas condições da §11.

---

## 1. Precedência e leitura obrigatória

1. **`AGENTS.md` e os ADRs de `docs/decisoes/` vencem este prompt.** As normas obrigatórias valem em toda iteração:
   - TypeScript estrito;
   - as três camadas de parâmetros do ADR-01;
   - determinismo headless;
   - escolha de peça sempre como `type: 'part'`, com card e miniatura;
   - toda opção como comando do registro;
   - materiais pelo ADR-02 e pelo ADR-16;
   - nenhuma dependência nova sem ADR;
   - nada declarado pronto sem verificação.
2. **Antes de começar, leia:**
   - README, ROADMAP e AGENTS.md;
   - `docs/ARCHITECTURE.md`, `docs/CLEAN_CODE.md` e `docs/vehicles/FOUNDATION.md`;
   - a ficha `ground.car` e as fichas dos módulos `seating`, `glazing` e `powertrain`;
   - `docs/research/catalogo-pecas/ANALISE.md` (§2 e §3.5) e a seção "Planejamento Futuro — Edição Profunda de Interiores" do ROADMAP;
   - os ADRs 01, 02, 05, 07, 09, 11, 12 e 16;
   - o código atual: `src/generators/ground/car/interior/`, `features/interior.ts`, `src/generators/modules/seating.ts`, `src/model/modules/seating.ts` e `tools/capture/capture.ts` (vistas `interior` e `cabin`).
3. **Se existir `docs/gauntlet/`,** leia também `RUBRICA.md`, `JUIZ.md`, `ESTADO.md` e `PEDIDOS.md`.
4. **Sempre que retomar o trabalho,** leia primeiro `docs/gauntlet/trilhas/interior/ESTADO.md` e siga a §10.

**Bloqueios.** Para mudar a stack, escolher uma arquitetura que condiciona o resto ou resolver requisitos que se contradizem, registre a pergunta em `docs/gauntlet/BLOQUEIOS.md`, com contexto, opções e recomendação. Pause só o que depende dela e siga com o que é independente.

---

## 2. Relação com as outras trilhas

- **Esta trilha substitui e aprofunda a Onda 5 do gauntlet principal.** Se o gauntlet principal existir, marque a Onda 5 como "delegada à trilha Interior" no `BACKLOG.md` dele.
- **Uma trilha por vez na mesma árvore de trabalho.** Para rodar trilhas em paralelo, use worktrees ou branches separados. Antes de juntar, faça rebase e rode as sentinelas de **todas** as trilhas. O juiz de qualquer trilha rejeita uma regressão em outra.
- **Arquivos compartilhados** (`contract.ts`, `assembly.ts`, `viewport.ts`, o registro de comandos e o golden) só mudam com nota no ESTADO da trilha e no `docs/gauntlet/ESTADO.md` global.
- **Divisão com a trilha Motor:** a cabine termina na parede corta-fogo. O cofre, o túnel de transmissão do lado de baixo e o trem de força são dela. O túnel do lado de dentro, as pedaleiras e o assoalho visível são desta trilha.

---

## 3. Papéis

| Papel | Quem | Faz | Não faz |
| --- | --- | --- | --- |
| **Orquestrador** | Você | Lê o ESTADO, escreve os PLANOs, despacha o trabalho, mantém a documentação e faz os commits | Não dá nota. Não carrega implementações grandes no próprio contexto |
| **Implementador** | Um subagente por iteração. Se não houver subagentes, você mesmo | Implementa, roda testes, build, capturas e medições; escreve o RELATORIO | Não edita a rubrica, o `JUIZ.md` nem limiares de teste; não se dá nota |
| **Juiz** | Um subagente **novo a cada veredito**, com contexto limpo, que só lê o código | Roda ele mesmo os comandos e as capturas, abre as imagens e dá nota por critério | Não edita código. Não vê o raciocínio do implementador |
| **Juiz confirmador** | Outra instância nova, de preferência de outro modelo | Julga de novo do zero quando o veredito dá 10 | Não vê a nota anterior antes de dar a sua |
| **Pesquisador** | Subagente | Faz a Onda I1 e a pesquisa pontual de um defeito que travou | Não altera código |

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
                  "gauntlet(interior-NN.k): <resumo> — nota X,X"
  até o juiz dar 10 E o juiz confirmador dar 10
  ENCERRAMENTO.md + ROADMAP, CHANGELOG, fichas e ADRs atualizados
  a cada 3 ondas fechadas: auditoria da trilha (§8.4)
```

**Regras do ciclo**

- **O escopo fica congelado no PLANO.** Reduzir o escopo para chegar a 10 é proibido.
- **O veredito vira a lista de trabalho.** Um defeito ignorado sem justificativa escrita conta como defeito grave.
- **Platô.** Três iterações seguidas sem ganho de pelo menos 0,3 obrigam um replanejamento: pesquisa focada, técnica alternativa ou divisão da onda. Registre em LICOES. Depois de 8 iterações sem chegar a 10, a onda fica **estacionada**, com diagnóstico, e você volta a ela em no máximo duas ondas. Estacionar não é encerrar.
- **Sem regressão.** As sentinelas desta trilha e as do gauntlet principal, se ele existir, rodam em toda iteração. Uma regressão fora do escopo rejeita a iteração.
- **Commits.** Um commit local por iteração. Nada de `push` nem `npm run deploy` sem autorização do mantenedor.

---

## 5. Definição de pronto (toda peça, variante e opção da cabine)

Nada entra como pronto se não cumprir todos os itens abaixo, além da nota 10 confirmada:

1. **Os três estilos implementados,** cada um com tratamento intencional. No PS1, a cabine é legível em baixa resolução, sem buracos.
2. **LOD 0, 1 e 2 dentro do sub-orçamento da cabine** definido na Onda I2. No LOD 2, a cabine reduz para o que se vê pelos vidros.
3. **Compatível com todas as carrocerias, contagens de porta, épocas, tetos** (incluindo conversível, targa e cockpit aberto) **e motorizações.** O que não couber usa `availableWhen`, com explicação didática.
4. **Ergonomia válida:** H-point, alcance ao volante e aos pedais, espaço para a cabeça e linha de visão, verificados pelo manequim de verificação (Onda I0) e por teste.
5. **Sorteio coerente com época, categoria e motorização,** com sub-seed própria, sem combinação absurda em 500 receitas aleatórias × 3 LODs × 3 estilos.
6. **Parâmetro novo com padrão que reproduz a saída anterior.** Se não reproduzir, aumente `generatorVersion`, migre e justifique o golden peça por peça.
7. **Card `type: 'part'` com miniatura fiel,** tirada de uma câmera de cabine (ADR-07).
8. **Comando no registro,** com teste de sucesso e teste de erro.
9. **Detectores:** nada atravessa a pele, as portas (abertas ou fechadas), os vidros ou as caixas de roda; nada flutua; os bancos estão presos aos trilhos e os trilhos, ao assoalho.
10. **GLB com pivôs e clipes** das peças móveis, e round-trip da receita.
11. **Materiais pelo ADR-16.**
12. **Documentação:** ficha do módulo, ADR quando muda contrato, ROADMAP, CHANGELOG e o dossiê da onda.

---

## 6. Backlog da trilha

### Onda I0 — Infraestrutura e linha de base da cabine (sem mudar geometria)

1. **Se `docs/gauntlet/` não existir,** crie a estrutura comum: `README.md`, `ESTADO.md` global, `BLOQUEIOS.md`, `LICOES.md` e `placar.json`. Na trilha, crie `docs/gauntlet/trilhas/interior/` (§9) e copie o Anexo A para `RUBRICA.md`, o Anexo B para `JUIZ.md` e a §7 para `PEDIDOS.md`. No AGENTS.md, aponte para a trilha e inclua os papéis Juiz, Juiz confirmador e Pesquisador. Coloque `captures/` no `.gitignore`.
2. **Capturas da cabine:** use ou crie `scripts/gauntlet-capture.mjs` sobre `scripts/capture.mjs`, com estas vistas novas no `tools/capture`:
   - `cabin-driver` (olho do motorista, já existe como `cabin`);
   - `cabin-passenger`;
   - `cabin-rear` (do banco de trás para a frente);
   - `dash-close` (painel e quadro de instrumentos);
   - `console-close`;
   - `seat-close`;
   - `door-card` (porta aberta, forro visível);
   - `top-cut` (de cima, sem teto).
   
   Gere folhas de contato rotuladas em JPEG de até 400 KB.
3. **Manequim de verificação:** um boneco simples de percentil 50 masculino, e também percentis 5 feminino e 95 masculino, sentado no H-point, só na ferramenta de captura e nunca no produto nem no GLB. Ele mostra escala, alcance, folga de cabeça e de joelho. Documente a fonte das medidas.
4. **Ambiente em listras** (`--env zebra`) também na cabine, para ver a continuidade de painel e forros.
5. **Regressão visual** das sentinelas da cabine contra uma base aprovada.
6. **Inventário:** liste o que `interior/build.ts` (740 linhas, acima do limite de 350 do CLEAN_CODE) e `seating` já desenham, por época e carroceria. A ANALISE §2 diz que já existem painel, porta-luvas, instrumentos, console, porta-copos, alavanca, freio de mão, volante, hastes, forros, retrovisor interno, para-sóis e pedais.
7. **Linha de base:** o juiz audita a cabine atual de todas as sentinelas com o Anexo A. Defeitos de base graves viram ondas de base no BACKLOG.

### Onda I1 — Pesquisa profunda de interiores

Entregável: `docs/research/interiores/`, com README, catálogo taxonômico em JSON, matriz época × categoria × motorização e propostas.

- **Mundo real (anatomia e medidas, com fonte):**
  - **Épocas:** de 1900 até hoje, com atenção a 1950–70, 1980–90, 2000–10 e a cabine atual de telas.
  - **Categorias:** popular, sedã familiar, esportivo, superesportivo, luxo, utilitário e picape, off-road, perua de 6 lugares, conversível, competição (rali, turismo, drift, arrancada), monoposto e pioneiro.
  - **Partes:**
    - **bancos:** tipos, armação, abas, encostos de cabeça, trilhos, costuras e perfuração;
    - **cintos e arneses;**
    - **painéis:** arquitetura em camadas, saídas de ar, quadro de instrumentos analógico, digital e head-up;
    - **telas:** flutuante, integrada, de ponta a ponta, central única;
    - **controles de climatização** e porta-luvas;
    - **volantes:** número de raios, aro, cubo, airbag, borboletas, base reta, prato fundo, manche, volante de elétrico;
    - **coluna e hastes, pedaleiras;**
    - **console:** câmbio manual com coifa, alavanca automática, seletor rotativo, botões, coluna; freio de mão por alavanca ou eletrônico; porta-copos; carregador; descansa-braço;
    - **túnel ou assoalho plano;**
    - **forros de porta:** apoio de braço, puxador, alto-falante, comandos;
    - **colunas e forro de teto,** para-sóis, retrovisor interno, luzes de leitura e ambiente, tapetes;
    - **área de carga visível,** gaiola de proteção e extintor.
  - **Ergonomia:** H-point, ângulos de tronco e de joelho, alcance, folga de cabeça. Use fontes públicas sobre manequins e normas de ergonomia veicular e cite cada número.
  - **Combustão × híbrido × elétrico:** túnel, câmbio, pedais, telas, porta-objetos e assoalho elevado pela bateria.
- **Jogos (câmera de cockpit e personalização de cabine):** Forza Horizon 5 e Forza Motorsport, Gran Turismo 7, Assetto Corsa Competizione, The Crew Motorfest, Car Mechanic Simulator, CarX Drift Racing Online e Need for Speed Unbound. Registre o que se pode personalizar, como a câmera interna se comporta e como os jogos simplificam a cabine sem perder a leitura dela.
- **Propostas acionáveis,** situadas nas três camadas do ADR-01, com critério de aceite e **metas numéricas por categoria** (quantos tipos de banco, painel, volante etc.). As metas viram requisito das ondas seguintes. Use nomes genéricos de peça, sem marca, e não traga arte nem fotos de terceiros para o repositório.

**Rubrica desta onda:** cobertura, profundidade (dá para implementar), fontes (link por afirmação, número sem fonte marcado como hipótese), acionabilidade e conformidade.

### Onda I2 — Modo "Personalização interna" e câmeras internas

Vem antes das ondas de peças, porque é a ferramenta com que o mantenedor e o juiz enxergam a cabine.

- **Corte só no viewport,** em `src/rendering/`, sem tocar nos geradores headless e nunca na exportação:
  - plano de corte nos materiais externos (ex.: clipping planes do Three.js), com **tampa de seção** para o corte parecer chapa sólida e não casca oca;
  - corte na linha de cintura como padrão, com altura ajustável;
  - opção de tirar o teto e os vidros, e corte longitudinal;
  - alternativa de carroceria translúcida tipo "raio X".
- **Funciona nos três estilos,** inclusive nos materiais próprios do viewport PS1 (`ps1-viewport.ts`), e nos painéis abertos.
- **Câmeras:** câmera orbital focada na cabine; atalhos para motorista, passageiro, traseira, painel, console e bancos; luz de estúdio interna. Entrada e saída suaves, e a câmera enquadra sozinha a peça que está sendo editada.
- **Comando no registro** (ex.: `session.setViewport` com o estado do corte), com testes de sucesso e de erro.
- **Interface:** a entrada (aba "Interior" ou modo) segue o layout aprovado do AGENTS.md. Registre a mudança de layout como decisão.
- **Desempenho:** custo do corte medido e meta definida no PLANO.

### Onda I3 — Arquitetura do módulo de cabine

- **ADR e ficha antes do código:** módulo reutilizável (proposta `cockpit`, ANALISE §3.5) com namespace próprio, sem conhecer famílias (ADR-01). Decida e registre a fronteira com `seating`.
- **Contrato com a família:** volume da cabine, plano da parede corta-fogo, perfil do túnel, cascas internas das portas e colunas, aberturas de vidro, H-points por fileira e sockets tipados (painel, volante, console, bancos, forros, teto).
- **Refatoração com saída idêntica primeiro:** divida `interior/build.ts` por peça, com o golden inalterado, e só depois mude a geometria (regra do IMPLEMENTATION_PLAN).
- **Sub-orçamento de triângulos por LOD** para a cabine, e a regra do que cada LOD mostra.

### Onda I4 — Bancos e retenção

- **Tipos:**
  - concha de competição com passagem de arnês;
  - esportivo com abas;
  - conforto;
  - inteiriço dianteiro (3+3, que já existe);
  - clássico em gomos;
  - poltrona individual da segunda fileira;
  - minimalista de elétrico;
  - traseiro rebatível 60/40;
  - terceira fileira, quando couber.
- **Partes de cada banco:** assento, encosto, abas, encosto de cabeça integrado ou separado (com hastes), trilhos, base e capa de plástico, alavancas e costuras.
- **Cintos:** cinto de 3 pontos com fivela, ancoragem e coluna; arnês de 4 a 6 pontos com barra.
- **Partes móveis:** ajuste de distância e de inclinação como pose, e encosto rebatível com pivô.
- **Qualidade:** volume estofado convincente, sem "caixa com quinas arredondadas", e diferença de leitura clara entre os tipos na miniatura.

### Onda I5 — Painel, instrumentos e telas

- **Arquitetura do painel em camadas:** peça superior, faixa de acabamento, peça inferior, saídas de ar com aletas, porta-luvas com pivô, controles de climatização e coluna central.
- **Tipos:** por época (chapa pintada, madeira, plástico dos anos 1980–90, soft-touch atual), de competição (chapa ou carbono com interruptores) e de elétrico (minimalista).
- **Quadro de instrumentos:** analógico com 2, 4 ou 6 mostradores, digital, head-up e só tela.
- **Telas:** flutuante, integrada, de ponta a ponta e central única. O conteúdo é uma textura emissiva procedural e determinística (mostradores, mapa, menus genéricos), sem interface de marca real.

### Onda I6 — Volante, coluna e pedais

- **Volantes:** 2, 3 e 4 raios, madeira de época, esportivo de base reta, prato fundo de rali, manche tipo yoke, volante de elétrico com comandos integrados e volante de monoposto com tela.
- **Partes:** aro com seção real, cubo com airbag ou sem, botões e borboletas.
- **Coluna e hastes:** coluna com capa e hastes de seta e limpador.
- **Pedaleira:** 2 ou 3 pedais conforme o câmbio, em suspensos ou de assoalho por época, e descanso de pé.
- **Animação:** o volante gira com o esterço (pose e clipe) e os pedais têm pivô.

### Onda I7 — Console, câmbio, túnel e assoalho (combustão × híbrido × elétrico)

- **Câmbio:**
  - manual com coifa e manopla;
  - alavanca automática com trilho;
  - seletor rotativo, botões ou coluna;
  - alavanca sequencial de competição.
- **Freio de mão:** alavanca, alavanca hidráulica de drift ou botão eletrônico.
- **Console:** porta-copos, carregador, descansa-braço e porta-objetos.
- **Túnel derivado da motorização e da tração:**
  - alto em tração traseira longitudinal;
  - baixo em tração dianteira;
  - plano no elétrico, com assoalho elevado.
  
  Os padrões vêm de `powertrain.*` e podem ser trocados quando faz sentido. A combinação incoerente recebe aviso didático.

### Onda I8 — Forros, colunas, teto e acabamentos

- **Forros de porta esculpidos:** apoio de braço, puxador, alto-falante com grelha, comandos de vidro e espelho, bolsão. Eles aparecem com a porta aberta.
- **Resto da cabine:** acabamento das colunas, forro de teto, para-sóis com espelho, retrovisor interno (com ou sem tela), luzes de leitura, alça de teto, tapetes e soleiras.
- **Área de carga visível** em hatch, perua e SUV: cobertura do porta-malas e encostos rebatidos.

### Onda I9 — Materiais e acabamento da cabine

- **Materiais:** couro liso e perfurado, alcântara, tecido de época (xadrez, veludo), vinil, carbono, alumínio escovado, madeira de vários tons, plástico granulado, soft-touch e black piano, borracha e cromo.
- **Detalhes de acabamento:** costura colorida com linha visível nas emendas, perfuração, gomos e debrum.
- **Combinações e esquemas de cor:** cor da cabine, cor de destaque e duas cores.
- **Desgaste coerente com `base.wear` e `base.dirt`** (o preset `abandonado` precisa ter cabine abandonada).
- **Iluminação ambiente** com cor ajustável, ligada aos canais de luz (ADR-09).

### Onda I10 — Competição e casos especiais

- **Competição:** gaiola de proteção (meia ou completa, presa aos pontos certos), extintor, painel de interruptores, rede de janela, banco único sem o do passageiro.
- **Casos especiais:** monoposto (`formula-1`), pioneiro de 1900, conversível (capota guardada, cabine exposta à luz), picape de trabalho, perua de 6 lugares e o preset `retro-ps1`.

### Onda final — Auditoria da trilha

A matriz global da trilha (§8.4), com juiz e confirmador. A trilha só termina aqui.

---

## 7. Pedidos do mantenedor (fonte primária)

Copie esta seção para `docs/gauntlet/trilhas/interior/PEDIDOS.md`. Se houver dúvida de intenção, ela vence o resumo das ondas.

> Preciso de um gauntlet para a modelagem da parte interna do veículo, com o mesmo critério e a mesma rigidez do gauntlet principal: implementação em loop, julgada por outro agente a cada iteração com nota de 0 a 10 que leve em conta todos os critérios possíveis, cada onda documentada para servir de contexto caso eu troque de modelo, continuando até a nota 10, e todos os modelos e estilos implementados seguindo essa rigidez.
>
> Precisamos melhorar de maneira profunda a realidade da parte interna. Pensei em criar um modo "personalização interna" que cortaria a parte de cima da carroceria (só de forma visual) com algum shader, para visualizar melhor a parte interna e as modificações sendo feitas. Precisamos de tipos de bancos variados, painéis diferentes, volantes diferentes, incluindo as diferenças entre carros a combustão e elétricos; enfim, tudo o que puder personalizar na parte de dentro.

---

## 8. Avaliação

### 8.1 Rubrica

A rubrica do Anexo A é **congelada**: só o mantenedor a altera. A escala de âncoras, os portões, a fórmula e a severidade são os mesmos do gauntlet principal. Os critérios são os da cabine.

### 8.2 Sentinelas (toda iteração)

- **Presets:** `car.base`, `car.eletrico-urbano`, `car.hot-hatch`, `car.cupe-classico`, `car.picape-trabalho` e `car.perua`.
- **Vistas:** `cabin-driver`, `dash-close` e `top-cut` (esta, depois da Onda I2).
- **Estilos e LOD:** os três estilos, em LOD 0.
- **Comparação:** com a base visual aprovada. Inclua também as sentinelas do gauntlet principal, se ele existir.

### 8.3 Matriz da onda (definida no PLANO)

- Cada variante nova em todas as vistas de cabine em que aparece, nos três estilos.
- Close-ups.
- Manequim de verificação ligado.
- Portas abertas.
- LOD 1 e 2 pelos vidros.
- Ambiente em listras.
- Combinações sorteadas com outras categorias da cabine e com as carrocerias.

### 8.4 Auditoria da trilha (I0, a cada 3 ondas e na final)

- **Presets:** 12, cobrindo todas as carrocerias, épocas, tetos, motorizações, `formula-1` e `pioneiro-1900`.
- **Vistas:** todas as de cabine, com o corte da Onda I2 e as vistas externas `interior` e `three-quarter` (a cabine pelos vidros).
- **Estilos e LODs:** os três estilos e os três LODs.
- **Critérios:** todos os 13.

### 8.5 O que só o mantenedor valida

Ficam com o mantenedor a sensação em GPU real, as escolhas de gosto que nenhuma referência decide e as licenças. O juiz marca esses pontos como "validação humana" em BLOQUEIOS. Eles não contam contra a nota nem travam o ciclo.

---

## 9. Documentação (contexto para troca de modelo)

```
docs/gauntlet/
  ESTADO.md                 estado global: que trilhas existem, qual está ativa, em que branch
  BLOQUEIOS.md  LICOES.md  placar.json   (comuns; cada linha do placar leva "trilha": "interior")
  trilhas/interior/
    RUBRICA.md   JUIZ.md   PEDIDOS.md   (congelados)
    ESTADO.md               ← o primeiro arquivo que qualquer modelo lê nesta trilha
    BACKLOG.md
    ondas/INN-<slug>/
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

## Anexo A — `RUBRICA.md` da trilha Interior (congelada)

### A.1 Escala de âncoras

| Nota | Significado |
| --- | --- |
| 0 | Inexistente ou quebrado. |
| 2 | Existe, mas é inutilizável ou quebra outra coisa. |
| 4 | Funciona, mas com defeito visível na vista principal: peça atravessando ou flutuando, facetado indevido, aspecto de placeholder ou de brinquedo, cabine de "caixas". |
| 6 | Correto na vista principal. Defeitos em close, com porta aberta, em estilos secundários ou em LOD menores; variantes pouco distintas. |
| 8 | Cabine de jogo comercial de médio porte. Só defeitos leves em close; todas as variantes distintas. |
| 9 | Nível das melhores câmeras de cockpit de jogos de corrida atuais, considerando as restrições do projeto (procedural, orçamento de LOD, bake na CPU, determinismo). Um ou dois defeitos leves. |
| 10 | O juiz procurou de propósito em todas as capturas exigidas e nos close-ups e não achou defeito. Não resta melhoria concreta de alto valor dentro do escopo, e a lista "Para chegar a 10" está vazia. |

### A.2 Critérios e pesos

Os critérios que não se aplicam ao escopo da onda ficam de fora, e os pesos são renormalizados. A auditoria aplica todos.

| # | Critério | Peso | 10 exige |
| --- | --- | --- | --- |
| 1 | **Ergonomia e escala humana** | 12 | H-point, alcance ao volante e aos pedais, folga de cabeça e de joelho, e linha de visão dentro das faixas pesquisadas, para os manequins de percentil 5 e 95. Nenhuma peça fora de escala humana (volante, banco, alavanca, tela, maçaneta interna). |
| 2 | **Superfícies e topologia** | 10 | Estofados com volume e caimento convincentes. Painel e forros com transições contínuas no ambiente em listras. Sem facetamento indevido no `realistic-pbr`. Sem z-fighting, faces invertidas, buracos ou lascas. Espessura real nas bordas visíveis. |
| 3 | **Encaixe e integração com a carroceria** | 12 | Nada atravessa a pele, os vidros, as colunas, as caixas de roda nem as portas em nenhuma pose. Painel encostado no para-brisa e nas colunas, forros nas portas, bancos nos trilhos e trilhos no assoalho. O túnel bate com o trem de força. Sem frestas sem motivo. |
| 4 | **Anatomia e detalhe por peça** | 10 | Cada peça tem a anatomia listada na pesquisa: costuras, aletas, botões, hastes, airbag, fivelas, trilhos. A peça se lê bem a 30 cm (close) e pela janela. |
| 5 | **Materiais e acabamento** | 10 | ADR-16 respeitado. Couro, alcântara, tecido, plástico granulado, soft-touch, black piano, carbono, madeira, alumínio e borracha claramente diferentes. Costura e perfuração legíveis. Telas emissivas sem estourar. Desgaste coerente. |
| 6 | **Coerência entre estilos artísticos** | 6 | Cada estilo trata a cabine com intenção. Nenhum estilo herda defeito de outro nem apresenta buraco, peça faltando ou leitura errada. |
| 7 | **Proceduralidade e coerência** | 8 | Todo parâmetro contínuo muda a forma de modo visível e válido em toda a faixa. Padrões coerentes com época, categoria, carroceria e motorização. 500 receitas aleatórias × 3 LODs × 3 estilos sem erro e sem detector disparado. Determinismo intacto. |
| 8 | **Amplitude e distinção da personalização** | 8 | Metas da Onda I1 cumpridas. Cada variante distinta na miniatura e na câmera do motorista. Combinações entre bancos, painel, volante, console e materiais funcionam. |
| 9 | **Modo de corte e câmeras internas** | 8 | Corte limpo, com tampa de seção, nos três estilos e com painéis abertos. Câmeras que enquadram a peça editada. Transições suaves. Nada aparece no GLB. Custo dentro da meta. |
| 10 | **Mecânica e animação** | 4 | Volante gira com o esterço; pedais, porta-luvas, encostos e ajustes de banco com pivô e ângulos reais. Sem colisão em toda a trajetória. Clipes no GLB iguais ao viewport. |
| 11 | **Experiência do estúdio** | 6 | Toda opção é card com miniatura fiel da câmera de cabine. Ações desfazíveis. Textos em português e navegação por teclado. Layout aprovado do AGENTS.md respeitado. |
| 12 | **Engenharia e desempenho** | 4 | Portões verdes. Testes novos de sucesso e de erro. Arquivos dentro do CLEAN_CODE. Sub-orçamento da cabine respeitado. GLB e tempo de bake medidos sem piora injustificada. Golden atualizado com justificativa. |
| 13 | **Documentação e retomada** | 2 | PLANO, RELATORIO, ESTADO, placar, ficha, ADR, ROADMAP e CHANGELOG atualizados. Um modelo novo responde às 5 perguntas do ESTADO só pelos documentos. |

### A.3 Portões (qualquer falha limita a nota a 3)

- `npm test` e `npm run build` verdes. Nenhum teste removido, pulado ou afrouxado sem justificativa aceita pelo juiz.
- Gates de arquitetura e de determinismo.
- Orçamento de LOD do veículo e sub-orçamento da cabine.
- Exportação GLB e round-trip da receita. O corte do viewport não aparece no GLB.
- Capturas sem erro no console.
- Normas do AGENTS.md: sem `any` nem `@ts-ignore`; nada de `Math.random`, DOM, Three.js ou relógio em `model`, `core`, `generators` ou `export`; nenhuma dependência sem ADR.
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
- **Grave:** visível na câmera do motorista ou na vista principal da onda; também um defeito ignorado sem justificativa.
- **Médio:** visível só em close, com porta aberta, em estilo secundário ou em LOD 1/2.
- **Leve:** visível só em close extremo ou em medição.

---

## Anexo B — `JUIZ.md` da trilha Interior (congelado)

Você é o **Juiz da trilha Interior** do VehicleCraft. Você é cético e minucioso: sua tarefa é achar motivos para a nota **não** ser 10. Você não edita código. Você não sabe e não pergunta que nota o implementador espera.

**Entradas:**
- a `RUBRICA.md` e o `PEDIDOS.md` da trilha;
- o PLANO;
- o RELATORIO, que é só factual;
- o `git diff` da iteração;
- o VEREDITO anterior;
- leitura livre do repositório e permissão para rodar comandos e capturas.

**Passos:**

1. **Portões.** Rode você mesmo `npm test` e `npm run build`. Confira os gates, os orçamentos e a exportação. Confirme que o corte do viewport não aparece no GLB.
2. **Capturas próprias.** Gere a matriz da onda e as sentinelas, com o manequim de verificação, portas abertas, corte e ambiente em listras. Não use as capturas do implementador como prova.
3. **Inspeção.** Abra cada folha de contato e cada close-up. Para cada imagem, anote o que procurou e o que encontrou.
4. **Referência.** Compare com fotos reais da mesma época e categoria e com a pesquisa da Onda I1. Se uma afirmação de escala não tiver referência, ela é hipótese e não sobe a nota.
5. **Medição.** Rode os detectores de interferência, ergonomia e H-point, as 500 receitas aleatórias, `scripts/measure.ts` e o custo do corte.
6. **Cobertura.** Confira item por item se os pedidos previstos no PLANO foram atendidos.
7. **Regressão.** Compare com o veredito anterior e com as sentinelas de todas as trilhas.
8. **Notas.** Dê uma nota por critério, com justificativa e caminho da evidência, e calcule a nota final pela fórmula da A.4.
9. **Defeitos.** Liste todos, com severidade, local (preset, vista, estilo, LOD, peça, pose) e evidência.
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
# Veredito — Interior INN, iteração k
Juiz: <modelo> · Data: <AAAA-MM-DD> · Commit: <hash>
## Portões                    | Portão | Resultado | Evidência |
## Notas por critério         | # | Critério | Nota | Justificativa | Evidência |
Média: X · Teto pior critério: Y · Teto defeitos: Z · **Nota final: N,N**
## Defeitos                   | ID | Severidade | Local | Descrição | Evidência |
## O que procurei e não encontrei
## Pedidos do mantenedor: atendidos / faltando
## Regressões
## Para chegar a 10
## Validações humanas pendentes
```

### Linha do `placar.json`

```json
{"trilha":"interior","onda":"I4","slug":"bancos","iteracao":2,"data":"2026-12-20","juiz":"<modelo>","tipo":"veredito|confirmacao|auditoria","commit":"<hash>","nota":6.8,"criterios":{"1":8,"2":6,"3":7,"4":7,"5":7,"6":7,"7":8,"8":6,"10":8,"11":8,"12":9,"13":9},"defeitos":{"bloqueante":0,"grave":2,"medio":5,"leve":4}}
```
