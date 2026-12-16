# Rubrica do gauntlet (congelada)

> Anexo A do prompt do gauntlet, copiado palavra por palavra em 16/12/2026. **Só o mantenedor altera este arquivo.** O implementador e o orquestrador não o editam.

## A.1 Escala de âncoras (vale para todo critério)

| Nota | Significado |
| --- | --- |
| 0 | Inexistente ou quebrado. |
| 2 | Existe, mas é inutilizável ou quebra outra coisa. |
| 4 | Funciona, mas com defeito visível na vista principal: peça atravessando ou flutuando, facetado indevido, aspecto de placeholder ou de brinquedo. |
| 6 | Correto na vista principal. Defeitos em close, em poses ou em estilos secundários; variantes pouco distintas. |
| 8 | Qualidade de jogo comercial de médio porte. Só defeitos leves em close; todas as variantes distintas. |
| 9 | Nível dos melhores editores de carro de jogos arcade atuais, considerando as restrições do projeto (procedural, orçamento de LOD, bake na CPU, determinismo). Um ou dois defeitos leves. |
| 10 | O juiz procurou de propósito em todas as capturas exigidas e nos close-ups e não achou defeito. Não resta melhoria concreta de alto valor dentro do escopo, e a lista "Para chegar a 10" está vazia. |

## A.2 Critérios e pesos

Os critérios que não se aplicam ao escopo da onda ficam de fora, e os pesos são renormalizados. A auditoria global aplica todos.

| # | Critério | Peso | 10 exige |
| --- | --- | --- | --- |
| 1 | **Silhueta e proporções** | 10 | Medidas dentro das bandas do dossiê. Com ficha de referência, erro de até 2% em comprimento, entre-eixos e altura, e perfil próximo do blueprint ao longo do comprimento. Nenhuma peça fora de escala em relação ao carro (retrovisor, maçaneta, farol, roda, asa). |
| 2 | **Superfícies e topologia** | 12 | Sem facetamento visível no `realistic-pbr` na vista três-quartos. Linhas de reflexo contínuas no ambiente em listras. Normais soldadas nas emendas. Frestas de painel uniformes. Espessura de chapa visível nas bordas abertas. Sem z-fighting, faces invertidas, buracos ou lascas. |
| 3 | **Encaixe, recortes e integração** | 10 | Toda peça embutida tem recorte exato e alojamento com fundo. Nada flutua nem atravessa (detectores verdes e conferência visual). Peças móveis abrem sem colisão em toda a trajetória. Sockets com ocupação correta. |
| 4 | **Fidelidade e detalhe das peças** | 10 | Cada peça tem a anatomia real listada na pesquisa ou na ficha. Chanfros e raios nas arestas visíveis. Densidade de polígonos onde a silhueta pede. A peça se lê bem a 1 m e a 10 m. |
| 5 | **Materiais e shading** | 10 | ADR-16 respeitado. Verniz, metálico, perolizado, vidro com IOR, borracha, cromo e plásticos texturizados claramente diferentes. Sem esticamento de UV. Densidade de texel coerente entre peças. Decalques sem distorção. |
| 6 | **Coerência entre estilos artísticos** | 7 | Cada estilo implementado trata a peça com intenção própria. Nenhum estilo herda defeito de outro nem apresenta buraco, peça faltando ou leitura errada. |
| 7 | **Proceduralidade e coerência do sorteio** | 8 | Todo parâmetro contínuo muda a forma de modo visível e válido em toda a faixa. 500 receitas aleatórias × 3 LODs × 3 estilos sem erro e sem detector disparado. Sorteio coerente por época e arquétipo. Determinismo intacto. |
| 8 | **Amplitude e distinção da personalização** | 8 | Metas numéricas da Onda 1 cumpridas. Cada variante distinta na miniatura e na vista três-quartos. Combinações entre categorias funcionam. Kits completos coerentes. |
| 9 | **Interior e cabine** | 6 | Anatomia completa da cabine. Diferença clara entre combustão e elétrico. Modo de corte limpo, com tampa de seção. Nada atravessando, mesmo com as portas abertas. Leitura correta nas vistas `interior` e `cabin`. |
| 10 | **Mecânica, pivôs e animação** | 5 | Pivôs na posição física real das dobradiças e eixos. Ângulos de abertura reais. Trajetórias sem colisão. Clipes no GLB idênticos ao viewport. |
| 11 | **Experiência do estúdio** | 6 | Toda opção é card com miniatura fiel. Gizmos com retorno visual. Ações desfazíveis. Câmera enquadra a peça editada. Tempo de regeneração medido e dentro da meta do PLANO. Navegação por teclado e textos em português. Layout aprovado do AGENTS.md respeitado. |
| 12 | **Engenharia e desempenho** | 5 | Portões verdes. Testes novos de sucesso e erro. Arquivos dentro do limite do CLEAN_CODE. Orçamento de LOD, tamanho do GLB e tempo de bake medidos com `scripts/measure.ts` e sem piora injustificada. Golden atualizado só com justificativa por peça. |
| 13 | **Documentação e retomada** | 3 | PLANO, RELATORIO, ESTADO, placar, ficha, ADR, ROADMAP e CHANGELOG atualizados. Um modelo novo responde às 5 perguntas do ESTADO (§8) só pelos documentos. |

## A.3 Portões (qualquer falha limita a nota da iteração a 3)

- `npm test` e `npm run build` verdes. Nenhum teste removido, pulado ou afrouxado sem justificativa aceita pelo juiz.
- Gates de arquitetura e de determinismo (`tests/architecture.test.ts`, `tests/determinism.test.ts`).
- Orçamento de triângulos por LOD.
- Exportação GLB e round-trip da receita.
- Capturas sem erro no console.
- Normas do AGENTS.md: sem `any` nem `@ts-ignore`; nada de `Math.random`, DOM, Three.js ou relógio em `model`, `core`, `generators` ou `export`; nenhuma dependência sem ADR.
- Nenhuma afirmação sem evidência no RELATORIO.
- Sem regressão nas sentinelas (§7.2).

## A.4 Nota final da iteração

```
média       = média ponderada dos critérios aplicáveis
teto_pior   = (pior critério aplicável) + 1
teto_defeito:
  algum bloqueante aberto → 3
  algum grave aberto      → 7
  algum médio aberto      → 9
  algum leve aberto       → 9,5
  nenhum defeito aberto   → 10
nota = truncar_1_casa( mínimo(média, teto_pior, teto_defeito, teto_portão) )
```

O resultado é truncado, não arredondado: 9,96 vale 9,9. **Nota 10 só existe com todos os critérios aplicáveis em 10, zero defeitos abertos e todos os portões verdes.**

## A.5 Severidade dos defeitos

- **Bloqueante:** portão falhou, ou um pedido do mantenedor previsto no PLANO não foi atendido.
- **Grave:** visível na vista principal de alguma captura obrigatória; também um defeito ignorado sem justificativa.
- **Médio:** visível só em close, em pose aberta, em estilo secundário ou em LOD 1/2.
- **Leve:** visível só em close extremo ou em medição.
