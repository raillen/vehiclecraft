# Mundo real — anatomia e medidas

Resposta primeiro:

- Medidas com fonte existem bem para **regras de aerodinâmica de competição**, **pneus e rodas** e **escapamentos**. São fracas para **capôs, para-lamas, retrovisores de fábrica, console e câmbio**.
- Onde só há loja ou fórum, a fonte está marcada como **fraca**. Número sem fonte está marcado como **hipótese**.
- `[geral]` quer dizer: descrição de conhecimento geral, sem número e sem fonte. Não use `[geral]` como medida.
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
| Chapas laterais (endplates) | Placas nas pontas da asa | 239×434 mm em um modelo; limites SCCA de 64, 100 ou 144 pol.² | [S67][S53] |
| Flap Gurney | Aba mínima na borda de fuga | até 0,5 pol. (≈12,7 mm) em regra de corrida | [S53][S66] |
| Asa de drift | Asa muito alta e larga | altura 250–400 mm: **hipótese** | [geral] |
| Asa ativa | Muda de ângulo com a velocidade | exemplo citado: Bugatti Veyron | [S51] |

Limites de competição para "altura e largura razoáveis":

- Asa até a largura da carroceria e até 3 pol. (76 mm) acima do teto na faixa "Enthusiast" [S53].
- Asa de hatch até 14 pol. (356 mm) acima do teto na faixa "Street" [S53].
- Spoiler até 10 pol. (254 mm) de altura e asa até 10 pol. acima do teto no SCCA Time Trials [S53].
- Cordas de asa SCCA em estrada: 8,5; 10,75 e 12 pol. (216; 273; 305 mm); larguras 48,25 e 72 pol. [S53].

### 1.5 Deflectores de teto

- Spoiler/aba de teto: [S51].
- Coifa de teto (roof scoop) existe como peça no NFS Most Wanted 2005 [S6], sem medida.
- Deflector de teto solar: **sem fonte nesta onda**.

### 1.6 Escapamento

| Item | Medida | Fonte |
| --- | --- | --- |
| Corte reto, corte diagonal 15–30°, borda enrolada, parede dupla, queimada/titânio, dupla, quádrupla (ex.: 2 de 4 pol. por lado) | formas e ângulos listados | [S54] (loja, média) |
| Pares entrada → saída | 1,75–2 → 2,5–3 pol.; 2,25–2,5 → 3–4; 2,5–3 → 4–4,5; 3+ → 4–5; 4–5 → 5–7+ | [S54] |
| Saída lateral angulada | ponteira a 45° | reaproveitado de `docs/research/customizacao-externa/README.md` (loja, fraca) |

### 1.7 Antena e outros

- Antena "barbatana de tubarão": 60–82 mm de altura [S75] (loja, fraca).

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

| Desenho | Descrição | Fonte |
| --- | --- | --- |
| Malha (mesh) | Janelas em losango ou quadrado | [S60] |
| Multirraios | 5 ou mais raios finos | [S60] |
| Raio dividido (split-spoke) | Raios em Y ou W | [S60] |
| Rally (aço) | Roda de aço estilo "Rallye" de fábrica | [S60] |
| Lábio profundo | ver §2.2 | [S59] |
| Raios de arame (wire) | Raios finos cruzados | [geral] |
| Turbofan | **Sem fonte nesta onda** | — |
| Raio duplo | **Sem fonte nesta onda** (só conhecimento geral) | — |

Contagens de jogos para comparação estão na [matriz](matriz-jogos.md).

## 3. Pneus

### 3.1 Leitura da marcação

- `225/50R17`: 225 mm de largura, perfil de 50 %, radial, aro de 17 pol. [S63].
- Altura do flanco = largura × perfil / 100. Exemplo: 0,45 × 225 = 101,25 mm [S63].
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
| Faixa branca (whitewall) | faixa clara no flanco | largura da faixa: **sem fonte** | [S64] |
| Letras brancas em relevo (RWL) | texto em relevo no flanco | marcações RWL, BSW e OWL são só estéticas | [S63] |
| Esticado | pneu mais estreito que o aro | largura do pneu a 1–2 pol. da do aro | [S74] (fraca) |

