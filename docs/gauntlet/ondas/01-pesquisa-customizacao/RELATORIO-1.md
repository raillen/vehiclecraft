# Relatório — Onda 01, iteração 1

Data: 16/12/2026. Autor: pesquisador (subagente Sonnet 5.5); transcrito pelo orquestrador a partir do relatório final dele. Só fatos, sem avaliação.

## O que mudou

Arquivos novos em `docs/research/customizacao/`. Nada fora da pasta foi editado e não houve commit.

| Arquivo | Linhas | Conteúdo |
| --- | --- | --- |
| `README.md` | 210 | Resumo, como ler, lacunas (seção 3), fontes S1–S86 |
| `matriz-jogos.md` | 142 | 17 jogos × 13 categorias |
| `mundo-real.md` | 293 | Anatomia e medidas por categoria |
| `catalogo.json` | 493 | 26 categorias, 165 variantes |
| `propostas.md` | 171 | Propostas P01–P13 e metas numéricas |

## Números declarados pelo pesquisador

- **Jogos:** 17 na matriz.
  - 8 com contagem de opções que tem fonte.
  - 11 com limite de vinil.
- **Fontes:** 86 numeradas, das quais 77 são citadas; todo [S#] citado está definido no README.
  - Seis fontes (S2, S5, S6, S21, S28, S86) vieram só de resumo de busca, porque a leitura direta deu 402/403. Estão marcadas "(busca)".
- **Metas (hoje → meta):**

  | Categoria | Hoje | Meta |
  | --- | --- | --- |
  | Rodas | 10 | 26 |
  | Para-choque dianteiro | 5 | 8 |
  | Para-choque traseiro | 0 | 8 (P03 separa do dianteiro) |
  | Saias | 4 | 6 |
  | Capôs | 5 | 12 |
  | Aerofólios | 6 | 12 |
  | Kit largo | 0 tipos | 4 |
  | Retrovisores | 2 | 8 |
  | Ponteiras | 5 layouts | 5 layouts + 6 formatos |
  | Pneus | 4 | 6 bandas + 3 flancos |
  | Bancos | 3 | 6 |
  | Volantes | 0 | 6 |
  | Painéis | 0 | 6 |
  | Console/câmbio | 0 | 3 + 6 |
  | Portas | 0 | 8 |
  | Vinil | 1 enum | 1.000 camadas e 8 recursos |

## Lacunas declaradas pelo pesquisador

- Nenhum dos 17 jogos tem fonte para os padrões de interface (câmera automática, antes/depois, aleatório por categoria).
- Sem contagem confiável:
  - FH4 e FH5, porque as opções variam por carro;
  - vinil e rodas do UG2;
  - Heat, Unbound, MCLA, TXR e Crew Motorfest.
- Sem medida: portas especiais, console/câmbio, retrovisor moderno e defletor de teto solar. O UNECE R46 (S71) não foi lido.
- São hipóteses:
  - 16 geometrias novas de roda;
  - as alturas de capô e de kit largo;
  - a época e a carroceria de cada variante do catálogo, exceto cauda de pato e bandeja, que têm fonte.
- As metas de rodas e para-choques usam contagens globais dos jogos, não contagens por carro.
- Quase toda contagem vem de wiki de fã ou de loja, então vale como ordem de grandeza.
- O vinil estruturado (P12) e as portas (P11) exigem ADR antes de implementar.

## Verificação feita pelo orquestrador

- `python3 -m json.tool docs/research/customizacao/catalogo.json`: válido.
- A pasta só tem arquivos `.md` e `.json`, sem imagens.
