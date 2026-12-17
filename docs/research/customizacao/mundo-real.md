# Mundo real — anatomia e medidas

Resposta primeiro:

- Medidas com fonte existem bem para **regras de aerodinâmica de competição**, **pneus e rodas** e **escapamentos**. São fracas para **capôs, para-lamas, retrovisores de fábrica, console e câmbio**.
- Onde só há loja ou fórum, a fonte está marcada como **fraca**. Número sem fonte está marcado como **hipótese**.
- `[geral]` quer dizer: descrição de conhecimento geral, sem número e sem fonte. Não use `[geral]` como medida.
- Iteração 2: foram acrescentadas as seções 1.8 a 1.15 (grade, faróis, lanternas, luz diurna, acabamento de pintura, maçanetas, frisos e proteções, teto solar e acessórios de teto) e a seção 6.6 (lacunas do interior). As medidas dos retrovisores (seção 4.2) agora vêm de páginas exatas de produto, não de páginas iniciais de loja. Onde não achei página exata, a medida virou **hipótese** ou **lacuna declarada**.
- Fontes: [README.md](README.md). Taxonomia em formato de dados: [catalogo.json](catalogo.json). Propostas: [propostas.md](propostas.md).

Conversão usada: 1 pol. = 25,4 mm.

## 1. Kit de carroceria

### 1.1 Para-choques, lábios, splitters, canards e difusores

| Peça | Anatomia | Medida com fonte | Fonte (qualidade) |
| --- | --- | --- | --- |
| Para-choque dianteiro | Carcaça, grade inferior, entradas de ar, alojamento de neblina, suporte de placa, ponto de reboque [geral] | sem medida | — |
| Lábio / spoiler dianteiro (air dam) | Extensão fina sob o para-choque | Competição "Enthusiast": até 3 pol. (76 mm) além da carroceria | [S53] (blog de competição, média) |
| Splitter | Prancha plana saliente à frente | "Street": até 5 pol. (127 mm); Time Trials do SCCA: até 5 pol. à frente | [S53] (média) |
| Canards | Aletas laterais no para-choque | "Enthusiast": até 4 canards de até 5 pol. (127 mm); "Street": até 7 pol. (178 mm); SCCA: área até 207 pol.² e projeção até 4 pol. (102 mm) | [S53] (média) |
| Difusor traseiro | Rampa inferior com aletas | "Street": até 5 pol. atrás do para-choque; "Limited": até 10 pol. (254 mm); SCCA: até 6 pol. (152 mm) | [S53] (média) |
| Aletas do difusor, altura do solo | Aletas externas | até 40 mm do solo (um relato de túnel de vento) | reaproveitado de `docs/research/customizacao-externa/README.md` (fraca) |
| Saia lateral | Placa lateral entre as rodas | SCCA: até 3 pol. (76 mm) para fora, 12 pol. para dentro e 3 pol. de folga ao solo | [S53] (média) |
| Entrada de ar do para-choque | Boca inferior com grade | sem medida | — |

Observações:

- Os limites acima são **regras de competição**. Servem como teto de "projeção razoável", não como medida de peça de fábrica.
- Faixas fora de regras (ex.: lábio de rua) são **hipótese**.

### 1.2 Para-lamas e kits largos

| Peça | Anatomia | Medida | Fonte |
| --- | --- | --- | --- |
| Extensão de arco moldada | Parte do próprio painel, alarga a borda do arco [geral] | sem medida; no estúdio é `car.archFlareMeters` (−25 a +55 mm) | código |
| Sobrepara-lama aparafusado (overfender) | Peça separada, presa por rebites ou parafusos | 20–50 mm por lado (guia); exemplo de kit +65 mm na frente e +85 mm atrás | [S73] (loja, fraca) |
| Kit largo moldado | Para-lamas e para-choques novos | 40–80 mm por lado (um guia); 30–120 mm (outro guia); roda ET 0 a −20 | [S73][S85] (lojas, fracas) |
| Cálculo da saliência da roda (poke) | Quanto a roda sai para fora do arco | `largura × 25,4 / 2 − ET`; exemplo 18×8 ET45 = 56,6 mm | [S74] (guia de loja, fraca) |
| Roda esticada | Pneu mais estreito que o aro | Largura do pneu dentro de 1–2 pol. da largura do aro | [S74] (fraca) |

Notas:

- No GT7 o kit largo troca os para-lamas, não vale para todo carro e não volta atrás [S27] (fórum, média).
- No FH5 só alguns carros têm kit largo [S19] (imprensa).
- A largura do kit afeta o offset da roda no CarX [S41] (guia de jogador, fraca).

### 1.3 Capôs

