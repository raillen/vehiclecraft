# Veredito — Onda 01, iteração 2
Juiz: opus-5.5 (instância nova, subagente juiz) · Data: 2026-12-17 · Commit avaliado: 3d661ec + árvore sem commit (`docs/research/customizacao/`, `docs/README.md`)

Resumo: a iteração 2 corrigiu de verdade quase todos os 23 defeitos. D01, D03 a D23 estão fechados ou viraram lacuna declarada, e a amostra de fontes agora confirma 17 de 21 afirmações. Três problemas impedem passar de 7:

- **Retrovisor de fábrica com largura e altura trocadas no catálogo** (D26). É a entrada do teste de aceite de P01, a onda mais urgente.
- **A base da meta de vinil ainda tem duas leituras erradas.** O CarX Street saiu com 700 camadas, não 500. A discussão do Unbound indica 1.000 hoje e 500 só no lançamento (D24, D25). A meta de 500 continua defensável, mas pelo bake e pelo `editor-vinil.md`, não pela frase "500 é o valor de dois jogos".
- **Dez categorias novas têm meta, mas não têm proposta**: sem critério de aceite, sem onda e, em 4 delas, com a camada errada (D27).

## Portões
| Portão | Resultado | Evidência |
| --- | --- | --- |
| `npm test` / `npm run build` | Não se aplica: onda sem código | PLANO: "Só pesquisa: nenhum código muda". `git status --short docs/`: a onda mexe só em `docs/research/customizacao/` e numa linha de `docs/README.md`. `docs/gauntlet/RETOMADA.md` foi alterado pelo orquestrador, não pela onda. |
| Gates de arquitetura e determinismo, LOD, GLB, capturas | Não se aplica: onda sem código | PLANO › Matriz de capturas |
| Escopo de arquivos da onda | Verde | Pasta só com `.md` e `.json`; nenhuma imagem. `customizacao-externa/` sem alteração. |
| `catalogo.json` válido | Verde | `python3 -m json.tool` passou. Meu script deu 40 categorias, 257 variantes e 291 dimensões: 107 com fonte e 184 hipótese. 39 variantes não têm dimensão, 79 não têm fonte. Não há id duplicado, nem dimensão sem `source` ou `hypothesis`. Tudo bate com o RELATORIO. |
| Toda S# citada está definida | Verde | Meu script: S1–S123 definidas, sem buraco. 110 citadas (contando o `basis` do S80), nenhuma indefinida; as 13 não citadas batem com o README. O único "S124" é a nota "o S124 não existe". |
| Nenhuma afirmação sem evidência no RELATORIO | Verde | As contagens, a lista de fontes e o estado de cada defeito conferem. Ressalva: o RELATORIO diz que D02 está corrigido, mas a correção usa dois valores errados (D24, D25). Isso é defeito do dossiê, não afirmação falsa sobre o que foi feito. |

## Checagem de fontes (21 afirmações, abertas por mim)

Escolhi primeiro as do vinil (D01, D02). Depois, números de tabelas diferentes, sem olhar o resultado antes.

