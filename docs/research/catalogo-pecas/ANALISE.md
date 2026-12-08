# Análise do catálogo de peças, carrocerias e interiores

[Índice](README.md) · [Matriz](MATRIZ.md) · [Catálogo](catalogo.md) · [Roadmap](../../../ROADMAP.md)

Retrato de 05/12/2026. Base: todo o texto de `catalogo_pecas.html`, as 99 fotos vistas e o código na árvore de trabalho (com edições não commitadas em andamento). Isto é **proposta**: nada aqui muda contrato até virar ficha ou ADR.

## 1. Resumo

- As 99 entradas não são 99 tarefas. Reduzem-se a 7 ondas ([matriz](MATRIZ.md#ondas)).
- 32 já existem na forma básica, 35 são parciais, 2 estão em andamento, 30 faltam.
- Os dois maiores limites de proceduralidade **não aparecem no catálogo**: épocas (§3.1) e gramática da frente (§3.2).

## 2. O que o catálogo tem de desatualizado

Ele auditou o commit `bd1a445`.

| Catálogo | Hoje |
| --- | --- |
| Falta offset de roda | Existe: `wheels.offsetEtMm`, `wheels.staggerMm` (v4) |
| Não há migração de receitas | Existe (`RECIPE_MIGRATED`) |
| Corrigir hatch WB/L para 0,58–0,67 | Não aplicar: o repo usa 0,61–0,65 (dossiê §14.6) |
| Falta perfil lateral | Parcial: teto por pontos de controle (ADR-13) |
| Falta folga de arco, subida de cintura, coluna C | Em andamento: `car.archClearanceMm`, `beltRiseMm`, `cPillarInsetMm`, `windshieldInsetMm` |
| Faltam deltas aerodinâmicos | Em andamento: 5 `car.*` (rampa, difusor, tampa, vidro traseiro, para-choque) |
| Farol fino não cabe; falta H-point | Em andamento: `lights` v5 e `seating` v2 |
| Roda de raios: `spokeCount` livre | Errado: vai de 6 a 12 e só aparece em `multi-spoke` e `mesh` |
| Interior sem geometria de console, câmbio ou volante | Errado: `interior.ts` já desenha painel, porta-luvas, instrumentos, console, porta-copos, alavanca, freio de mão, volante, hastes, forros de porta, retrovisor interno, para-sóis e pedais, variando por época. O que falta é **escolha do usuário** |

## 3. Melhorias de modelagem, modularidade e proceduralidade

### 3.1 Épocas como dado

- 18 das 34 carrocerias são dos anos 1950–1970. `car.era` só tem `eighties`, `nineties`, `two-thousands`, `modern`.
- Há 78 condicionais de época nos geradores e no layout (`details.ts` 34, `interior.ts` 15, `body.ts` 11, `sections.ts` 8, `generate.ts` 7, `layout.ts` 3). Uma época nova cairia no ramo padrão de cada uma, sem aviso.
- Proposta: uma tabela de vocabulário por época (cantos, ombro, cromo, para-choque, painel, volante, roda), lida pelos construtores. Depois disso, `fifties`, `sixties`, `seventies` são linhas de tabela.

### 3.2 Gramática da frente

- O código obriga a grade a ficar entre os faróis (`grilleHalfWidth` termina antes do farol).
- Nas fotos C06, C20, C22, C23, C16, C27, G4 a grade ou moldura **contém** os faróis; C21, C31 têm 4 faróis em conjunto.
- Proposta: separar `disposição` (separada, integrada, moldura dupla) de `contorno` (barra, trapézio, oval, rins, fendas) e de `lâmpadas` (1 ou 2 por lado).

### 3.3 Superfícies laterais e volumes que faltam

| Recurso visto nas fotos | Onde | Forma sugerida |
| --- | --- | --- |
| Para-lamas destacados e estribo | C10, C11, C26, H1 | volume próprio; `archFlareMeters` (máx. 5 cm) não basta |
| Rebaixo ou duto esculpido | C06, C13, C20 | variante de linha de caráter |
| Contorno cromado dos vidros, colunas finas | C01, C06, C22 | já há `glazing.frameStyle`; falta espessura de coluna por época |
| Rabetas | C01, C21 | detalhe do perfil traseiro |
| Batentes de para-choque | C15, C22, P1 | acessório do para-choque |
| Faróis auxiliares no para-choque | C18, C23, C31 | já há neblina; falta quantidade e posição |
| Teto escurecido “flutuante” | C34, T2 | material por coluna (`twoToneRoof` como base) |
| Estepe e guincho externos | C27, C26, P3 | acessórios com socket |
| Retrovisor no para-lama | C18, R1 | posição do retrovisor |

### 3.4 Arquétipos

Região × época × carroceria como **dados** (faixas e pesos de sorteio + preset), sem geometria nova. Hoje `archetypes.ts` cruza só carroceria e época. Região é um filtro de pesos; não precisa virar condicional no gerador.

### 3.5 Cabine

Módulo novo `cockpit` (`cockpit.*`), não `interior.*` como o catálogo propõe: caminhão, ônibus e barco reusam (ADR-01). Primeiro passo barato: transformar o que hoje depende da época em escolhas `type: 'part'` com padrão “da época”. **Decisão pendente do mantenedor.**

### 3.6 Ajustes às propostas do catálogo

- Rugosidade de couro e vidro é valor de material, não parâmetro `base.*` (ADR-01, ADR-02).
- Toda escolha de peça é `type: 'part'` com card.
- Medida marcada “sem fonte / proposto” entra como `shortcut:` no código.
- Nomes de peça genéricos (“grade dupla”, “fendas verticais”), sem marca.
- `lights.drlStyle=light-bar` (barra dentro do farol) não é a barra de teto da entrada F5. Usar nomes distintos.

## 4. Problemas nas fotos

Não use estas fotos como referência de forma sem conferir.

| Código | O texto diz | A foto mostra |
| --- | --- | --- |
| F2 | faróis fechados | RX-7 com os faróis **abertos** |
| 4.2 / 6.1 | câmbio manual de 5 marchas | seletor **automático** |
| T1 | teto solar opaco de metal | teto de **vidro**, visto de dentro |
| H4 | dutos NACA | respiro redondo na coluna |
| 3.3 | concha prateada com gaiola | dois bancos pretos fora do carro |
| C30 | vista traseira | vista dianteira elevada, teto removível (pode ser versão posterior) |
| C31 | versão 4 portas | parece a de 3 portas |
| C09 | 1ª geração (4,31 m) | parece a versão alongada, com 3 vidros laterais |
| C08 | 4 portas | versão 2 portas |
| 8.1 | Jaguar Mark V | painel de chapa pintada; o Mark V tem painel de madeira (não verificado em fonte) |
| 2.2 | volante esportivo | o **verso** do volante, útil só para as borboletas |

Fotos repetidas entre entradas: 3 (as ressalvas do próprio catálogo cobrem T2/W2, 2.4/8.3, 4.2/6.1).

## 5. Não verificado

- Fontes, links e dimensões do catálogo.
- Nenhum modelo foi gerado nem comparado às fotos; os estados da matriz vêm de leitura de código.