| Tipo | Descrição | Medida | Fonte |
| --- | --- | --- | --- |
| Liso | Painel sem relevo | — | [geral] |
| Abaulado (power bulge) | Centro elevado, folga para o motor | altura 10–60 mm: **hipótese** | [geral] |
| Coifa básica, de ar frio, ram-air, intercooler | Entradas de ar de formatos diferentes | sem medida | [S52] (Wikipedia) |
| Coifa NACA | Entrada rasa rente ao painel | profundidade 10–25 mm: **hipótese** | [S52] (tipo); medida hipótese |
| Shaker | Coifa que atravessa o capô e vibra com o motor | sem medida | [S52] |
| Coifa de cowl | Perto da base do para-brisa, abre para o vidro | altura 40–100 mm: **hipótese** | [S52] (posição) |
| Extrator / venezianas | Fendas inclinadas | 3–9 fendas: **hipótese** | [S79] (função) |
| Pinos de capô | 2–4 pinos com presilha | quantidade: **hipótese**; existe no GT7 | [S27] |
| Carbono | Mesma forma, trama visível; no MW2005 só coifa de teto, aerofólio e capô aceitam carbono | acabamento | [S6] |

Combinação sem sentido: coifa de cowl em motor traseiro ou central [geral]; extrator em EV sem radiador frontal (inferência).

### 1.4 Aerofólios

| Tipo | Anatomia e origem | Medida | Fonte |
| --- | --- | --- | --- |
| Air dam / splitter dianteiro | Peça sob o para-choque | ver §1.1 | [S51] |
| Lábio de porta-malas | Aba rente à tampa | altura 10–40 mm: **hipótese** | [S65] |
| Rabo de pato (ducktail) | Borda levantada da tampa; 911 Carrera RS 1973; AMC Javelin 1970/71–74 | altura 20–60 mm: **hipótese** | [S51][S65] |
| Rabo de baleia (whale tail) | Rabo largo e alto integrado; Porsche 930/935 em 1973, 911 Turbo 1974, opcional em 1975 | altura 60–120 mm: **hipótese** | [S51] |
| Bandeja (tea tray) | Plano largo e elevado; ~1978 | sem medida | [S51] |
| Spoiler de teto | Aba no teto traseiro; Breedlove 1968, AMC 1969; abas de teto na NASCAR em 1994 | sem medida | [S51] |
| Pedestal | Asa baixa sobre apoios curtos | sem medida (rótulo varia entre lojas) | [S65] (fraca) |
| Asa GT 2 pedestais | Asa de um elemento sobre 2 apoios | corda 250–300 mm; envergadura 1.400–2.000 mm; ângulo 0–15° | [S67][S68] (lojas) |
| Pescoço de cisne (swan neck) | Asa presa por cima, apoios curvos | apoio 225–275 mm; corda 254–300 mm; lâmina 1.800×280 mm com suporte de 500 mm em um anúncio | [S67][S81] (lojas, fracas) |
| Multielemento | Asa + flap | flap de 4 pol. (≈102 mm) em um modelo | [S67] |
| Chapas laterais (endplates) | Placas nas pontas da asa | 239×434 mm em um modelo; SCCA Road Racing: 64, 100 ou 144 pol.² (asa pequena, média, grande) | [S67][S53] |
| Flap Gurney | Aba mínima na borda de fuga | até 0,5 pol. (≈12,7 mm), em todas as classes de asa do SCCA Road Racing | [S53][S66] |
| Asa de drift | Asa muito alta e larga | altura 250–400 mm: **hipótese** | [geral] |
| Asa ativa | Muda de ângulo com a velocidade | exemplo citado: Bugatti Veyron | [S51] |

Limites de competição para "altura e largura razoáveis" (página lida de novo na iteração 2; as regras mudam todo ano [S53]):

- "Enthusiast": asa até a altura do teto; chapas laterais e pescoços de cisne até 3 pol. (76 mm) acima do teto; asa de hatch até 10 pol. (254 mm); largura da asa até a da carroceria.
- "Street": igual ao "Enthusiast", exceto a asa de hatch, até 14 pol. (356 mm).
- "Limited": asa até 10 pol. (254 mm) acima do teto; hatch até 18 pol. (457 mm); um só elemento.
- SCCA Time Trials: spoiler até 10 pol. (254 mm) de altura; asa até 10 pol. acima do teto e mais estreita que a carroceria.
- SCCA **Road Racing** (outra tabela da mesma página): cordas de 8,5; 10,75 e 12 pol. (216; 273; 305 mm); larguras de 48,25 pol. (pequena) e 72 pol. (média e grande); chapas de 64, 100 e 144 pol.².

### 1.5 Deflectores de teto

- Spoiler/aba de teto: [S51].
- Coifa de teto (roof scoop) existe como peça no NFS Most Wanted 2005 [S6], sem medida.
- Deflector de teto solar: **lacuna declarada**. O que tentei: [S107] (lida) cita o deflector de vento como item dos sistemas de teto de montagem superior, sem altura nem comprimento; [S108] (página bloqueada, só resumo de busca) lista os tipos de teto sem medida de deflector. Sem número, o deflector fica fora da meta numérica de `propostas.md` §1.

### 1.6 Escapamento

