# Catálogo de peças, carrocerias e interiores

[Docs](../../README.md) · [Roadmap](../../../ROADMAP.md)

Referência para modelagem do `ground.car`. Pesquisa de 05/12/2026, 99 entradas: 34 carrocerias, 35 peças externas, 30 interiores.

| Arquivo | Conteúdo |
| --- | --- |
| [ANALISE.md](ANALISE.md) | O que fazer, o que está desatualizado, problemas nas fotos |
| [MATRIZ.md](MATRIZ.md) | Uma linha por entrada: estado no código, onda, o que falta |
| [catalogo.md](catalogo.md) | Texto completo, com crédito e página-fonte de cada foto |
| [catalogo.json](catalogo.json) | Os mesmos dados, estruturados |
| `img/` | 99 fotos, nomeadas pelo código (interiores com prefixo `I`: 1.1 → `I11-…`) |

**As fotos são de terceiros.** `img/` e `catalogo_pecas.html` ficam fora do Git (`.gitignore`): servem de referência local, não para publicar. Em outra máquina, gere-as de novo a partir do HTML (cada foto é um `data:` no array `CATALOG`).

`AGENTS.md` e os ADRs prevalecem sobre o que o catálogo propõe. Onde catálogo e dossiê divergem em números, vale o dossiê mais recente.
