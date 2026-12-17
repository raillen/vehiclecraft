# Relatório — Onda 01, iteração 2

Data: 17/12/2026. Autor: pesquisador (subagente Sonnet 5.5). Só fatos, sem avaliação. Base: `VEREDITO-1.md` (nota 5,0), defeitos D01 a D23.

## O que mudou

Arquivos em `docs/research/customizacao/` foram reescritos ou editados. Fora da pasta mudaram só duas coisas: uma linha no índice `docs/README.md` (D22) e este relatório. `docs/research/customizacao-externa/` não foi editado. Não houve alteração de código, imagem baixada nem commit.

| Arquivo | Linhas (iteração 1 → 2) | Conteúdo |
| --- | --- | --- |
| `docs/research/customizacao/README.md` | 210 → 263 | Resposta primeiro, legenda, contagens, lacunas (29 itens), fontes S1–S123 |
| `docs/research/customizacao/matriz-jogos.md` | 142 → 180 | Matriz 17 jogos; limite de vinil por carro (12 jogos); decisões D01/D02/D18/D19; reconciliação com `editor-vinil.md` |
| `docs/research/customizacao/mundo-real.md` | 293 → 426 | Medidas por categoria, lacunas do interior, tentativas de portas especiais, lacunas (10 itens) |
| `docs/research/customizacao/catalogo.json` | 493 → 755 | 40 categorias, 257 variantes, 291 dimensões |
| `docs/research/customizacao/propostas.md` | 171 → 207 | Metas (hoje → meta), P01–P13 com critérios mensuráveis, reconciliação |
| `docs/README.md` | +1 linha | Linha do dossiê no índice |

## Números declarados pelo pesquisador

- **Jogos:** 17 na matriz. 12 com limite de camadas de vinil por carro, com fonte.
- **Catálogo:** 40 categorias (iteração 1: 26), 257 variantes (165), 291 dimensões.
  - 107 dimensões com fonte e 184 marcadas `hypothesis: true`.
  - 39 variantes sem dimensão: 17 "linha de base" e 22 "lacuna" (iteração 1: 77 sem dimensão e sem marca).
  - 79 variantes sem fonte, todas marcadas hipótese ou lacuna.
- **Fontes:** 123 numeradas (S1–S123); 110 citadas; 13 não citadas (S2, S9, S12, S13, S20, S24, S34, S35, S37, S69, S70, S82, S84).
  - Correção: a iteração 1 dizia 77 citadas e 9 não citadas. A contagem estava errada.
  - O README diz "pelo menos 29" fontes lidas só por resumo de busca. Uma contagem das linhas do README que citam busca ou bloqueio (402/403/404) dá 34: S2, S5, S6, S9, S11, S21, S28, S30, S32, S71, S73, S86, S88–S91, S93, S96–S106, S108, S112, S116, S121–S123. Estão marcadas "(busca)" ou com a nota de bloqueio. S11 e S30 não foram relidas nesta iteração.
- **Metas (hoje → meta)** — categorias novas desta iteração em negrito:

  | Categoria | Hoje | Meta |
  | --- | --- | --- |
  | Rodas | 10 | 26 |
  | Para-choque dianteiro / traseiro | 5 / 0 separado | 8 / 8 |
  | Saias | 4 | 6 |
  | Capôs | 5 | 12 |
  | Aerofólios | 6 | 12 |
  | Para-lamas e kit largo | 0 tipos | 4 |
  | Retrovisores | 2 | 8 |
  | Ponteiras | 5 layouts, 1 formato | 5 layouts + 6 formatos |
  | Pneus | 4 bandas | 6 bandas + 3 flancos |
  | Bancos / volantes / painéis | 3 / 0 / 0 | 6 / 6 / 6 |
  | Consoles / câmbios | 0 | 3 / 6 |
  | Portas | 0 | 8 |
  | **Grade frontal** | 6 | 8 (hipótese) |
  | **Faróis** | 6 | 8 (hipótese) |
  | **Lanternas** | 12 | 12, lacuna declarada |
  | **Luz diurna (DRL)** | 6 | 8 (hipótese) |
  | **Acabamento de pintura** | 7 | 8 (oitavo é hipótese) |
  | **Maçanetas** | 2 | 6 (hipótese) |
  | **Frisos laterais** | 5 | 7 (hipótese) |
  | **Proteções (cladding)** | 3 | 5 (hipótese) |
  | **Teto solar** | 3 | 6 (hipótese) |
  | **Acessórios de teto** | 1 | 6 (hipótese) |
  | Vinil, camadas | 1 enum | **500 por carro e 80–100 por zona** (iteração 1: 1.000) |
  | Vinil, recursos | 0 | 8 |