## 4. Retrovisores

### 4.1 Posição e história

- Hoje: montagem na porta ou na coluna A [S49].
- Antes: montagem no para-lama [S49].
- Lado do passageiro foi opcional até os anos 1970 [S49].
- No Japão, retrovisores de para-lama foram exigidos até março de 1983 [S49].
- Rebatimento (fold) existe desde os anos 2000 [S49].
- UNECE R46 trata dos retrovisores que se soltam e dobram ao impacto (swing-away) [S49].
- Retrovisor digital permitido desde 2018 [S49].
- Raio de curvatura convexo: 889–1.651 mm (FMVSS 111, EUA) e 890–1.800 mm (Canadá) [S49].
- Espelho não deve passar de 250 mm da largura do carro, segundo uma tese [S72] (fraca).

### 4.2 Tipos e medidas

| Tipo | Medidas | Fonte (qualidade) |
| --- | --- | --- |
| Haste de porta, de fábrica | classic atual do estúdio 135×88×56 mm; aero 168×94×88 mm (código do estúdio, não de fonte externa). Capsula moderna de fábrica: **sem fonte** | código |
| Para-lama (fender) | base 85×35 mm, alcance 160 mm, vidro 128×72 mm | [S82] (loja, fraca) |
| Bala (bullet) | vidro de 3,5 pol. (89 mm); base 3,75×1 pol. e cubo de 4,5 pol. | [S69] (loja, média) |
| Pescoço de cisne | cabeça de 4 pol. (≈102 mm); braço de 5,5 pol. (≈140 mm) | [S69] |
| Haste de corrida | vidro 110×50 mm; haste de 60 mm; estilo F1 com haste de 30 mm | [S70] (loja, média) |
| Fórmula (F2/F3) | vidro 150×50 mm; haste 95–210 mm | [S70] |
| Alumínio de corrida | vidro 115×45 mm; haste 100 mm | [S70] |
| Adaptador de ângulo | 15° ou 25° | [S80] (fórum, fraca) |
| Caminhão | **sem fonte** | — |
| Pisca integrado, tamanho | **sem fonte** | — |
| Pose dobrada | **sem fonte** (inferência) | — |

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
| Sill-descending, clamshell, telescopic | **não lido** | — | — | — |

As fontes discordam na definição de "diedro" [S47][S48]. Esta onda adota a de [S47].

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

| Era | Característica | Fonte |
| --- | --- | --- |
| 1940s–fim dos 1980s (América do Norte) | madeira e cromo | [S55] |
| 1937 / 1948 / anos 1970 | primeiro painel acolchoado (Chrysler 1937, Tucker 1948); acolchoado comum nos anos 1970 | [S55] |
| 1976–1983 | primeiro painel eletrônico (Aston Martin Lagonda 1976; Cadillac Seville 1978; Renault 11 Electronic 1983) | [S55] |
| Anos 1990 | painel digital abandonado | [S55] |
| 1990s inicial/meio | airbag | [S55] |
| 2007–2010 | LCD/TFT | [S55] |
| 2014 | cockpit virtual (Audi) | [S55] |
| Fim dos 1980s | tela sensível ao toque em CRT (GM) | [S55] |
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
- Detalhes além disso: **sem fonte nesta onda**.

## 7. Lacunas

1. Capôs: alturas e larguras de coifas e abaulados.
2. Retrovisor de fábrica moderno (cápsula), de caminhão, tamanho do pisca, pose dobrada.
3. Rodas turbofan e raio duplo (geometria).
4. Largura da faixa branca do pneu.
5. Portas sill-descending, clamshell, telescopic; ângulos gerais.
6. Dimensões de console e câmbio.
7. Interior de elétricos além do piso plano.
8. Deflector de teto solar.