| Item | Medida | Fonte |
| --- | --- | --- |
| Corte reto, corte diagonal 15–30°, borda enrolada, parede dupla, queimada/titânio, dupla, quádrupla (ex.: 2 de 4 pol. por lado) | formas e ângulos listados | [S54] (loja, média) |
| Pares entrada → saída | 1,75–2 → 2,5–3 pol.; 2,25–2,5 → 3–4; 2,5–3 → 4–4,5; 3+ → 4–5; 4–5 → 5–7+ | [S54] |
| Saída lateral angulada | ponteira a 45° | reaproveitado de `docs/research/customizacao-externa/README.md` (loja, fraca) |

### 1.7 Antena e outros

- Antena "barbatana de tubarão": 60–82 mm de altura [S75] (loja, fraca).
- Barbatana × haste (whip): a barbatana reúne GNSS, celular e Wi-Fi numa caixa só e reduz ruído de vento; a haste é mais alta, mais barata e se troca rápido [S117] (fabricante, fraca). A página não dá altura nem comprimento; fora o [S75], **sem medida com fonte**.

### 1.8 Grade

| Tipo | Descrição | Medida | Fonte |
| --- | --- | --- | --- |
| Perfurada | Painel com muitos furos | sem medida | [S113] (loja, média) |
| Colmeia (honeycomb) | Hexágonos lado a lado; comum em acabamento esportivo | sem medida | [S113] |
| Barras (billet) | Linhas paralelas na horizontal ou na vertical; comum na versão básica | sem medida | [S113] |
| Rede de arame (wire) | Fios cruzados como tela; comum em pacote de luxo ou esportivo | sem medida | [S113] |
| Malha, billet e CNC | Os três nomes aparecem no título de [S112] (página bloqueada na leitura; só título e resumo de busca) | sem medida | [S112] (fraca) |

**Lacuna declarada:** nenhuma das duas páginas dá tamanho de abertura, número de barras ou proporção da grade. A meta de `propostas.md` §1 (6 → 8) é hipótese de taxonomia.

### 1.9 Faróis

| Período | Formato | Fonte |
| --- | --- | --- |
| 1939–1940 | primeiro farol de feixe selado (1939); em 1940 os EUA exigem dois redondos de 7 pol. | [S111][S110] |
| 1957 | quatro redondos de 5,75 pol. permitidos nos EUA | [S110][S111] |
| 1962 | primeira lâmpada halógena substituível (H1, Europa) | [S111] |
| 1974 ou 1975 | feixe selado retangular nos EUA: [S111] diz 1974 (opcional); [S110] diz 1975–1983, com 200 mm (dois faróis) ou 165 mm (quatro faróis); **as fontes divergem em um ano** | [S111][S110] |
| 1983–1984 | faróis compostos com vidro rente liberados nos EUA em 1983; Lincoln Mark VII foi o primeiro de série em 1984 | [S110][S111] |
| 1991 | xenônio (HID), BMW Série 7 | [S111] |
| 2001–2002 | anel luminoso (halo) no BMW Série 5; projetor em carcaça composta popular, VW Passat 2002 entre os primeiros | [S110][S119] |
| 2006 | LED, Lexus LS 600h | [S111] |

- `lights.headlampShape` hoje tem 6 formas (`round`, `rectangular`, `swept`, `slim-led`, `twin-round`, `popup`), todas com correspondência nesta linha do tempo, exceto `popup` e `swept`, que **não aparecem nas fontes lidas** (hipótese de estilo).
- Medida: só os diâmetros acima (7 pol., 5,75 pol., 200 mm, 165 mm). O resto é **lacuna**: nenhuma fonte lida dá largura ou altura de farol de estilo atual.
- A meta de `propostas.md` §1 (6 → 8) é hipótese de taxonomia.

### 1.10 Lanternas

- Cores: luz traseira vermelha, seta lateral âmbar, luz dianteira branca ou amarelo seletivo; regra herdada das convenções de 1949 e 1968 [S120] (enciclopédia, média).
- Primeiras lanternas de LED em carro de série: 1993 [S120]. (Um resumo de busca da iteração 1 dava 1999 para a primeira toda em LED; não confirmei em página, então é **hipótese**.)
- Projetos: guia de luz de borda iluminada (BMW Série 5, depois no traseiro), segunda geração de guias curvos (mais caros e com brilho desigual) e retroiluminada difusa (menos LEDs, mais barata; Chrysler, Ford, Kia, BMW Série 3 2019) [S119] (fabricante, fraca). Microestruturas de 10–100 µm difundem a luz [S119].
- Pisca sequencial: Thunderbird 1965–1971, Cougar 1967–1973, Mustang desde 2010; 60–120 pulsos por minuto [S120].
- Intensidade: luz de freio 60–185 cd (ONU) ou 80–300 cd (América do Norte); neblina traseira 150–300 cd [S120].
- **Lacuna declarada:** nenhuma fonte lida dá tamanho, proporção ou lista de formatos por era. O estúdio já tem 12 formas de lanterna (`lights.taillampShape`); `propostas.md` §1 mantém 12.