## Defeito por defeito

| Defeito | O que mudou | Arquivos | Estado |
| --- | --- | --- | --- |
| D01 (grave) CarX com 1.000 camadas, copiar camada e máscara atribuídos a S39 | S39 é a discussão do CarX Drift Racing Online (app 635260) e cita 200 vagas de adesivo. Nada de 1.000, cópia de camada ou máscara. Esses três itens saíram da tabela e viraram lacuna sem fonte (um resumo de busca falou de um segundo CarX, sem página guardada). | `matriz-jogos.md` §4, §5; `propostas.md` §1 e P12; `README.md` linha S39 e lacuna 14 | Corrigido |
| D02 (grave) Mediana de vinil misturava grandezas | Uma só grandeza: limite de camadas por carro. Saíram da mediana FH3, FH5, FM2023 (limite por zona ou peça), Heat (por seção) e MCLA (zonas). 12 jogos na tabela: MW2005 1, 3DX 7, 3DX+ 9, Carbon 20, ProStreet 20, Juiced 2 **50**, CarX Drift Racing Online 200, NFS 2015 300, Unbound **500**, CarX Street 500, GT Sport 1.000, Crew Motorfest 1.000. Medianas recalculadas: 125 (todos), 250 (sem 3DX e 3DX+), 500 (editores com 200 camadas ou mais). Meta: 500 por carro e 80–100 por zona. | `matriz-jogos.md` §4.1–4.3; `propostas.md` §1; `README.md` | Corrigido |
| D02 (parte Juiced 2) | "Mais de 2.000" é o tamanho do catálogo de decalques, não limite. O limite é 50 por carro [S87]. | `matriz-jogos.md` §4.3 | Corrigido |
| D02 (parte Unbound) e D18 | Vale 500. A discussão [S17] traz 500 "no lançamento"; 1.000 é relato de jogador no mesmo tópico. CarX Street confirma a ordem de 500 [S90]. Nenhum dos dois valores é fonte oficial, por isso a tabela traz a sensibilidade (125, 250 e 750). | `matriz-jogos.md` §4.3; `propostas.md` §1; `README.md` | Corrigido; o valor continua sem confirmação oficial |
| D02 reconciliação com `editor-vinil.md` | Concordam: Unbound 500 no lançamento, 1.000 só como relato. Divergem: o `editor-vinil.md` soma áreas do GT Sport (300+150+50+100+150 = 750) e este dossiê traz 1.000 por pintura; a soma 750 está registrada ao lado. Não editei o arquivo externo. | `matriz-jogos.md` §4.3; `propostas.md` §5 | Divergência registrada, não resolvida (fora do meu escopo de edição) |
| D03 (grave) Sem meta para nove categorias | Meta numérica para grade, faróis, DRL, acabamento de pintura, maçanetas, frisos, proteções, teto solar e acessórios de teto (tabela acima), cada uma com fonte lida e a marca de hipótese onde o número é taxonomia minha. Lanternas: meta "manter 12" como **lacuna declarada**; motivo: nenhum jogo publica contagem e as páginas lidas só trazem história e métodos de projeto. 14 categorias novas no catálogo (26 → 40, contando as de interior). | `propostas.md` §1; `mundo-real.md`; `catalogo.json`; `README.md` §3 | Corrigido; lanternas é lacuna declarada, não meta |
| D04 S60 não sustenta os desenhos de face de roda | S60 passou a sustentar só a construção (monobloco, duas peças, três peças). Os desenhos de face vêm de S92. A afirmação sem apoio foi cortada de P07. | `propostas.md` P07; `mundo-real.md` §2.3; `catalogo.json` | Corrigido |
| D05 Pneus: S63 e S64 | S63: flanco = 60 % de 225 mm = 135 mm (conta feita). S64: faixa branca de 1957 com 1 pol., ¾–1 pol. depois de 1962. Letras brancas (RWL) e faixa fina (BSW/OWL) não são cobertos por nenhuma fonte lida; ano de RWL sem fonte. A frase "RWL em 1971, AMC Javelin" não tinha apoio e foi removida. | `mundo-real.md` §3; `propostas.md` P08; `catalogo.json` | Corrigido; ano de RWL fica lacuna |
| D06 Ponteiras: S54 não traz oval nem retangular | Oval e retangular passaram a citar S93, S94 e S95 (exemplos de fabricante, S94 só por resumo de busca). S54 ficou só com corte reto, diagonal, borda enrolada e parede dupla. | `propostas.md` §1 e P09; `catalogo.json` (`exhaust-tip-shapes`) | Corrigido |
| D07 Aerofólio: S53 mal aplicado | Critério de P05 reescrito: a asa não passa da altura do teto no preset de rua; só chapas laterais e pescoço de cisne sobem até 76 mm (classe Enthusiast); hatch 254 mm (Enthusiast) ou 356 mm (Street); Limited 254 mm, hatch 457 mm [S53]. O teste mede a caixa de limites da asa contra a altura do teto. | `propostas.md` P05; `mundo-real.md` §1.4; `catalogo.json` | Corrigido |
| D08 Fontes de página inicial (S69, S70, S80, S82) | Substituídas por páginas exatas de produto S96–S106 nas medidas de retrovisor e capô. Onde a página exata não existe, a medida virou hipótese. S69, S70, S82 ficaram na lista como não citadas. Todas as páginas S96–S106 só vieram por resumo de busca, e isso está dito. | `mundo-real.md` §4.2; `catalogo.json` (`mirrors`); `propostas.md` P01; `README.md` | Corrigido; medidas continuam de resumo de busca |
| D09 Referência circular dos retrovisores (código atual) | A referência ao próprio código do estúdio foi removida das dimensões. Fonte externa: S102–S104 (vidro de espelho R46 de 120×200 mm e rotinas de fabricante) ou hipótese marcada. O catálogo não tem fonte do tipo `code`. | `mundo-real.md` §4.1–4.2; `catalogo.json`; `README.md` §1 | Corrigido |
| D10 77 variantes sem dimensão e sem marca | Agora 39 sem dimensão, todas declaradas "linha de base" (17) ou "lacuna" (22). As 16 faces de roda novas receberam dimensão com fonte S92 ou hipótese com `basis`. | `catalogo.json`; `README.md` §1–2 | Corrigido; 22 lacunas continuam, por falta de fonte |
| D11 (e a linha "D24" da tabela do veredito, que é o mesmo defeito) Lacunas do interior | Novas categorias com ficha e medida: gaiola de proteção (`roll-cages`), cintos (`harnesses`), pedais (`pedal-sets`), forro e costura (`upholstery-stitching`), instrumentos extras (`extra-gauges`), console de piso flutuante e elétrico. O que continua sem fonte (forro de teto, costura, instrumentos extras) está como lacuna. | `propostas.md` P10; `mundo-real.md` §6.6; `catalogo.json` | Corrigido em parte; lacunas declaradas em `README.md` §3 |
| D12 P07 deveria partir de `wheels.rimDepth` | Conferido em `src/model/modules/wheel-set.ts`: `wheels.rimDepth`, float 0–1, passo 0,05, padrão 0,35. P07 reaproveita o parâmetro e **não cria** `wheels.faceProfile`. `wheel-face-profiles` tem `existsToday: wheels.rimDepth`. | `propostas.md` P07; `catalogo.json` | Corrigido |
| D13 P12 sem validação de borda | P12 traz regras: SVG só com `svg, g, path, rect, circle, ellipse, polygon, polyline, line`; recusa `script`, `foreignObject`, `use`, `image`, folha de estilo externa e atributos `on*`; DTD e entidades desligados; até 15 KB. PNG: assinatura, tamanho antes de decodificar, até 1024×1024 px e 512 KB (hipótese). Determinismo por `hashStringFnv1a`. Aviso de direitos autorais. Teste por regra com fixture maliciosa (critério 3b). | `propostas.md` P12 | Corrigido |
| D14 Painel de segurança de 1937 | Texto corrigido: painel de segurança de 1937 (Chrysler e outras) era plano, não acolchoado [S55]; o primeiro painel acolchoado citado é o Tucker 48, de 1948. | `mundo-real.md` §6.2 | Corrigido |
| D15 Retrovisor digital | Data corrigida para "introduzido em 2018" com fonte; a medida de espelho de fábrica sai das páginas S102–S104, não do código. | `mundo-real.md` §4.1 | Corrigido |
| D16 Linha do Heat sobre interior | A linha de S15 dizia que a página cobria interior. Agora diz que a página não menciona interior. | `matriz-jogos.md` §1 | Corrigido |
| D17 Aerofólios: "13 tipos" | Contagem corrigida para 12 tipos; meta 12 de 12. | `propostas.md` §1 | Corrigido |
| D18 Unbound 1.000 contra 500 | Ver D02 (parte Unbound). | `matriz-jogos.md`, `propostas.md` | Corrigido |
| D19 FM2023 | Valores por zona marcados "valor de jogo anterior": só FH3 e FM7 os confirmam de forma independente. | `matriz-jogos.md` §4.2 | Corrigido |
| D20 Motor visual | Tratado como fora do escopo: pertence à Onda 08. Registrado na reconciliação. | `propostas.md` §5 | Corrigido (escopo declarado) |
| D21 Portas especiais sem medida | Tentativas registradas (telescópica, de soleira descendente, concha). As que não têm medida lida ficam como lacuna e os ângulos de abertura como hipótese. | `mundo-real.md` §5; `propostas.md` P11 | Lacuna declarada |
| D22 Dossiê fora do índice e sem reconciliação com `customizacao-externa/` | Linha nova em `docs/README.md`. Reconciliação em `propostas.md` §5 e no README: vinil (acordos e a divergência do GT Sport), nomes de parâmetro dos retrovisores (`car.mirrorMount/mirrorFold` aqui, `car.mirrorAttach/mirrorFolded` mais `mirrorGlassWidthMm` e semelhantes lá) e do interior (`steeringWheelStyle/dashboardStyle` aqui, `steeringWheelShape/dashStyle` em `interior.md`). Vidro R46 de 120×200 mm coerente com S102–S104. Ponteiras sem conflito. | `docs/README.md`; `propostas.md` §5; `README.md` | Corrigido; divergências ficam para o mantenedor decidir |
| D23 Critérios não mensuráveis | P09(3): silhueta medida pela razão largura/altura da caixa de limites da ponta (`round` ≈ 1,0; `oval` entre 1,2 e 1,6) e pela espessura de parede. P13: foco de câmera mede a caixa de limites entre 60 e 90 % da área visível, no estado final, sem tempo. Mesmo tratamento nos critérios novos de P05 e P12. | `propostas.md` P05, P09, P12, P13 | Corrigido |

