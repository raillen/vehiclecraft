# Veredito — Onda 01, iteração 1
Juiz: opus-5.5 (subagente juiz) · Data: 2026-12-16 · Commit avaliado: 8d6ec03 + árvore sem commit (`docs/research/customizacao/`)

Resumo: o dossiê é organizado, honesto sobre lacunas e tem a estrutura certa (17 jogos, 26 categorias, 165 variantes, 13 propostas com camada e aceite). Mas a amostra de fontes achou **atribuições erradas em 6 de 18 fontes lidas**, e uma delas sustenta a meta principal (vinil 1.000 camadas). Faltam metas para várias categorias que o estúdio já expõe. A profundidade é rasa em quase metade do catálogo.

## Portões
| Portão | Resultado | Evidência |
| --- | --- | --- |
| `npm test` / `npm run build` | Não se aplica: onda sem código | PLANO: "Só pesquisa: nenhum código muda" |
| Gates de arquitetura e determinismo | Não se aplica: onda sem código | — |
| Orçamento de LOD, exportação GLB, round-trip | Não se aplica: onda sem código | — |
| Capturas sem erro no console | Não se aplica: onda sem código (PLANO › Matriz de capturas) | — |
| Normas do AGENTS.md no código | Não se aplica: onda sem código | — |
| Escopo de arquivos da onda | Verde | `git status --short`: a onda declara só `docs/research/customizacao/` (5 arquivos, todos `??`). As mudanças em `src/model/modules/powertrain.ts` e `wheel-set.ts` são de outras frentes (física pausada, v8 do wheel-set) e não são atribuídas a esta onda. |
| Nenhuma afirmação sem evidência no RELATORIO | Verde | Conferi: JSON válido (`python3 -m json.tool`), 26 categorias e 165 variantes (contadas por script), 86 fontes definidas, todo `[S#]` citado está definido (o único "S87" é a nota "o S87 não existe"), pasta só com `.md` e `.json`. |
| Sem regressão nas sentinelas | Não se aplica: onda sem código | — |

## Checagem de fontes (amostra de 18 lidas, mais 3 inacessíveis)

Escolhi as que sustentam metas e números. Resultado: 10 confirmam, 2 confirmam com ressalva, 6 não dizem o que o texto afirma (total ou parcialmente).