### 1.11 Luz diurna (DRL)

- Regras: Finlândia exige em estrada rural em 1972 e em todas as estradas em 1997; Suécia 1977; Noruega 1986; Islândia 1988; Canadá 1989; Dinamarca 1990; UE em carros novos desde fevereiro de 2011; os EUA não têm exigência federal [S118] (fabricante, fraca).
- Cor: UE exige branca (Regulamento 87 da ONU); América do Norte aceita branca, amarela ou intermediária [S118].
- Intensidade: UE 400–1.200 cd; América do Norte 400–1.500 cd [S118]. [S120] dá 400–1.200 cd pela ONU e até 7.000 cd nos EUA: **as fontes divergem no teto dos EUA**.
- Estilos: contas (pontos em linha ou matriz), guia de luz contínuo, matriz digital, contorno em C, L, U ou anel, e layouts livres (dividido, largura total, vertical, pixel) [S118].
- Posição: parte alta do farol; as primeiras eram lâmpadas pequenas separadas, sob o farol ou no para-choque [S118].
- Anel luminoso: BMW Série 5, 2001 [S119][S110].
- Sem medida de tamanho. `lights.drlStyle` hoje tem 6 valores (`none`, `strip`, `ring`, `eyebrow`, `four-point`, `light-bar`); a meta de 8 é hipótese de taxonomia.

### 1.12 Acabamento de pintura

- Heat tem 8 tipos de material (13 opções) e 3 acabamentos de camada [S15] (wiki de fã, fraca). Os nomes dos 8 não estão na página lida: **lacuna**.
- O estúdio tem 7 (`gloss`, `metallic`, `pearl`, `satin`, `matte`, `chrome`, `chameleon`). Um oitavo é sugestão minha (`candy`): **hipótese**, sem fonte externa.
- Sem medida: acabamento é parâmetro de material, não de geometria.

### 1.13 Maçanetas

- Torção/alavanca (até os anos 1950); puxar para fora (a mais duradoura); de levantar (hoje mais comum em esportivos de luxo); botão de apertar (anos 1960–1970); embutida que sai (por aerodinâmica) e abertura eletrônica ou por toque, com cabo de reserva [S109] (imprensa, média).
- Sem medida: a página não dá tamanhos nem datas exatas para os tipos recentes. `car.handleStyle` tem 2 valores (`pull`, `flush`); a meta de 6 é hipótese.

### 1.14 Frisos e proteções

| Item | Medida | Fonte |
| --- | --- | --- |
| Friso lateral moldado, cromado, de fábrica | 44,2 mm de largura, 15,6 mm de espessura, 59,4 pol. de comprimento | [S121] (fabricante, média; resumo de busca) |
| Friso de porta de cabine dupla, cromado | 38,4 mm de largura, 10,9 mm de espessura | [S123] (fabricante, média; resumo de busca) |
| Fita universal adesiva de PVC, cromada | larguras de 6, 12, 40 e 50 mm; espessuras de 1,45 a 3,3 mm | [S122] (loja, fraca; resumo de busca) |
| Protetor de soleira (rock slider) | protege a soleira e as portas; serve de degrau; aço, alumínio ou plástico UHMW | [S115] (guia de loja, fraca) |
| Protetor de cárter, câmbio e caixa de transferência (skid plate) | aço, alumínio (30–40 % mais leve) ou plástico UHMW | [S115] |
| Protetor de diferencial e de tanque; para-choque reforçado; bull bar | sem medida de espessura | [S115] |

- A página de [S116] (guia de loja de acabamentos) devolveu erro 404; saiu das medidas.
- `car.moldingStyle` tem 5 valores e `car.cladding` tem 3; as metas de 7 e 5 são hipóteses de taxonomia.

### 1.15 Teto solar e acessórios de teto

- Tipos de teto: pop-up, inclinar e deslizar (spoiler), embutido, de montagem superior, dobrável de tecido, panorâmico, moonroof (vidro fixo), painéis removíveis (T-top, targa) e solar [S107]. Datas: Pytchley 1925; Porsche 911 Targa 1966; Lamborghini Espada 1969; teto solar do Prius 2010 [S107]. [S107] só dá uma medida: um anúncio de 1927 dizia que o teto abria 50 % da área.
- Acessórios de teto: barras transversais, trilhos longitudinais rentes ou elevados, bagageiro de bicicleta, caixa de teto, suporte de esqui, barraca de teto e rack de caçamba [S114] (enciclopédia, média). Sem espaçamento de barras na página; barra de luz não coberta. Regra de carga: carga permitida = limite do carro − peso do rack; fora de estrada, metade [S114].
- O estúdio tem `car.sunroof` (3) e `car.roofRails` (bool). As metas de 6 tipos de teto e 6 acessórios são hipóteses de taxonomia.

## 2. Rodas

### 2.1 Medidas básicas

