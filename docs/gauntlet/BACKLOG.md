# Backlog do gauntlet

Ordem das ondas e estado de cada uma: `aberta`, `em andamento`, `estacionada` ou `fechada`. A ordem só muda por dependência técnica ou por defeito de base achado pelo juiz; o motivo de cada mudança fica em [Reordenações](#reordenações). Os requisitos de cada onda (texto do prompt do gauntlet, §5) estão abaixo da tabela. O que vale para toda onda está em [README](README.md) e na definição de pronto.

| Onda | Slug | Estado | Pedido coberto |
| --- | --- | --- | --- |
| 00 | infraestrutura | em andamento (it. 2) | ciclo do gauntlet |
| 01 | pesquisa-customizacao | em andamento (paralela à 00) | itens 5 e 6 (pesquisa) |
| B1 | base-estufa-tumblehome | aberta | qualidade da base (B1, B6) |
| 02 | retrovisores | aberta | item 4.1 (urgente) |
| B2 | base-superficies-zebra | aberta | qualidade da base (B5, B7, B9, B10) |
| B3 | base-fidelidade-presets | aberta | qualidade da base (B4, B13–B15) |
| B4 | base-robustez-aleatorio | aberta | qualidade da base (B11) |
| 02b | meshoptimizer-export | aberta | item 2 |
| 03 | aberturas-unificadas | aberta | item 1 |
| 04 | kits-aero-rodas | aberta | item 6 (peças) |
| 05 | interior-corte | aberta | item 4 |
| 06 | portas-especiais | aberta | item 3 |
| 07 | pintura-vinil | aberta | item 6 (vinil) |
| 08 | motor-parte-de-baixo | aberta | item 5 (pesquisa visual do motor) |
| final | auditoria-global | aberta | §10 |

## Reordenações

- **16/12/2026 — ondas de base B1–B4 inseridas.** A auditoria de base da Onda 00 deu 4,0 ([VEREDITO-1](ondas/00-infraestrutura/VEREDITO-1.md), seção "Auditoria de base"). Os defeitos graves viraram ondas na ordem que o juiz sugeriu.
  - **B1 (estufa e tumblehome) vem antes dos retrovisores.** O retrovisor se apoia na estufa; desenhá-lo sobre uma estufa que vai mudar significaria refazê-lo.
  - **Defeito B2 (retrovisores) é a própria Onda 02.**
  - **Defeito B3 (cabine pobre, elétrico com alavanca manual) entra na Onda 05 (interior)**, que já cobre a cabine; depende do defeito O1 (captura `interior` com porta aberta) corrigido na Onda 00.
  - **Defeito B8 (motor-caixa)** vai para a Onda 08. **Defeito B12 (grade repetida)** vai para a Onda 04 (kits).
  - **B4 (robustez do aleatório)** cobre as faces invertidas da seed juiz-316 e as 9 receitas acima de 20 000 triângulos no LOD 1.

- **16/12/2026 — 02b e 08 inseridas.** As respostas "sim" aos itens 2 e 5 aprovaram o meshoptimizer no export e a pesquisa visual do motor ([DECISOES-INICIAIS](DECISOES-INICIAIS.md)). O prompt do gauntlet não tinha onda para nenhum dos dois.
  - A 02b vem logo depois dos retrovisores: a ordem aprovada em 15/12 punha o meshoptimizer em 2º lugar, ele não depende de nenhuma outra onda e só age no export.
  - A 08 fica por último: a ordem aprovada põe carroceria e interior antes do motor, e a ficha do motor depende da pesquisa visual.

## Requisitos por onda

### Onda 00 — Infraestrutura do gauntlet e linha de base (sem mudar geometria)

Plano detalhado em [ondas/00-infraestrutura/PLANO.md](ondas/00-infraestrutura/PLANO.md).

### Ondas de base (auditoria da Onda 00)

Cada uma fecha os defeitos listados do [VEREDITO-1 da Onda 00](ondas/00-infraestrutura/VEREDITO-1.md#auditoria-de-base), nos 3 estilos e em todos os LODs, sem regressão nas sentinelas.
- **B1 — estufa e tumblehome:** a estufa afunila para dentro; nenhum preset lê como caixa ou van nas vistas front/back (B1); o vidro traseiro fica rente à moldura, sem "quadro" (B6).
- **B2 — superfícies:** o zebra não mostra facetas nem dobras na lateral do sedan e no capô do hot-hatch (B5); nariz do hot-hatch sem bulbo e aerofólio apoiado (B7); sem artefatos brancos no retro-ps1 (B9) nem "veias" na pintura (B10).
- **B3 — fidelidade por preset:** Fusca, RX-7, SUV e picape leem como o que são (B4); placa do elétrico fora do teto (B13); lábio do tuner dentro da carroceria e moldura do para-brisa do conversível com espessura real (B14); porta-malas do sedan e roda do LOD 2 (B15).
- **B4 — robustez do aleatório:** 0 erros e 0 receitas acima do orçamento numa varredura de 500 seeds (B11).

### Onda 01 — Pesquisa profunda (itens 5 e 6)

Entregável: `docs/research/customizacao/`, com `README.md`, matriz jogo × categoria, catálogo taxonômico em JSON e propostas. Já existe pesquisa parcial em `docs/research/customizacao-externa/` e `docs/research/catalogo-pecas/`; a onda parte delas e as completa.

- **Jogos (editores de personalização visual).**
  - Need for Speed: Underground 2, Most Wanted (2005), Carbon (Autosculpt), ProStreet, Heat e Unbound.
  - Forza Horizon 4 e 5, e o editor de pintura do Forza Motorsport.
  - Gran Turismo 7 (editor de pintura e peças aerodinâmicas).
  - Juiced 2, Midnight Club: Los Angeles, Tokyo Xtreme Racer, The Crew Motorfest, CarX Drift Racing Online e Wangan Midnight Maximum Tune.

  Para cada jogo, registre:
  - quais categorias de peça ele oferece e quantas opções por categoria;
  - se as escolhas são discretas ou morfos contínuos;
  - se há kits completos coerentes;
  - os padrões de interface: câmera que vai sozinha até a peça, comparação antes/depois, aleatório por categoria, prévia ao vivo;
  - os recursos do editor de vinil: camadas, grupos, máscaras, espelhamento, projeção, texto e formas.
- **Mundo real (anatomia e medidas, com fonte).**
  - Kits de carroceria: para-choques, lábios, splitters, canards, difusores, saias, alargadores aparafusados e moldados, capôs com saídas, tomadas e travas, aerofólios de cada tipo, defletores de teto.
  - Rodas: monobloco, duas e três peças com rebites, raios simples e duplos, malha, prato fundo, turbofan, aço, rali.
  - Pneus: perfil, largura, esticado, faixa branca, letras em relevo, arrancada, AT e MT.
  - Retrovisores: posição de montagem, anatomia e medidas por época e categoria.
  - Tipos de porta: convencional, suicida, asa de gaivota, tesoura, borboleta ou diédrica, deslizante, canopy, porta que desce na soleira.
  - Interiores: bancos, painéis, volantes, consoles e câmbios, por época, com as diferenças entre combustão e elétrico.
- **Propostas acionáveis.** Cada item vira uma proposta de parâmetro, módulo ou ADR, situada nas três camadas do ADR-01, com critério de aceite.
  - **Metas numéricas por categoria** (quantas variantes de rodas, para-choques, aerofólios etc.). Elas viram requisito das ondas seguintes, e o juiz as cobra.
  - Nomes genéricos de peça, sem marca (ANALISE §3.6).
  - Nada de arte, logotipo ou imagem de terceiros no repositório; fotos de referência ficam fora do git, como em `catalogo-pecas/img/`.
- **Rubrica desta onda** (em vez dos critérios 1 a 11):
  - cobertura;
  - profundidade (cada opção descrita de modo implementável);
  - fontes (link para cada afirmação; número sem fonte marcado como hipótese);
  - acionabilidade;
  - conformidade (nomes genéricos, licenças).

### Onda 02 — Retrovisores (item 4.1, urgente)

- **Diagnóstico obrigatório antes de implementar.** O "aspecto de brinquedo" vem de escala, forma ou detalhe. Compare medidas e formas com a referência real. Causas a investigar:
  - cabeça grande demais para o carro;
  - carcaça grossa e uniforme;
  - falta de linha de partição entre capa e base;
  - vidro rente, sem moldura nem recuo;
  - braço grosso e reto;
  - pé desproporcional;
  - pouca segmentação;
  - um único material;
  - cantos sem raio.
- **Modelagem do zero com anatomia real:**
  - pé ou base de fixação;
  - braço;
  - carcaça com capa separada por linha de partição;
  - moldura do espelho com recuo;
  - espelho com leve curvatura;
  - conforme o modelo, repetidor de seta e câmera.
- **Modelos distintos, com nomes genéricos (no mínimo):**
  - aerodinâmico moderno em gota;
  - esportivo de pista (braço fino ou duplo);
  - aftermarket tuner (cabeça pequena, braço fino, anos 1990);
  - clássico cromado redondo, de porta;
  - clássico de para-lama, redondo e retangular;
  - retangular dos anos 1970–1980;
  - grande de SUV ou picape;
  - de câmera (retrovisor digital);
  - em haste para monoposto.
- **Parâmetros:**
  - posição de montagem: cinta da porta, triângulo da vela ou para-lama;
  - acabamento da carcaça: cor da carroceria, preto texturizado, cromo ou carbono;
  - repetidor de seta;
  - dobra animada, com pivô e clipe no GLB.
- **ADR-19 mantido.** Giro, avanço e subida continuam valendo em todos os modelos, e os 35 casos de `tests/mirrors-handles.test.ts` seguem verdes. Mudança neles só com justificativa aceita pelo juiz.
- **Proporção.** O juiz compara cada modelo com fotos reais da mesma categoria, na mesma vista. A escala em relação à porta e ao vidro precisa bater com a referência.
- Pesquisa já existente: [docs/research/customizacao-externa/retrovisores.md](../research/customizacao-externa/retrovisores.md).

### Onda 02b — meshoptimizer no export (item 2)

Cache da GPU (ordem de vértices e índices), quantização e `EXT_meshopt_compression` no GLB exportado, sem mudar a forma.
- Exige ADR antes do código: nova dependência (custo, licença, alternativa) e o contrato do GLB.
- Evidência obrigatória: tamanho do GLB antes e depois por preset; round-trip; GLB válido no visualizador do estúdio e num leitor externo.

### Onda 03 — Sistema unificado de aberturas (item 1)

Generalizar o recorte em prisma, a sonda de superfície e os alojamentos (ADR-12, `lamp-cuts.ts`, `mesh-cut.ts`, `surface-probe.ts`, e agora `carveMesh` do ADR-35) num **registro único de aberturas declaradas**. Qualquer peça declara a abertura de que precisa; a carroceria e as peças vizinhas se cortam e se fecham por trás.

- **Integração com a grade, as rodas e os para-choques.**
  - **Faróis de neblina** (`lights.fogLamps`): quantidade e posição por variante de para-choque.
  - **Ponteiras de escape:** recorte no para-choque traseiro ou no difusor, alinhado a `powertrain.exhaustLayout` e `powertrain.exhaustTipDiameterMm`, com alojamento, fundo escuro e lábio. Nenhuma ponteira atravessa a lataria, e isso vira detector.
  - **Grade:** abertura coordenada com cada estilo de para-choque e de frente.
  - **Entradas de ar do para-choque** e dutos de freio.
  - **Saídas e tomadas do capô**, saídas de para-lama e tomadas das saias.
  - **Caixas de roda:** a folga acompanha diâmetro, largura, perfil, offset ET, stagger e alargadores, sem o pneu atravessar o arco em nenhum curso visível da suspensão.
- **Abertura como dado.** Cada variante de para-choque, capô e saia declara suas aberturas como dado, e não como condicional no gerador.
- **Recorte não convexo** com revisão do ADR-12 por ADR. Fecha também a pendência das janelas quarter (ADR-11).
- **Qualidade do recorte:**
  - nenhuma lasca degenerada;
  - borda com espessura de chapa ou lábio;
  - alojamento com paredes e fundo;
  - normais e UVs interpolados;
  - funciona nos três LODs e nos três estilos;
  - dentro do orçamento.

### Onda 04 — Kits de carroceria, aerofólios, rodas e pneus (item 6)

Usa as metas da Onda 01 e o sistema da Onda 03.

- **Peças:**
  - para-choques dianteiros e traseiros: variantes, lábio, splitter, canards, difusor com saídas integradas;
  - saias laterais;
  - capôs: com saídas, tomada, abaulado, carbono com travas, drift com pinos;
  - alargadores e widebody, aparafusado com rebites ou moldado;
  - aerofólios: lábio, ducktail, médio, asa GT com suporte pescoço-de-cisne, multielemento com placas laterais, defletor de teto;
  - acessórios de teto;
  - ponteiras variadas;
  - rodas e pneus conforme as metas;
  - stance: altura e cambagem visível.
- **Variantes distintas** na miniatura do card e na vista três-quartos.
- **Ajuste contínuo por peça, estilo Autosculpt:** comprimento do splitter, altura e ângulo da asa, largura do alargador etc. Cada ajuste é um slider com faixa válida em todas as carrocerias.
- **Kits completos coerentes** (dianteira, traseira, saias e alargadores do mesmo desenho) como escolha de um clique e como presets.
- **Combinações cruzadas sem interferência:** kit + capô + asa + rodas. O juiz testa combinações sorteadas.
- **Interface no padrão arcade, dentro do layout aprovado:**
  - câmera que enquadra sozinha a peça editada;
  - comparação antes/depois;
  - aleatório por categoria.

### Onda 05 — Interior profundo e modo "Personalização interna" (item 4)

- **Modo de corte, só no viewport e nunca na exportação** (`src/rendering/`, sem tocar nos geradores headless):
  - plano de corte na carroceria, com tampa de seção para parecer chapa sólida e não casca oca;
  - corte padrão na linha de cintura, altura ajustável, opção de tirar o teto e corte longitudinal;
  - câmera orbital focada na cabine, luz de estúdio interna e transição suave;
  - acionado por comando (ex.: `session.setViewport`), com teste;
  - a entrada na interface é mudança de layout e precisa de decisão registrada.
- **Módulo de cabine reutilizável** (proposta `cockpit`, ANALISE §3.5), com ADR e ficha antes do código.
- **Opções (`type: 'part'`):**
  - **Bancos:** concha com passagem de cinto, esportivo com abas, conforto, inteiriço, clássico em gomos, poltrona individual, minimalista de elétrico, traseiro rebatível.
  - **Encostos e cintos:** cinto de 3 pontos ou arnês de 4 a 6 pontos.
  - **Painéis por época:** analógico, digital, tela flutuante, tela horizontal de ponta a ponta, minimalista com tela central.
  - **Quadro de instrumentos.**
  - **Volantes:** 2, 3 e 4 raios, madeira, base reta, prato fundo de rali, yoke, volante de elétrico com comandos.
  - **Console e câmbio:** manual com coifa, alavanca automática, seletor rotativo, botões ou coluna; freio de mão por alavanca ou eletrônico.
  - **Resto da cabine:** pedais (2 ou 3), forros de porta esculpidos, forro de teto, para-sóis, retrovisor interno, tapetes, gaiola, iluminação ambiente.
  - **Materiais:** couro, alcântara, tecido, carbono, alumínio escovado, madeira, soft-touch, cor de costura.
- **Combustão × elétrico,** com padrões vindos de `powertrain.type` e que podem ser trocados:
  - túnel ou assoalho plano;
  - câmbio ou seletor;
  - telas maiores;
  - 2 pedais;
  - porta-objetos no lugar do túnel.
- **Coerência:**
  - H-point de `seating` v2;
  - nada atravessando, mesmo com as portas abertas;
  - tudo visível pelos vidros nas vistas `interior` e `cabin`;
  - o juiz compara com fotos reais da mesma época e categoria.

### Onda 06 — Portas e aberturas especiais (item 3)

- **06a — arquitetura** (ADR, fichas e contratos):
  - pivô com eixo arbitrário (quaternion; revisar ADR-05 e ADR-09);
  - trajetórias compostas (deslizar e girar) sem quebrar o GLB;
  - checagem de colisão em toda a trajetória: porta contra teto, chão, para-lama, retrovisor e porta vizinha;
  - topologia do recorte quando a porta leva parte do teto (revisar ADR-08 e ADR-11);
  - disponibilidade por carroceria e por contagem de portas.
- **06b em diante — uma onda por tipo**, cada uma com animação, clipe no GLB, vedação, dobradiça visível onde a referência mostra e os três estilos:
  - suicida;
  - asa de gaivota;
  - tesoura;
  - borboleta ou diédrica;
  - deslizante lateral com trilhos;
  - canopy;
  - porta que desce na soleira;
  - porta sem moldura com o vidro descendo;
  - capô clamshell.

### Onda 07 — Pintura e editor de vinil (item 6)

Parte do "Planejamento futuro — Editor de vinil" do ROADMAP, que continua valendo. Acrescenta:

- **Camadas:** ordenar, agrupar, duplicar, espelhar, travar, opacidade, modo de mistura e máscara de acabamento por camada.
- **Importação de PNG, SVG, JPG e WebP:**
  - SVG sanitizado: sem script, sem `foreignObject`, sem referência externa;
  - limites de tamanho;
  - rasterização determinística na CPU para o bake. Se exigir dependência, decide-se por ADR.
- **Biblioteca embutida:** faixas, chamas, tribais, números, estrelas, degradês, padrões e patrocinadores **fictícios**.
- **Posicionamento direto na carroceria:**
  - arrastar no viewport com gizmo de mover, escalar, girar e espelhar;
  - projeção por zona e projeção livre, contínua nas frestas;
  - recorte limpo em caixas de roda, vidros e faróis;
  - distorção mínima, verificada com textura quadriculada.
- **Pintura por zona:** carroceria, teto, retrovisores, parte baixa e para-choques, rodas e pinças.
- **Receita determinística:**
  - imagens por hash na receita, no JSON e no GLB;
  - bake no atlas (ADR-02);
  - prévia em tempo real no viewport e bake completo só na exportação.
- **ADR antes do código:**
  - UVs únicas da carroceria para o atlas;
  - tipo de parâmetro para a lista de camadas em `base.*`.

### Onda 08 — Motor e parte de baixo (item 5)

Ordem aprovada em 15/12/2026: pesquisa visual → ficha → motor e parte de baixo. Pesquisa existente: [docs/research/motor-chassi-interior/README.md](../research/motor-chassi-interior/README.md). Detalhe no ROADMAP, item "5. Motor e parte de baixo".
- Bloco, cabeçote, polias e coletores por `powertrain.engineLayout`.
- Parâmetro novo transversal/longitudinal.
- Elétrico sem bloco.
- Ocupação do cofre.
- Parte de baixo: assoalho, escape e suspensão visíveis.

### Onda final — Auditoria global

Matriz global completa (README › Avaliação), com juiz e confirmador. O gauntlet só termina com 10 confirmado aqui.