| Fonte | Afirmação no dossiê | O que a fonte diz | Veredito |
| --- | --- | --- | --- |
| S42 (Bandai Namco 3DX) | 26 rodas, 3 aero, 3 asas, 1 retrovisor, 3 neon, 7 adesivos | Exatamente isso | Confirma |
| S43 (Bandai Namco 3DX+) | 32 rodas, 12 neon, 9 adesivos | Exatamente isso | Confirma |
| S25 (GT7 oficial; o host `us.` falha no certificado, li em `www.`) | 130+ rodas, 650 peças aero | "more than 130 wheel designs, 650 aerodynamic parts" | Confirma |
| S3 (NFS Modder's Corner) | 28 capôs, 31 kits, 4 kits largos, 30 para-choques/saias | Exatamente isso | Confirma |
| S4 (Miraheze, kits MW) | kit = 4 peças; 20/8/4 carros com 5/4/2 desenhos | Exatamente isso | Confirma |
| S15 (Miraheze, Heat) | 80 decalques por seção, 9 seções, 21 categorias, HSL 0–100, 8/5/3; "Interior: não tem" | Tudo confere, **menos** "não tem interior": a página só não menciona | Confirma com ressalva (D16) |
| S36 (guia Crew Motorfest) | 1.000 camadas | "supports up to 1,000 layers" | Confirma |
| S29 (GameSpot Juiced 2; 403 direto, conferido por busca: GameSpot first look, StrategyWiki, FAQ GameFAQs) | "mais de 2.000 decalques; até 50 ao mesmo tempo" | Confere | Confirma (mas ver D02: a mediana usa 2.000, que é o acervo, não o limite) |
| S61 (threepiece.us) | fórmula do diâmetro e 4 exemplos | Exatamente isso | Confirma |
| S47 (Wikipedia, portas) | tipos, eixos de tesoura e borboleta, exemplos | Confere; Lykan aparece como "suicide swan doors" | Confirma |
| S77 (Fanatec, parte F1) | F1 350–400 / 300–320 / 280–300 mm | Exatamente isso | Confirma |
| S72 (tese Chalmers; extraí o texto do PDF) | retrovisor ≤ 250 mm além da largura | Confere, com a condição "borda inferior a menos de 2 m do chão" | Confirma |
| S49 (Wikipedia, Wing mirror) | Japão até 03/1983, passageiro opcional até os 70, R46 swing-away, raios FMVSS/Canadá, dobra desde os 2000, digital "permitido desde 2018" | Tudo confere, mas a fonte diz digital **introduzido** em 2018, não permitido | Confirma com ressalva (D15) |
| S39 (Steam, CarX) | "CarX 2: 1.000 camadas; copiar camada e máscara" | A página é do **CarX Drift Racing Online**, fala em **200** slots de adesivo, e não cita copiar camada nem máscara | **Não confirma** (D01) |
| S60 (Calchrome) | malha, multirraios, raio dividido, rally; "as categorias [de face] vêm de [S60]" (P07) | A página só classifica **construção** (1, 2, 3 peças, aço). Nenhum desenho de face | **Não confirma** (D04) |
| S63 (Santa Ana Wheel) | exemplo 0,45 × 225 = 101,25 mm; RWL/BSW/OWL são só estética | O exemplo da página é 60 % de 225 = 135 mm; RWL/BSW/OWL não aparecem | **Não confirma** (D05) |
| S54 (getgridready) | 6 formatos: reto, diagonal 15–30°, borda enrolada, parede dupla, **oval, retangular** | Os 4 primeiros e os pares entrada → saída conferem. Oval e retangular **não aparecem** | **Não confirma em parte** (D06) |
| S53 (Occam's Racers) | lábio 3″, splitter 5″, canards, difusor, saia: conferem. "Asa até 3 pol. acima do teto na Enthusiast" | Na Enthusiast a asa vai **até a altura do teto**; só chapas e pescoço de cisne podem subir 3″ | **Não confirma em parte** (D07) |
| S55 (Wikipedia, Dashboard) | primeiro painel acolchoado: Chrysler 1937 e Tucker 1948 | Chrysler 1937 tinha painel plano "de segurança", não acolchoado; o resto confere | **Não confirma em parte** (D14) |
| S22 (fórum Forza) | FM2023: 3.000/1.000/12.000 | O link agora redireciona para `forza.net/forums`. Por busca, os números são da página oficial do FH3 e de relatos do FM7; nada confirma o FM2023 | Inconclusivo (D19) |
| S30 (Giant Bomb), S11 (Fandom), S70 (Demon Tweeks) | — | 403 / 402 / 403 | Não verificável |

Observação: S69, S70, S80 e S82 apontam para a **página inicial** da loja ou do fórum (`jegs.com`, `demon-tweeks.com`, `miata.net`, `ebay.com`). Nenhuma medida de retrovisor delas pode ser conferida (D08).

## Contagens "hoje" conferidas no código

| Categoria | Dossiê | Código | Resultado |
| --- | --- | --- | --- |
| Rodas | 10 | `wheels.rimStyle`: 10 | Confere |
| Para-choques | 5 compartilhados | `car.bumperStyle`: 5 | Confere |
| Saias | 4 | `car.sideSkirtStyle`: 4 | Confere |
| Capôs | 5 | `car.hoodStyle`: 5 | Confere |
| Aerofólios | 6 | `car.spoiler`: 6 | Confere |
| Retrovisores | 2 | `car.mirrorStyle`: 2 | Confere |
| Kit largo | 0 tipos, 1 slider | `car.archFlareMeters` | Confere (não cita `car.fenderStyle` nem `car.cladding`, que são vizinhos) |
| Ponteiras | 5 layouts | `powertrain.exhaustLayout`: 5 + diâmetro | Confere |
| Pneus | 4 bandas + faixa branca | `wheels.treadPattern`: 4; `wheels.whitewall` bool | Confere |
| Bancos | 3 | `seating.frontStyle`: 3 | Confere |
| Painéis | 0 escolhíveis, por era | `car.era` (5) dirige o painel | Confere |
| Vinil | 1 enum | `base.wrapPattern`: 7 valores | Confere |
| Perfil de face da roda | `existsToday: null` | **`wheels.rimDepth`** (0–1, "0 = face plana, 1 = muito côncavo") já existe | **Errado** (D12) |

## Notas por critério

Renormalização: os 5 critérios próprios substituem os critérios 1 a 11 (soma 92) com pesos iguais, 92/5 = 18,4 cada; o 12 fica com 5 e o 13 com 3. Total 100.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
| --- | --- | --- | --- | --- |
| P1 | Cobertura | 6 | 17 linhas na matriz e todas as categorias do BACKLOG têm seção. Mas FH4 tem linha vazia; FH5, Crew e TXR quase vazias; padrões de interface zerados nos 17 jogos; recursos de vinil esparsos. Metas ausentes para grade, faróis/lanternas/DRL, acabamento de pintura, maçanetas, frisos, proteções, teto solar e acessórios de teto (D03). Interior mais estreito que o pedido 4 (D24). Lacunas declaradas, mas muitas. | `matriz-jogos.md` §1, §3, §5; `propostas.md` §1; `schema.ts` (grade, maçanetas, frisos, teto), `lights.ts`, `base.ts` |
| P2 | Profundidade | 5 | Bom em limites de aero, pneus, volantes e retrovisores de corrida. Mas 77 de 165 variantes não têm nenhuma dimensão ou proporção; as 16 faces de roda novas são só nomes; a anatomia tem 2 a 4 palavras; 39 variantes não têm fonte nenhuma. Retrovisor de fábrica usa as medidas do próprio código (D09). | `catalogo.json` (contagem por script) |
| P3 | Fontes | 4 | Lista numerada com qualidade e marcação "(busca)" honesta. Mas 6 de 18 fontes lidas não dizem o que o texto afirma, inclusive a que sustenta a meta principal (D01, D02). Fontes de retrovisor são páginas iniciais (D08). | Tabela "Checagem de fontes" acima |
| P4 | Acionabilidade | 6 | As 13 propostas têm camada ADR-01, parâmetros, critério de aceite e onda consumidora; a ordem e os riscos estão escritos. Mas a meta de vinil não se sustenta (D02); faltam metas de categorias expostas (D03); P07 duplica um parâmetro existente (D12); P12 não trata a validação de SVG/PNG na borda (D13); P05 tem critério baseado em leitura errada (D07); alguns critérios não são mensuráveis (D23). | `propostas.md` §1–§2 |
| P5 | Conformidade | 9 | Ids e rótulos do catálogo genéricos (nenhuma marca no JSON, conferido por grep); nenhuma imagem; citações literais com no máximo 11 palavras. Ressalva leve: algumas "citações" entre aspas são traduções de fontes em inglês apresentadas como texto literal. | `catalogo.json`; grep de aspas em `*.md` |
| 12 | Engenharia e desempenho | 8 | JSON válido; ids kebab-case únicos por categoria; toda dimensão tem `source` ou `hypothesis`. Falta um esquema formal ou script que valide o catálogo, e há o `existsToday` errado de D12. | Script de validação desta revisão |
| 13 | Documentação e retomada | 7 | O README tem "resposta primeiro", como ler, legenda e lacunas; o RELATORIO é factual. Mas há incoerências entre arquivos (D17, D18), o dossiê não se reconcilia com `customizacao-externa/` (limites de vinil, `mirrorAttach` × `mirrorMount`) e não está indexado em nenhum índice de docs (D22). | `README.md`, `propostas.md`, `matriz-jogos.md`, `customizacao-externa/editor-vinil.md` |

Média ponderada: (6 + 5 + 4 + 6 + 9) × 18,4 + 8 × 5 + 7 × 3 = 613 / 100 = **6,13** · Teto pior critério: 4 + 1 = **5** · Teto defeitos: grave aberto → **7** · Teto portão: 10 (sem portão aplicável falho) · **Nota final: 5,0**

## Defeitos
| ID | Severidade | Local (preset/vista/estilo/LOD/peça) | Descrição | Evidência |
| --- | --- | --- | --- | --- |
| D01 | Grave | `matriz-jogos.md` §4 linha 15; `propostas.md` P12 e meta de vinil | S39 é atribuída a "CarX 2: 1.000 camadas, copiar camada e máscara". A página é do CarX Drift Racing Online e fala em 200 slots, sem copiar camada nem máscara. O valor entra na mediana da meta principal e na lista de recursos com fonte. | WebFetch de S39 |
| D02 | Grave | `propostas.md` §1 (Vinil: camadas = 1.000); README "meta de maior ganho" | A mediana mistura grandezas: Juiced 2 entra com 2.000 (tamanho do acervo), mas o limite no carro é 50; Unbound é 1.000 na matriz e 500 nas propostas; FH3 entra no lugar do FH4; GT Sport no lugar do GT7; limites por zona (3.000) com totais. Corrigindo Juiced (50) e CarX (200), a mediana cai para 500. A meta de 1.000 não se sustenta, e a pesquisa anterior recomendava começar com 80–100 por zona e 500 no total, subindo só com medida de bake. | `matriz-jogos.md` §4; `propostas.md` §1; `customizacao-externa/editor-vinil.md` l. 34 |
| D03 | Grave | `propostas.md` §1 | A meta do PLANO "meta numérica para cada categoria de peça que o estúdio expõe ou vai expor" não foi cumprida e a falta não foi declarada: sem meta para grade (6 hoje; pedido 1), faróis, lanternas e DRL (`lights.*`), acabamento de pintura (`base.paintFinish`, 7; pedido 6 pede "pinturas"), maçanetas, frisos, proteções, teto solar e acessórios de teto (BACKLOG Onda 04). O catálogo tem `roof-accessories` com 1 variante e nenhuma meta. | `schema.ts` l. 289, 345, 359, 387, 439; `lights.ts`; `base.ts` l. 108 |
| D04 | Médio | `mundo-real.md` §2.3; `propostas.md` P07 | S60 não lista desenhos de face (malha, multirraios, raio dividido, rally); só construção. A frase "as categorias vêm de [S60]" não tem apoio. | WebFetch de S60 |
| D05 | Médio | `mundo-real.md` §3; `propostas.md` P08 | S63 não traz o exemplo 225/45 = 101,25 mm (traz 60 % = 135 mm) nem diz que RWL/BSW/OWL são só estética. | WebFetch de S63 |
| D06 | Médio | `propostas.md` §1 (Ponteiras) e P09; `catalogo.json` `exhaust-tip-shapes` | S54 não cita ponteira oval nem retangular; 2 dos 6 formatos da meta ficam sem fonte e deveriam ser hipótese. | WebFetch de S54 |
| D07 | Médio | `mundo-real.md` §1.4; `propostas.md` P05 critério (2) | Leitura errada de S53: na classe Enthusiast a asa vai até a altura do teto; só chapas laterais e pescoço de cisne sobem até 3″. O critério "asa ≤ 76 mm acima do teto" parte dessa leitura. | WebFetch de S53 |
| D08 | Médio | `mundo-real.md` §4.2; `catalogo.json` `mirrors`; P01 "medidas-guia" | As medidas de retrovisor citam S69, S70, S80 e S82, que são páginas iniciais de loja ou fórum. Não dá para conferir. A pesquisa anterior já avisava "conferir o anúncio antes de citar", e a onda devia completá-la. | README §4.2; `customizacao-externa/retrovisores.md` §Fontes |
| D09 | Médio | `catalogo.json` `mirrors` (`classic-box`, `aero-capsule`); pedido 4.1 | As duas variantes de fábrica usam as medidas do código atual, justamente os retrovisores que o mantenedor diz parecerem de brinquedo. É referência circular para a Onda 02 (urgente). A cápsula moderna é lacuna declarada, mas o catálogo a preenche com `code` em vez de deixar vazia. | `catalogo.json`; PEDIDOS item 4.1 |
| D10 | Médio | `catalogo.json` (geral) | 77 de 165 variantes sem nenhuma dimensão ou proporção; 39 sem fonte nenhuma; as 16 faces de roda novas são definidas só pelo nome. O critério Profundidade pede forma, partes e medidas ou proporções implementáveis. | Script de contagem desta revisão |
| D11 | Médio | `propostas.md` P10; pedido 4 | O interior cobre bancos, painéis, volantes, câmbios e consoles, mas não gaiola de proteção, pedais, forros e costuras, cintos como peça, instrumentos extras (MCLA tem "medidores"), nem o lado elétrico além do piso plano (tela central, porta-objetos no lugar do túnel). O pedido 4 diz "tudo o que puder personalizar na parte de dentro". | `mundo-real.md` §6; PEDIDOS item 4 |
| D12 | Médio | `propostas.md` P07 (`wheels.faceProfile`); `catalogo.json` `wheel-face-profiles` | Propõe enum de concavidade com `existsToday: null`, mas `wheels.rimDepth` (slider 0–1 de concavidade) já existe. A proposta não diz se substitui, deriva ou convive com ele. | `src/model/modules/wheel-set.ts` l. 268 |
| D13 | Médio | `propostas.md` P12 | Importar SVG/PNG é entrada externa, mas o critério de aceite não exige validação na borda (lista permitida de elementos, limite de bytes e de dimensão, texto como curva), exigida pelo AGENTS.md e já desenhada em `customizacao-externa/editor-vinil.md`. É regressão em relação à pesquisa anterior. | AGENTS.md › Normas; `editor-vinil.md` l. 9–10, 39–50 |
| D14 | Leve | `mundo-real.md` §6.2 | S55: o Chrysler 1937 tinha painel plano de segurança, não acolchoado; o Renault 11 foi o primeiro hatch europeu com painel digital, não o primeiro eletrônico. | WebFetch de S55 |
| D15 | Leve | `mundo-real.md` §4.1 | S49 diz que o retrovisor digital foi introduzido em 2018, não "permitido". | WebFetch de S49 |
| D16 | Leve | `matriz-jogos.md` §1 linha 5 | "Interior: não tem [S15]": a fonte só não menciona interior. | WebFetch de S15 |
| D17 | Leve | `propostas.md` §1 (Aerofólios) | Diz "13 tipos" e lista 12. | `propostas.md` |
| D18 | Leve | `matriz-jogos.md` §4 × `propostas.md` §1 | Unbound é 1.000 na mediana da matriz e 500 na das propostas. | Os dois arquivos |
| D19 | Leve | `matriz-jogos.md` §4 linha 9; P12 | Os limites por zona atribuídos ao FM2023 (S22) só se confirmam para o FH3 (página oficial) e para relatos do FM7; o link de S22 agora redireciona. Deveria estar marcado como "valor de jogo anterior". | WebSearch |
| D20 | Leve | Dossiê inteiro; PLANO › Pedidos (item 5) | O PLANO pede a parte visual do motor como referência cruzada à Onda 08; o dossiê não a menciona. | grep "motor" / "Onda 08" |
| D21 | Leve | `mundo-real.md` §5 | Porta que desce na soleira está listada no BACKLOG, mas ficou como "não lido", sem dizer o que se tentou. | BACKLOG › Onda 01 |
| D22 | Leve | Documentação | O dossiê não está indexado em nenhum índice de docs e não se reconcilia com `customizacao-externa/` (nomes `mirrorAttach`/`mirrorGlassWidthMm` × `mirrorMount`/`mirrorFold`; limites de vinil). Um modelo novo encontra duas recomendações divergentes. | `customizacao-externa/retrovisores.md`; `editor-vinil.md` |
| D23 | Leve | `propostas.md` P09 (3), P13 | Critérios não mensuráveis: "teste de silhueta distinta" sem métrica; "transição ≤ 600 ms (hipótese)". | `propostas.md` |

Contagem: bloqueante 0 · grave 3 · médio 10 · leve 10.

## O que procurei e não encontrei
- Marca de peça ou fabricante em ids e rótulos do `catalogo.json` (grep de ~45 marcas): nenhuma.
- Imagens ou binários na pasta: nenhum.
- Citações literais com 15 palavras ou mais: nenhuma (a maior tem 11).
- `[S#]` citado sem definição: nenhum.
- Dimensão sem `source` nem `hypothesis` no catálogo: nenhuma.
- Proposta sem camada, sem critério de aceite ou sem onda consumidora: nenhuma (P01–P13 têm as três).
- Contagem "hoje" errada nas metas: nenhuma (o único erro de estado é o `existsToday` de D12).
- Alteração da onda fora de `docs/research/customizacao/`: nenhuma atribuível.

## Pedidos do mantenedor: atendidos / faltando
| Pedido | Estado | Observação |
| --- | --- | --- |
| 3 (portas e aberturas futuras) | Atendido | P11 com 8 tipos + 2 extras e eixos com fonte; asa para cima e deslizante cobertas. Ângulos só como hipótese; porta na soleira em lacuna (D21). |
| 4 (interior profundo) | Atendido em parte | Bancos, volantes, painéis, câmbios e consoles têm meta. Faltam gaiola, pedais, forros e o lado elétrico (D11). |
| 4.1 (retrovisores) | Atendido em parte | P01 com 8 estilos e meta. As medidas de fábrica vêm do próprio código (D09) e as de corrida de páginas iniciais (D08). |
| 5 (pesquisa mais aprofundada) | Atendido em parte | Amplitude boa, profundidade rasa (D10), referência cruzada do motor ausente (D20). |
| 6 (capô, saias, para-choques, aerofólios, rodas, pneus, vinil e pintura com PNG/SVG deslocáveis) | Atendido em parte | Peças e vinil cobertos. A meta de vinil não se sustenta (D01, D02); pintura (acabamentos) sem meta (D03); importação sem validação (D13). |

## Regressões em relação ao veredito anterior
Não se aplica: primeira iteração. Em relação à pesquisa anterior (`customizacao-externa/`), P12 perdeu o desenho de segurança da importação de SVG/PNG e a recomendação de limite medido pelo bake (D02, D13).

## Para chegar a 10
1. Corrigir S39 e refazer a mediana de vinil com uma só grandeza (limite de camadas no carro): Juiced 2 = 50, CarX DRO = 200, Unbound com um só valor, FH4 e GT7 como lacuna ou com fonte própria. Rever a meta (provavelmente 500 no total, com limite por zona) e conciliar com `editor-vinil.md`.
2. Definir meta numérica, com justificativa, para grade, faróis, lanternas, DRL, acabamento de pintura, maçanetas, frisos, proteções, teto solar e acessórios de teto, ou declarar cada uma como fora de escopo com motivo.
3. Trocar as atribuições erradas: S60 (faces de roda), S63 (exemplo e RWL), S54 (oval e retangular viram hipótese ou ganham fonte), S53 (altura da asa na Enthusiast), S55 (Chrysler 1937), S49 (digital), S15 (interior).
4. Substituir S69, S70, S80 e S82 por URLs de produto específicas, ou rebaixar as medidas a hipótese.
5. Achar referência real para o retrovisor de fábrica moderno (cápsula) e para o de época; tirar as medidas do código como "referência" do catálogo.
6. Dar dimensões ou proporções (mesmo como hipótese explícita) às 77 variantes sem dimensão, começando pelas 16 faces de roda novas: número de raios, largura relativa do raio, profundidade, janelas.
7. Explicar em P07 a relação de `wheels.faceProfile` com `wheels.rimDepth` e corrigir o `existsToday`.
8. Pôr em P12 o critério de validação na borda para SVG/PNG (lista permitida, limites de bytes e dimensão, texto como curva) e o limite medido pelo bake.
9. Ampliar o interior: gaiola, pedais, forros e costuras, cintos, instrumentos extras e as diferenças do elétrico além do piso plano, com fonte ou como hipótese marcada.
10. Preencher a linha do FH4 e reforçar FH5, Crew e TXR; tentar fontes primárias (manual, notas oficiais, vídeos oficiais) para os padrões de interface e registrar o que foi tentado.
11. Acrescentar a referência cruzada do motor (Onda 08) e tentar fonte para a porta na soleira.
12. Corrigir as incoerências (13 × 12 tipos de aerofólio; Unbound 500 × 1.000), marcar o FM2023 como valor do FH3/FM7, tornar mensuráveis os critérios de P09 e P13, indexar o dossiê e reconciliá-lo com `customizacao-externa/`.
13. Opcional, mas de alto valor: um script ou esquema que valide o `catalogo.json` (chaves, unidades, fontes definidas).

## Validações humanas pendentes
- S30 (Giant Bomb), S11 (Fandom) e S70 (Demon Tweeks) devolveram 402/403 ao juiz; não foi possível conferir.
- O mantenedor decide se a meta de vinil deve seguir os jogos (mediana) ou o custo de bake medido.