| Fonte | Afirmação no dossiê | O que a fonte diz | Veredito |
| --- | --- | --- | --- |
| S39 (Steam, CarX DRO) | 200 vagas; não cita cópia de camada nem máscara | Só o número 200 ("200 slots for stickers"); fala de agrupar camadas, não de copiar nem de máscara | Confirma (D01 fechado) |
| S87 (GameSpot, Juiced 2) | 50 por carro; 2.000 é o catálogo | A página deu 403. Por busca, a frase do artigo e a StrategyWiki dizem 2.000 para escolher e até 50 no carro | Confirma (por busca; ver D33) |
| S17 (Steam, Unbound) | "Vale 500 … único valor com momento declarado" | O mesmo jogador diz 1.000 ("up to 1000 decals") e, depois, que o limite "was 500 at the release"; outro jogador pergunta se melhorou. Ou seja: 500 no lançamento e 1.000 depois. | **Não confirma a leitura** (D25) |
| S90 (Steam, notas do CarX Street) | Limite de 500 camadas | PTR 1.16.0: "increased to 500"; Update 1.16.0, a versão lançada: "Up to 700 layers" | **Não confirma** (D24) |
| S92 (Onyx) | 5–7, 10–14, 10–20 janelas; −0,012 de Cd de 40 % para 90 % de cobertura; 25 % do arrasto | Exatamente isso | Confirma |
| S118 (NAOEVO) | UE 400–1.200 cd; América do Norte 400–1.500 cd; datas dos países | Exatamente isso | Confirma |
| S110 (Classic Cars Today) | Retangular selado 1975–1983, 200 mm e 165 mm; composto em 1983, Mark VII em 1984 | Exatamente isso | Confirma |
| S111 (autoevolution) | Retangular em 1974; H1 em 1962; xenônio em 1991; LED em 2006 | Exatamente isso | Confirma |
| S120 (Wikipedia, Tail light) | LED em 1993; freio 60–185 / 80–300 cd; neblina 150–300 cd; DRL até 7.000 cd nos EUA; 60–120 pulsos | Exatamente isso | Confirma |
| S64 (Wikipedia, Whitewall) | 1 pol. em 1957; ¾–1 pol. depois de 1962; RWL sem ano; Javelin 1971 só em legenda | Exatamente isso | Confirma (D05 fechado) |
| S95 (Wesdon) | Entrada de 3 pol. com oval de 5,5×3,5 pol. | Confere. A mesma página também tem oval de 6,0×2,5 pol. (razão 2,4) | Confirma (ver D31) |
| S61 (threepiece) | Fórmula do diâmetro; 4 exemplos; arrancada "série 40–60" | Fórmula e exemplos conferem; a faixa 40–60 é tirada dos exemplos, a página não a declara | Confirma |
| S107 (Wikipedia, Sunroof) | Tipos; Pytchley 1925; Targa 1966; Espada 1969; Prius 2010; anúncio de 1927 com 50 %; deflector só no montado por cima | Exatamente isso | Confirma |
| S115 (4WDTalk) | Alumínio 30–40 % mais leve; tipos e materiais | Exatamente isso | Confirma |
| S53 (Occam's Racers) | Saia SCCA 3/12/3 pol.; Limited 10 pol. (hatch 18); Street hatch 14 pol. | Confere (a saia é da SCCA Time Trials, classes Max e Unlimited) | Confirma (D07 fechado) |
| S113 (Parts Nation) | Perfurada, colmeia, barras e arame; onde cada uma é comum | Exatamente isso; sem medidas | Confirma |
| S109 (New Atlas) | Tipos de maçaneta e eras | Confere; "por toque" não está na página, só a trava eletrônica | Confirma |
| S121 (Chevrolet, por busca) | 44,2×15,6 mm e 59,4 pol. | A página deu 403. Por busca: 44,24 × 15,64 mm, 59,4 pol. | Confirma (marcado "resumo de busca") |
| S99 (race-parts, por busca) | Vidro de 115×50 mm | A página deu 403. Por busca, as lojas divergem: 115, 110 ou 108 × 50 mm | Confirma (a divergência está registrada) |
| S56 (Wikipedia, Gear stick) | Packard Touchbutton (1956) | O texto cita PowerFlite e Touchbutton, mas não o ano de 1956 | Confirma em parte (D29) |
| S58 (Wikipedia, Bucket seat) | "Patente de 1923"; "último sedã americano com [banco corrido] foi o Town Car 2011" | 1923 é quando a carroceria foi desenvolvida (Trutz), sem patente. O Town Car 2011 foi o último com banco corrido **de série**; o Impala 2013 ainda o oferecia como opção | Confirma em parte (D29) |

Também conferi a origem do vidro do retrovisor de fábrica [S102]. A página da Amazon não abriu, mas a busca e a página da O'Reilly dão o mesmo número: **4 pol. de altura × 7-1/16 pol. de largura** (102 × 179 mm). O catálogo põe a largura em 95–116 mm e a altura em 171–179 mm, ao contrário (D26).

Resultado: 15 confirmam, 2 confirmam em parte com erro leve, 2 não confirmam (ambos na base do vinil), e o número do retrovisor foi lido trocado. Na iteração 1 foram 6 erros em 18.

## Defeitos do VEREDITO-1, um a um
| ID | Estado | Evidência |
| --- | --- | --- |
| D01 | Fechado | S39 lido; a tabela traz 200 e o "1.000, cópia e máscara" virou lacuna 14 |
| D02 | Fechado em parte | A grandeza agora é uma só, e Juiced 2 entra com 50. Mas Unbound e CarX Street estão errados: ver D24 e D25 |
| D03 | Fechado em parte | As 9 categorias têm meta numérica, e a de lanternas é lacuna com motivo. Mas não têm proposta nem critério de aceite: ver D27 |
| D04, D05, D06, D07 | Fechados | S60 só para construção; S63 com 135 mm; oval e retangular com S93–S95; S53 relido (conferi S92, S64, S95 e S53) |
| D08 | Fechado | S69, S70, S80 e S82 saíram das medidas. As S96–S106 são páginas de produto lidas por resumo de busca, e isso está marcado |
| D09 | Fechado, com regressão | A referência circular saiu, mas a medida que entrou está com largura e altura trocadas (D26) |
| D10 | Fechado | Toda variante sem dimensão está marcada como "linha de base" ou "lacuna" |
| D11 | Fechado em parte | Gaiola, cintos, pedais, costura e instrumentos agora estão no catálogo. Elétrico, forro e instrumentos continuam lacuna declarada |
| D12 | Fechado | P07 reusa `wheels.rimDepth`; código conferido (`wheel-set.ts` l. 268, 0–1, passo 0,05) |
| D13 | Fechado | P12 tem lista de elementos permitidos, limites, DTD desligado, aviso de direitos e teste com fixture maliciosa |
| D14 a D19 | Fechados | Conferidos no texto (S55, S49, S15, 12 tipos de asa, Unbound único, FM2023 como "valor de jogo anterior") |
| D20, D21, D22, D23 | Fechados | Referência à Onda 08 em propostas §5; tentativas registradas em mundo-real §5; linha nova em `docs/README.md`; reconciliação em propostas §5; P09 e P13 com métrica |

## Notas por critério

Renormalização igual à da iteração 1: os 5 critérios próprios do PLANO ficam com 18,4 cada, o 12 com 5 e o 13 com 3. Total: 100.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
| --- | --- | --- | --- | --- |
| P1 | Cobertura | 7 | Bom: 40 categorias; meta para toda categoria exposta; interior ampliado; lacunas declaradas com o que se tentou. Fraco: as linhas de FH4, Crew Motorfest e FM2023 seguem vazias na matriz, e nenhum padrão de interface tem fonte nos 17 jogos. O FH4 era achável: o fórum oficial e as notas do Series 3 dão cerca de 130 rodas no lançamento, mais 41 (D28). | `matriz-jogos.md` §1; minha busca |
| P2 | Profundidade | 7 | Bom: toda variante tem dimensão ou marca declarada; as faces de roda novas têm contagens de S92; rodas, pneus, aerofólios, faróis e luzes têm medidas reais. Fraco: 184 de 291 dimensões (63 %) são hipótese; a anatomia ainda é de 2 a 4 palavras; o vidro de retrovisor de fábrica está com as medidas trocadas (D26). | `catalogo.json` (meu script) |
| P3 | Fontes | 6 | Bom: das 21 afirmações abertas, 15 confirmam e 2 confirmam em parte; "(busca)" e "página lida" estão marcados com honestidade. Fraco: as duas fontes novas da meta de vinil foram lidas errado (D24, D25), e o vidro de S102–S104 foi transcrito trocado (D26). | Tabela "Checagem de fontes" acima |
| P4 | Acionabilidade | 7 | Bom: P01–P13 têm camada, critério mensurável e onda; P12 tem validação na borda e limite medido pelo bake. Fraco: dez categorias com meta não têm proposta, critério nem onda, e 4 têm `ownerLayer` errado (D27); P01 testaria contra limites trocados (D26); a faixa oval de P09 bate com a própria fonte (D31); P01 renomeia valores sem migração (D30). | `propostas.md` §1–§2; `catalogo.json` (`proposal: null`) |
| P5 | Conformidade | 9 | Nenhuma marca em id, rótulo ou anatomia (conferido por script); nenhuma imagem; a maior citação tem 11 palavras. A ressalva da iteração 1 continua: algumas frases entre aspas são traduções apresentadas como texto literal. | Script de marcas; grep de aspas |
| 12 | Engenharia e desempenho | 8 | JSON válido, contagens coerentes entre os 5 arquivos e o RELATORIO, nenhum id duplicado, `existsToday` conferido com `schema.ts` e os módulos (todos os valores existem). Falta um validador versionado do catálogo, e o `ownerLayer` está errado em 4 categorias. | Meu script; `schema.ts` l. 289–445; `lights.ts`, `base.ts`, `wheel-set.ts`, `powertrain.ts`, `seating.ts` |
| 13 | Documentação e retomada | 8 | Indexado em `docs/README.md`; reconciliação com `customizacao-externa/` e `interior.md` escrita; README com "resposta primeiro", lacunas numeradas e método. Ressalvas: a matriz conta MCLA e CarX como "com contagem com fonte", mas a contagem do MCLA é extrapolação e a do CarX é de mod (D32); o README diz "pelo menos 29" lidas por busca e o RELATORIO, 34. | `README.md`, `matriz-jogos.md` "Resposta primeiro" |

Média ponderada: (7 + 7 + 6 + 7 + 9) × 18,4 + 8 × 5 + 8 × 3 = 726,4 / 100 = **7,26** · Teto pior critério: 6 + 1 = **7** · Teto defeitos: grave aberto → **7** · Teto portão: 10 · **Nota final: 7,0**

## Defeitos
| ID | Severidade | Local (preset/vista/estilo/LOD/peça) | Descrição | Evidência |
| --- | --- | --- | --- | --- |
| D26 | Grave | `catalogo.json` › `mirrors` › `classic-box` e `aero-capsule`; mundo-real §4.2; P01 "medidas-guia" e critério (1) | Largura e altura do vidro de fábrica estão trocadas. O catálogo diz largura 95–116 mm e altura 171–179 mm. A fonte diz 4 pol. de altura × 7-1/16 pol. de largura (102 × 179 mm). O critério (1) de P01 testa cada estilo contra a faixa do catálogo. Na Onda 02, que é o pedido urgente 4.1, isso faria um retrovisor alto e estreito. É regressão da correção de D09. **Correção:** trocar os nomes das dimensões (largura 171–179 mm, altura 95–116 mm), conferir S103 e S104 e escrever a orientação em mundo-real §4.2. | Busca: O'Reilly e Amazon (Fit System 90125), "4" tall × 7-1/16" wide" |
| D24 | Médio | `matriz-jogos.md` §4.1 linha 10 e §4.3; `propostas.md` §1 (vinil) e P12; README "Resposta primeiro" | CarX Street = 500 vem do PTR. A nota da versão lançada (Update 1.16.0) diz "Up to 700 layers". Com 700, a frase "500 é o valor de dois jogos" e a mediana do recorte alto (500) deixam de valer. **Correção:** usar 700 com a data e refazer as medianas. | WebFetch de S90 |
| D25 | Médio | `matriz-jogos.md` §4.1 linha 9 e §4.3 (Unbound); `propostas.md` §1 | O dossiê diz que 500 é o "único valor com momento declarado". Na discussão, quem fala em 1.000 diz depois que o limite "was 500 at the release": 500 é o valor antigo, e 1.000 o atual relatado. Com Unbound 1.000 e CarX Street 700, o recorte alto dá mediana 850, não 500. A meta de 500 pode ficar, mas justificada pelo bake e pelo `editor-vinil.md`, não pela mediana. **Correção:** registrar 1.000 (relato atual) e 500 (lançamento); reescrever a justificativa da meta. | WebFetch de S17 |
| D27 | Médio | `propostas.md` §1 (10 linhas novas); `catalogo.json` `proposal: null` em `roof-accessories`, `grilles`, `headlamps`, `taillamps`, `daytime-running-lights`, `paint-finishes`, `door-handles`, `moldings`, `cladding`, `sunroofs` | O PLANO pede que cada item vire proposta com camada e critério de aceite. Essas 10 categorias só têm meta: nenhuma proposta, nenhum critério de aceite, nenhuma onda consumidora. Além disso, `headlamps`, `taillamps` e `daytime-running-lights` estão com `ownerLayer: family`, mas são do módulo `lights.*`; `paint-finishes` também está como `family`, mas é `base.*`. **Correção:** criar uma proposta (ou P14–P16 agrupadas) com camada certa, parâmetros, critério mensurável e onda; corrigir `ownerLayer`. | Meu script sobre `catalogo.json`; `lights.ts` l. 91, 175, 203; `base.ts` l. 108 |
| D28 | Médio | `matriz-jogos.md` §1 linha 7 e §5 item 2; README lacuna 2 | A linha do FH4 continua vazia, com "nenhuma contagem lida". O veredito anterior pedia que fosse preenchida. Uma busca acha contagem de rodas no fórum oficial do Forza (cerca de 130 no lançamento; 172 em 20/11/2018) e nas notas do Series 3 (+41 rodas). É fonte fraca, mas basta para a linha e para a meta de rodas. **Correção:** preencher a linha com essas contagens, marcadas como fórum ou busca. | Minha busca (forums.forza.net "Rims list for FH4"; notas do Series 3) |
| D29 | Leve | mundo-real §6.1 e §6.4 | S58: "patente de 1923" (a fonte fala da carroceria desenvolvida em 1923, não de patente); "último sedã americano com banco corrido" (a fonte diz o último **de série**; o Impala 2013 ainda tinha como opção). S56: o ano de 1956 do Touchbutton não está na página. | WebFetch de S58 e S56 |
| D30 | Leve | `propostas.md` P01 | Os valores atuais são `classic` e `aero` (`schema.ts` l. 430). P01 propõe `classic-box` e `aero-capsule` sem citar migração de receita. P03 e P08 citam a migração deles. | `schema.ts`; `catalogo.json` `existsToday` |
| D31 | Leve | `propostas.md` P09 (3) | A faixa hipotética "oval entre 1,2 e 1,6; retangular ≥ 2,0" contradiz a própria fonte. S95 tem oval de 6,0×2,5 pol. (razão 2,4), que o teste classificaria como retangular. **Correção:** separar os formatos por outra grandeza (raio do canto, por exemplo) ou ajustar as faixas aos exemplos lidos. | WebFetch de S95 |
| D32 | Leve | `matriz-jogos.md` "Resposta primeiro"; README §2 | "8 jogos com contagem com fonte" inclui MCLA, cuja contagem a própria matriz chama de extrapolação de outro jogo, e CarX, que só tem contagem de mod. O número real com fonte do próprio jogo é 6. | `matriz-jogos.md` notas da linha 12; README lacuna 6 |
| D33 | Leve | README S87 | S87 devolve 403 para leitura direta e não está marcado "(busca)", ao contrário do padrão do dossiê. O número está certo, mas a marcação de método não. | WebFetch de S87 (403) |
| D34 | Leve | `catalogo.json` › `grilles` › `honeycomb` (`existsToday: null`) | A grade `mesh` do estúdio já usa a textura `honeycomb-grille` (`contract.ts` l. 166; "grade em colmeia v23" no ESTADO). A variante nova não diz se substitui, deriva ou convive com `mesh`. É o mesmo padrão do antigo D12. | `src/model/assets/contract.ts` l. 107 e 166 |

Contagem: bloqueante 0 · grave 1 · médio 4 · leve 6.

## O que procurei e não encontrei
- JSON inválido, id duplicado, dimensão sem `source` nem `hypothesis`, dimensão com as duas ao mesmo tempo: nenhum (script).
- `[S#]` citado sem definição, ou S# do catálogo sem definição: nenhum.
- Fonte do tipo `code` no catálogo: nenhuma.
- `existsToday` com valor que não existe no código: nenhum. Conferi as 40 categorias contra `schema.ts` e os módulos.
- Marca em id, rótulo ou anatomia do catálogo (grep de 32 marcas): nenhuma.
- Citação literal com 15 palavras ou mais: nenhuma (a maior tem 11).
- Imagem ou binário no dossiê, ou edição em `customizacao-externa/`: nenhum.
- Proposta P01–P13 sem camada, sem critério ou sem onda: nenhuma. O problema está nas categorias que ficaram sem proposta (D27).
- Afirmação do RELATORIO desmentida pelos arquivos: nenhuma.

## Pedidos do mantenedor: atendidos / faltando
| Pedido | Estado | Observação |
| --- | --- | --- |
| 3 (portas e aberturas futuras) | Atendido | P11: 8 tipos mais 2 extras, eixos de S47; tentativas de soleira, concha e telescópica registradas |
| 4 (interior profundo) | Atendido em parte | Gaiola, cintos, pedais, costura e instrumentos entraram. O elétrico além do piso plano continua lacuna declarada |
| 4.1 (retrovisores) | Atendido em parte | 8 estilos com medidas de produto. O vidro de fábrica está trocado (D26), e P01 renomeia sem migração (D30) |
| 5 (pesquisa mais aprofundada) | Atendido em parte | 40 categorias e 21 fontes conferidas. FH4 vazio (D28); 63 % das dimensões são hipótese |
| 6 (capô, saias, para-choques, aerofólios, rodas, pneus, vinil e pintura com PNG/SVG) | Atendido em parte | Validação de importação feita. A base numérica do vinil tem dois erros (D24, D25); o acabamento de pintura tem meta, mas não tem proposta (D27) |

## Regressões em relação ao veredito anterior
- **D26:** ao tirar a medida circular de D09, entrou uma medida externa com largura e altura trocadas.
- **D24:** a fonte nova S90, trazida para sustentar a meta de 500, diz 700 na versão lançada.
- Fora isso, nenhum defeito fechado voltou. A nota sobe de 5,0 para 7,0.

## Para chegar a 10
1. Trocar largura e altura do vidro de fábrica em `mirrors` (`classic-box`, `aero-capsule`), conferir S103 e S104 e escrever a orientação em mundo-real §4.2 e em P01 (D26).
2. CarX Street com 700 (versão lançada) e Unbound com 1.000 atual e 500 no lançamento; recalcular as três medianas; justificar a meta de 500 pelo bake e pelo `editor-vinil.md`, não pela mediana (D24, D25).
3. Criar propostas com camada certa, parâmetros, critério de aceite mensurável e onda para grade, faróis, lanternas, luz diurna, acabamento de pintura, maçanetas, frisos, proteções, teto solar e acessórios de teto; corrigir `ownerLayer` de `headlamps`, `taillamps`, `daytime-running-lights` (`lights.*`) e `paint-finishes` (`base.*`) (D27).
4. Preencher a linha do FH4 com as contagens de rodas do fórum oficial e das notas do Series 3, marcadas como fonte fraca; tentar o mesmo para a Crew Motorfest (D28).
5. Corrigir S58 (1923 e banco corrido de série) e S56 (ano do Touchbutton) (D29).
6. Pôr a migração `classic` → `classic-box` e `aero` → `aero-capsule` em P01 (D30).
7. Ajustar o critério de silhueta de P09 aos exemplos lidos (oval de 6,0×2,5 pol.) (D31).
8. Corrigir "8 jogos com contagem com fonte" para 6, ou explicar o critério (D32); marcar S87 como "(busca)" (D33).
9. Dizer em `grilles` como `honeycomb` se relaciona com a `mesh` atual, que já usa textura de colmeia (D34).
10. Reduzir a fração de hipótese nas categorias de maior impacto (retrovisores de fábrica, capôs, para-choques) com pelo menos uma medida de página lida por variante, ou declarar por que não dá.
11. Opcional, de alto valor: um validador versionado do `catalogo.json`, que confira chaves, unidades, `[S#]` definidos, `existsToday` contra o schema e `ownerLayer` contra o dono real do parâmetro.

## Validações humanas pendentes
- Várias páginas devolveram 403 ao juiz e foram conferidas só por busca: S87 (GameSpot), S99 (race-parts), S102 (Amazon) e S121 (Chevrolet). S62 (4wheelparts) devolveu 405 e não foi conferida.
- O mantenedor decide a meta de vinil (500 por carro): a mediana dos jogos com 200 camadas ou mais sobe para 850 quando os dados são corrigidos.
