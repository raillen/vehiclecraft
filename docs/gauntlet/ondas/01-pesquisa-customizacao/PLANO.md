# Onda 01 — Pesquisa profunda de customização (itens 5 e 6)

Estado: em andamento · Aberta em 16/12/2026 · **Só pesquisa: nenhum código muda.**

Roda em paralelo com a Onda 00: não depende das ferramentas de captura nem da linha de base. As duas não tocam os mesmos arquivos.

## Escopo (congelado)

Entregável: `docs/research/customizacao/` com:
- `README.md`: resumo, como ler, fontes numeradas;
- `matriz-jogos.md`: jogo × categoria, com opções por categoria e padrões de interface;
- `catalogo.json`: catálogo taxonômico das peças e variantes, em nomes genéricos;
- `propostas.md`: propostas acionáveis com metas numéricas.

A onda parte de [customizacao-externa](../../../research/customizacao-externa/README.md) e do [catálogo de peças](../../../research/catalogo-pecas/README.md), e os completa; não repete o que já está lá com fonte.

1. **Jogos (editores de personalização visual):**
   - NFS: Underground 2, Most Wanted (2005), Carbon (Autosculpt), ProStreet, Heat e Unbound;
   - Forza Horizon 4 e 5, e o editor de pintura do Forza Motorsport;
   - Gran Turismo 7;
   - Juiced 2, Midnight Club: Los Angeles, Tokyo Xtreme Racer, The Crew Motorfest, CarX Drift Racing Online e Wangan Midnight Maximum Tune.

   Para cada jogo:
   - categorias de peça e número de opções por categoria;
   - escolha discreta × morfo contínuo;
   - se há kits completos;
   - padrões de interface (câmera que vai sozinha até a peça, antes/depois, aleatório por categoria, prévia ao vivo);
   - recursos do editor de vinil (camadas, grupos, máscaras, espelhamento, projeção, texto, formas).
2. **Mundo real (anatomia e medidas com fonte):**
   - kits de carroceria;
   - rodas;
   - pneus;
   - retrovisores (por época e categoria);
   - tipos de porta;
   - interiores (bancos, painéis, volantes, consoles e câmbios por época, combustão × elétrico).

   A lista completa de cada categoria está no [BACKLOG › Onda 01](../../BACKLOG.md#onda-01--pesquisa-profunda-itens-5-e-6).
3. **Propostas acionáveis:**
   - cada item vira proposta de parâmetro, módulo ou ADR, situada nas três camadas do ADR-01 (`base.*`, módulo de capacidade ou `car.*`), com critério de aceite;
   - **metas numéricas por categoria** (quantas variantes distintas de roda, para-choque, aerofólio, capô, saia, retrovisor, banco, volante, painel etc.), comparadas com o que o gerador tem hoje;
   - estado atual verificado no código: `src/model/families/ground/car/schema.ts` e `src/model/modules/*.ts`.

## Pedidos do mantenedor cobertos

- **Item 5:** "precisamos fazer essa pesquisa mais aprofundada". Isso inclui a parte visual do motor, mas o motor tem onda própria, a 08; aqui ele entra só como referência cruzada.
- **Item 6:** pesquisa aprofundada, principalmente em jogos arcade, de capô, saias, para-choques dianteiro e traseiro, aerofólios, rodas, pneus, vinil e pintura.
- **Item 3:** tipos de porta.
- **Item 4:** interior.
- **Item 4.1:** retrovisores.

## Rubrica desta onda (no lugar dos critérios 1 a 11)

- **Cobertura:** todos os jogos e categorias acima. Uma lacuna só vale se estiver declarada, com o motivo.
- **Profundidade:** cada opção descrita de um jeito que dá para implementar (forma, partes, medidas ou proporções).
- **Fontes:** link para cada afirmação; número sem fonte marcado como hipótese.
- **Acionabilidade:** propostas com camada, critério de aceite e meta numérica.
- **Conformidade:**
  - nomes genéricos, sem marca;
  - nenhuma imagem de terceiros no git;
  - citações curtas (menos de 15 palavras, entre aspas).

Os critérios 12 e 13 também valem (docs atualizados; um modelo novo consegue usar o dossiê sem a conversa).

## Metas mensuráveis

- 17 jogos com linha na matriz. Um jogo sem fonte acessível fica marcado como lacuna.
- Toda categoria do mundo real com pelo menos uma fonte por medida citada.
- Meta numérica definida para cada categoria de peça que o estúdio expõe ou vai expor.

## Matriz de capturas

Não se aplica (onda de pesquisa).