| Item | Definição | Fonte |
| --- | --- | --- |
| Diâmetro e largura do aro | Em polegadas (ex.: 18×8) | [S50] |
| Offset (ET) | Distância do plano de montagem ao centro do aro | [S50] |
| Padrão de furos | Ex.: 5×100; diâmetros comuns de círculo 100, 112 e 114,3 mm | [S50] |
| Furo central | Diâmetro do cubo | [S50] |
| Concavidade | Em 18 pol., plana em 8–8,5 J, côncava em 9–9,5 J, muito côncava em 10–11 J | [S74] (fraca) |

### 2.2 Construção

| Tipo | Como é feito | Visível por fora | Fonte |
| --- | --- | --- | --- |
| Monobloco | Usinado de uma peça forjada | superfície lisa | [S59] |
| Duas peças | Centro parafusado ou soldado no barril | parafusos ou solda no lábio | [S59][S60] |
| Três peças | Centro preso entre duas metades de barril, com vedação de ar | rebites ou parafusos no lábio | [S59][S60] |
| Lábio profundo (deep dish) | Vem de largura grande e offset baixo ou negativo; mais fácil em 2 e 3 peças | lábio largo | [S59] |
| Lábio escalonado (step lip) | O disco central é cerca de 1 pol. menor | degrau no lábio | [S59] |
| Aço estampado ("steelie") | Estampado e soldado | liso com furos | [S60] |
| Calota e tampa de roda | Calota (hubcap) cobre só o cubo; tampa cobre a roda | calota ou tampa | [S60][S83] |

### 2.3 Desenhos de face

Contagens de raios e janelas: [S92] (fabricante de rodas forjadas, média). As páginas [S59] e [S60] ficam só para construção (seção 2.2).

| Desenho | Descrição | Contagem lida | Fonte |
| --- | --- | --- | --- |
| Raios (spoke) | Braços largos | 5, 6 ou 7 braços e janelas | [S92] |
| Raio dividido (split-spoke), Y ou W | Cada braço se divide em dois | 10–14 janelas | [S92] |
| Multirraios | Braços finos | 10–20 braços e janelas | [S92] |
| Malha (mesh), cruzada | Janelas pequenas em rede | "várias dezenas" de janelas | [S92] |
| Colmeia (honeycomb) | Células fechadas de 4 ou 6 paredes | "várias dezenas" de células | [S92] |
| Turbina (turbine), direcional | Janelas inclinadas como pás | 5–20 janelas | [S92] |
| Fechada ou aero | Quase maciça, com insertos | "poucas" janelas | [S92] |
| Lábio profundo | ver §2.2 | — | [S59] |
| Raios de arame (wire) | Raios finos cruzados | sem número | [geral] |
| Rally (aço) | Roda de aço estilo "Rallye" de fábrica | sem número | hipótese de design |

- Aerodinâmica: aumentar a cobertura do aro de 40 % para 90 % na frente e atrás reduz o coeficiente de arrasto em 0,012 (0,013 com as entradas de ar fechadas); as rodas respondem por cerca de 25 % do arrasto de um carro de passeio [S92], citando um estudo Chalmers/Volvo em túnel de vento.
- Concavidade e profundidade: o parâmetro do estúdio é `wheels.rimDepth` (0 a 1, passo 0,05, padrão 0,35); a tabela de §2.1 (plana a muito côncava por largura de aro, de [S74]) é fraca e serve só de ordem de grandeza.
- Turbofan e raio duplo: o que mais se aproxima nas fontes é "turbina" (5–20 janelas) e "raio dividido" (10–14 janelas) de [S92]; a geometria detalhada continua **lacuna**.

Contagens de jogos para comparação estão na [matriz](matriz-jogos.md).

## 3. Pneus

### 3.1 Leitura da marcação

- `225/50R17`: 225 mm de largura, perfil de 50 %, radial, aro de 17 pol. [S63].
- Altura do flanco = largura × perfil / 100. Exemplo da fonte: perfil 60 sobre largura 225 = 135 mm [S63]. Cálculo meu, sem fonte: 225 × 0,45 = 101,25 mm.
- Diâmetro externo = `aro + 2 × (largura_mm × perfil / 100) / 25,4` [S61]. Exemplos conferidos: 325/50R15 = 27,8 pol.; 275/60R15 = 28,0; 255/60R15 = 27,0; 305/45R17 = 27,8 [S61].

### 3.2 Tipos