## Lacunas que continuam, declaradas

- Lanternas: meta "manter 12" por falta de contagem; primeira lanterna de LED em série: 1993 [S120] contra "1999" em resumo de busca (hipótese).
- Farol retangular selado: 1974 [S111] contra 1975 [S110]. As fontes divergem em um ano.
- DRL: 400–1.500 cd (UE) contra até 7.000 cd [S120].
- Heat: os nomes dos 8 materiais de pintura não estão na página lida; o oitavo acabamento do catálogo é hipótese (candy).
- Retrovisores pescoço de cisne, fórmula, caminhão, alumínio, adaptador e suporte: dimensões hipótese.
- Portas telescópica, soleira descendente e concha: sem medida.
- Rodas turbofan e raio duplo (S92): geometria hipótese.
- S64 sem ano de RWL. S71 (R46) só por resumo de busca. S72: 250 mm hipótese.
- 79 variantes sem fonte, todas marcadas. 184 de 291 dimensões são hipótese.
- Padrões de interface (câmera automática, antes e depois, aleatório por categoria): sem fonte nos 17 jogos (lacuna P13).

## Verificações feitas

Feitas por mim, com script ad hoc em pasta temporária (não entregue no repositório):

- `catalogo.json`: `json.loads` válido; só ASCII; nenhuma fonte do tipo `code`.
- Script de checagem: `cats 40 vars 257 dims 291 srcdims 107 hypdims 184 nodim 39 base 17 lacuna 22 nosrc 79 distinct S in catalog 62 max 123 problemas 0`. Regras: toda dimensão tem fonte ou `hypothesis: true`; toda variante sem dimensão é "base" ou "lacuna"; toda `S#` do catálogo existe no README.
- README: S1–S123 definidas, nenhuma faltando. `[S#]` citados em matriz, mundo-real, propostas e catálogo: 110 distintos, nenhum indefinido; os 13 não citados batem com o README.
- Busca por citação longa: nenhum trecho de terceiro com 15 palavras ou mais.
- Busca por marca: nenhum nome de fabricante ou marca em id ou rótulo do catálogo (só em fonte).
- `git status --short docs/`: só `docs/README.md` e os cinco arquivos da pasta do dossiê alteradas, mais este relatório. A pasta do dossiê só tem `.md` e `.json`, sem imagem.
- `python3 -m json.tool docs/research/customizacao/catalogo.json`: válido (o mesmo comando da iteração 1).

## O que não foi feito

- O script de validação opcional pedido no veredito não foi entregue; a checagem acima é ad hoc.
- As fontes de resumo de busca ou bloqueadas (pelo menos 29, 34 pela contagem acima) não foram relidas por página. Número que depende só de resumo de busca está marcado "(busca)".
- As metas novas de D03 são taxonomia de páginas lidas somada a hipótese; nenhum jogo publica contagem para elas.
- As divergências com `docs/research/customizacao-externa/` estão registradas, não editadas.
- O valor de meta do vinil (500 por carro) e o ADR para lista de camadas (o `ParameterKind` não tem lista) ficam para o mantenedor decidir.