| Tipo | Perfil e tamanhos | Banda | Fonte |
| --- | --- | --- | --- |
| Rua | perfis 40–65 [geral] | sulcos longitudinais e laterais | [geral] |
| Semi-slick / slick | pouco ou nenhum sulco | pouca ranhura | [geral] |
| Arrancada (drag radial) | série 40–60 | lisa na frente e larga atrás | [S61] |
| Todo-terreno (A/T) | de 255/75R17 a 33×12,5R18; vazio da banda ~15–25 % | desenho misto | [S62] |
| Lama (M/T) | de 31×10,5R15 a 37×13,5R20; vazio 35–45 %; flanco de 3 lonas | blocos grandes | [S62] |
| Off-road em geral | perfis 65–75 | — | [S62] |
| Faixa branca (whitewall) | faixa clara no flanco | largas no início dos anos 1950; faixa de 1 pol. em 1957; mais estreitas (3/4 a 1 pol.) depois de 1962; faixa vermelha no fim dos anos 1960 [S64] | [S64] |
| Letras brancas em relevo (RWL) | texto em relevo no flanco | [S64] diz só que são feitas de modo parecido a um pneu preto gasto até a borracha branca; **não dá ano nem carro de origem** (um AMC Javelin 1971 aparece só numa legenda de foto, como exemplo); que sejam só estéticas é **hipótese de design**, não vem de [S63] | [S64] |
| Esticado | pneu mais estreito que o aro | largura do pneu a 1–2 pol. da do aro | [S74] (fraca) |

## 4. Retrovisores

### 4.1 Posição e história

- Hoje: montagem na porta ou na coluna A [S49].
- Antes: montagem no para-lama [S49].
- Lado do passageiro foi opcional até os anos 1970 [S49].
- No Japão, retrovisores de para-lama foram exigidos até março de 1983 [S49].
- Rebatimento (fold) existe desde os anos 2000 [S49].
- UNECE R46 trata dos retrovisores que se soltam e dobram ao impacto (swing-away) [S49].
- Retrovisor digital: introduzido em 2018 [S49].
- Raio de curvatura convexo: 889–1.651 mm (FMVSS 111, EUA) e 890–1.800 mm (Canadá) [S49].
- Espelho não deve passar de 250 mm da largura do carro, segundo uma tese [S72] (fraca): **hipótese**, não regra.
- R46 da ONU (via resumo de busca de [S71]; o PDF devolveu 403): retângulo de classe III com 40 mm de altura, segmento b de 70 mm, espelho circular até 150 mm e espelho não circular dentro de 120×200 mm. O trecho exato não foi confirmado: use como ordem de grandeza.

### 4.2 Tipos e medidas

Medidas de **páginas exatas de produto** (lojas e fabricantes; média a fraca):

| Tipo | Medidas | Fonte |
| --- | --- | --- |
| Bala (bullet) | vidro de 3,5 pol. (89 mm); base de 3,75×1 pol.; furos a 2 pol.; carcaça de 4,5 pol. de comprimento e 3 pol. de diâmetro | [S96][S97] |
| Haste de corrida | vidro de 110×50 mm; haste de 33, 30 ou 70 mm conforme o modelo; base de 45 mm. Outro modelo: vidro de 115×50 mm | [S98][S100][S101]; [S99] |
| Para-lama redondo (fender) | caixa de 5 pol.; vidro de 4,25 pol. (≈108 mm); base de 3 pol. Outro: ≈120 mm de largura, parafusos a 52 mm | [S105]; [S106] |
| Porta de sedã de fábrica (só o vidro) | 95–116 × 171–179 mm (três modelos) | [S102][S103][S104] |

**Hipótese ou lacuna** (valores da iteração 1 vieram de páginas iniciais de loja, sem página exata; ficam registrados, mas sem fonte conferível):

| Tipo | Valor antigo | Estado |
| --- | --- | --- |
| Pescoço de cisne | cabeça de 4 pol. (≈102 mm); braço de 5,5 pol. (≈140 mm) | hipótese |
| Fórmula (F2/F3) | vidro 150×50 mm; haste 95–210 mm | hipótese |
| Alumínio de corrida | vidro 115×45 mm; haste 100 mm | hipótese |
| Para-lama (outro modelo) | base 85×35 mm; alcance 160 mm; vidro 128×72 mm | hipótese |
| Adaptador de ângulo | 15° ou 25° | hipótese |
| Caixa clássica e cápsula aerodinâmica de porta | 135×88×56 mm e 168×94×88 mm eram medidas do próprio código do estúdio, o que é referência circular | **lacuna**: sem fonte externa |
| Braço de caminhão | alcance 150–350 mm | hipótese |
| Pisca integrado, tamanho; pose dobrada | — | **lacuna** (inferência) |

## 5. Portas

| Tipo | Eixo da dobradiça e movimento | Exemplo citado | Ângulo de abertura | Fonte |
| --- | --- | --- | --- | --- |
| Convencional | Eixo vertical na frente da porta [geral] | maioria | **hipótese:** 60–70° | [geral] |
| Suicida | Dobradiça na borda traseira; abre para trás | Saab 93B, 1958 | sem número | [S47] |
| Asa de gaivota (gull-wing) | Dobradiça na borda superior, eixo horizontal | Mercedes 300SL, 1955 | sem número | [S47] |
| Falcon-wing | Gaivota com segunda dobradiça | Tesla Model X | sem número | [S47] |
| Tesoura (scissor) | Dobradiça fixa na frente, gira para cima em eixo horizontal perpendicular ao comprimento | Lamborghini Murciélago | 90–130° (guia fraco) | [S47][S48] |
| Borboleta (butterfly) | Eixo diagonal na coluna A; sobe e abre para fora | McLaren F1 | 70–85° (guia fraco) | [S47][S48] |
| Diedro (synchro-helix) | Tesoura que também se afasta | — | sem número | [S47] |
| Deslizante | Corre por trilho horizontal ou vertical | — | curso: **sem fonte** | [S47] |
| Canopy | Teto, para-brisa e laterais sobem juntos | Saab Aero-X | sem número | [S47] |
| Swan | Eixo ligeiramente inclinado | Lykan HyperSport 2013–2017 | sem número | [S47] |
| Sill-descending, clamshell, telescopic | **lacuna declarada** (ver abaixo o que tentei) | — | — | — |

As fontes discordam na definição de "diedro" [S47][S48]. Esta onda adota a de [S47].

**O que tentei para soleira descendente, concha e telescópica** (iteração 2, resumos de busca, sem página lida):

- "Sill-descending" e "telescopic": nenhum resultado usou esses termos. O mais próximo é a porta vertical deslizante, que desce para dentro da soleira (BMW Z1) ou do assoalho (conceito Lincoln Mark VIII, 1993). Não achei ângulo, curso nem página exata.
- "Clamshell": as fontes discordam. Uma define como um subtipo de porta suicida presa por outra porta; outra, como porta de gaivota com metades convencionais (a traseira do RX-8 foi citada, com ressalva); o termo também nomeia uma tampa de caçamba da GM.
- Resultados consultados (todos por resumo de busca, não lidos por inteiro): `shoppress.dormanproducts.com/automotive-door-styles/`, `en.wikipedia.org/wiki/Car_door`, `en.wikipedia.org/wiki/Sliding_door_(car)`, `theengineerspost.com/types-of-car-doors/`, `carbuzz.com/features/the-coolest-doors-on-everyday-cars/`.
- Conclusão: ficam como **lacuna**; o estúdio não tem tipo de porta e a proposta P11 não depende desses três.

## 6. Interior

### 6.1 Bancos

| Item | Dado | Fonte |
| --- | --- | --- |
| Banco concha (bucket) | Patente de 1923; difundido no fim dos anos 1950; Corvair Monza 1960; Buick Riviera 1963; Mustang 1964 | [S58] |
| Banco corrido (bench) | Comum até o fim dos anos 1990; último sedã americano com ele foi o Lincoln Town Car 2011 | [S58] |
| Banco esportivo | Tem aberturas para cintos de 3, 4 ou 5 pontos | [S58] |
| Banco de corrida (shell fixo) | Casca fixa, sem ajuste | [S58][S76] |
| Banco de suspensão | Existe para caminhões e off-road | [S58] |
| Tabela de tamanhos de bancos de corrida | disponível em PDF | [S76] |
| Cinto de competição | Fitas de 50±5 ou 75±5 mm; ângulo do ombro 10–25° | [S76] (FIA 8853) |
| Altura do ponto H | Sedã/hatch 500–580 mm; SUV 650–780 mm; picape 850–1.050 mm | [S78] (dossiê interno, reaproveitado) |
| Espaçamento de pedais | 50–100 mm | [S78] |

### 6.2 Painel

Linha do tempo conferida em [S55] (Wikipedia, página lida de novo na iteração 2):

| Era | Característica | Fonte |
| --- | --- | --- |
| 1940s–fim dos 1980s (América do Norte) | madeira e cromo | [S55] |
| 1937 | Chrysler, Dodge, DeSoto e Plymouth: "painel de segurança" plano, com comandos embutidos acima da altura do joelho (**não** era acolchoado) | [S55] |
| 1948 | Tucker 48: primeiro painel acolchoado (a ideia vinha dos anos 1930) | [S55] |
| anos 1970 | acolchoado comum (não reconferido nesta iteração) | [S55] |
| 1976 | Aston Martin Lagonda: primeiro carro de série com painel eletrônico | [S55] |
| 1978 | Cadillac Seville: primeiro americano com painel eletrônico e computador de viagem opcional | [S55] |
| 1983 | Renault 11 Electronic: primeiro hatch europeu com painel digital | [S55] |
| fim dos 1980s–início dos 1990s | GM com telas sensíveis ao toque em CRT (Toronado, Riviera, Reatta) | [S55] |
| início/meio dos 1990s | airbag padrão | [S55] |
| anos 1990 | painéis digitais trocados por analógicos (Renault e Citroën foram exceção); críticas: sol, perda da noção de aceleração, custo | [S55] |
| 2007 | Lamborghini Reventón: LCD de alta resolução | [S55] |
| 2009 | Lexus LFA: LCD moderno (afirmação disputada) | [S55] |
| 2010 | Range Rover L322: TFT maiores | [S55] |
| 2014 | Audi virtual cockpit (TT) | [S55] |
| Tipos de instrumento | analógico, faixa horizontal (EUA, anos 1960), digital, HUD | [S78] (reaproveitado) |

### 6.3 Volante

| Faixa | Diâmetro | Fonte |
| --- | --- | --- |
| Anos 1920–50 | 406–508 mm | [S77] |
| 1956 | 508 mm | [S77] |
| EUA anos 1960 | 432 mm | [S77] |
| 1971–77 | 419 mm | [S77] |
| 1978–79 | 406 / 381 mm | [S77] |
| Mustang 1965–83 → 1994–2004 | 394 → 381 mm | [S78] (reaproveitado) |
| Moderno | 350–395 mm (padrão 365–380) | [S77] |
| Compacto esportivo | 340–350 mm | [S77] |
| Alta performance | 292–330 mm | [S77] |
| F1 anos 50–60 | 350–400 mm | [S77] |
| F1 anos 70–80 | 300–320 mm | [S77] |
| F1 anos 90 | 280–300 mm | [S77] |

Variantes: 3 raios, 4 raios, aro fino de madeira (400–500 mm), fundo chato, competição com botões, yoke [S78] (reaproveitado).

### 6.4 Console e câmbio

| Item | Dado | Fonte |
| --- | --- | --- |
| Console central | Começa no painel e se junta ao túnel de transmissão; câmbio fica na junção; porta-copos, armário, central multimídia; console de braço e traseiro | [S57] |
| Câmbio de piso | alavanca no piso, padrão em carros esportivos | [S56] |
| Câmbio na coluna ("three on the tree") | Peugeot 404 usou coluna até setembro de 1967 | [S56] |
| Câmbio no painel | Citroën 2CV, Renault 4 | [S56] |
| Seletor rotativo | Jaguar XF, 2010 | [S56] |
| Botões | Chrysler PowerFlite (anos 1950); Packard Touchbutton (1956) | [S56] |
| Aletas no volante | carros esportivos modernos | [S56] |
| Dimensões de console e câmbio | **sem fonte** | — |

### 6.5 Combustão × elétrico

- Elétrico tem piso plano, sem túnel de transmissão. Exemplo: Ioniq 5 com entre-eixos de 3.000 mm [S78] (dossiê interno, sem link próprio, fraca).
- Painel de elétrico: tela única ou dupla; sem túnel central [S78] (dossiê interno, reaproveitado).
- Outros detalhes do interior de elétricos: **lacuna**.

### 6.6 Lacunas do interior (iteração 2)

Fonte interna reaproveitada: `docs/research/motor-chassi-interior/interior.md` (dossiê interno; os números citam normas da FIA e não foram reconferidos aqui).

| Item | Dado | Estado |
| --- | --- | --- |
| Santo-antônio (roll cage) | tubo de 45×2,5 mm ou 50×2,0 mm na barra principal e nas laterais; 38×2,5 ou 40×2,0 mm nas demais (FIA Anexo J, art. 253) | dossiê interno |
| Cinto de competição como peça | fitas de 50±5 mm ou 75±5 mm; ângulo do ombro 10–25° (FIA 8853-2016) | [S76]; dossiê interno |
| Pedais | espaçamento de 50–100 mm; da altura do calcanhar ao fundo do assoalho (AHP→BOF) 203 mm; demais medidas | espaçamento [S78]; AHP→BOF dossiê interno; resto **sem fonte** |
| Forro de teto e costura | — | **lacuna** |
| Instrumentos extras (manômetros) | — | **lacuna** |
| Elétrico | piso plano; tela única ou dupla; sem túnel | [S78] |

- O motor visível e a parte de baixo do carro estão na **Onda 08** ("Motor e parte de baixo", `docs/gauntlet/BACKLOG.md`; pesquisa em `docs/research/motor-chassi-interior/README.md`): esta onda não repete aquele conteúdo.
- Nomes de parâmetros do interior divergem entre este dossiê e `interior.md` (`steeringWheelStyle`/`dashboardStyle` aqui; `steeringWheelShape`/`dashStyle` lá). Registrado em `propostas.md` §5; o padrão final é decisão do mantenedor.

## 7. Lacunas

1. Capôs: alturas e larguras de coifas e abaulados.
2. Retrovisores: pescoço de cisne, fórmula, alumínio de corrida, caixa clássica e cápsula de porta, braço de caminhão, tamanho do pisca, pose dobrada e adaptador de ângulo (valores só como hipótese, seção 4.2).
3. Rodas: geometria de turbofan e de raio duplo; geometria da concavidade além de `wheels.rimDepth`.
4. Portas sill-descending, clamshell e telescopic; ângulos de abertura em geral (seção 5).
5. Dimensões de console e câmbio; forro de teto, costura e instrumentos extras (seção 6.6).
6. Interior de elétricos além do piso plano.
7. Deflector de teto solar (seção 1.5).
8. Lanternas: tamanho e lista de formatos por era (seção 1.10).
9. Grade, faróis atuais, luz diurna, maçanetas e acabamento de pintura: nenhuma fonte lida dá medida; as metas são hipóteses de taxonomia (seções 1.8 a 1.13).
10. Nomes dos 8 materiais de pintura do Heat (seção 1.12).
