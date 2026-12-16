# PLANO — J01 Pesquisa (hardware de 2014, Filament em hardware fraco, técnicas, referências)

Onda: J01 · Slug: `pesquisa` · Autor: orquestrador (Opus 5.5) · 16/12/2026 · Roda em paralelo à J00 quando houver vaga de subagente.

## Objetivo

Dar **limites numéricos com fonte** para o orçamento de render e de CPU do perfil mínimo, e as técnicas que cabem nele. As ondas J04, J05, J06 e J07 dependem deste dossiê; o juiz o usa como referência (JUIZ, passo 5).

## Pedidos cobertos

P1 (desempenho em GPU de 12 anos), P2 (gráfico de ponta dentro do orçamento).

## Saída

Dossiê em `docs/research/jogo/`:
- `hardware-2014.md`
- `filament-hardware-fraco.md`
- `tecnicas-orcamento.md`
- `referencias-visuais.md`
- `ORCAMENTO.md` — **a tabela final de limites**, cada linha com fonte ou marcada "hipótese".

Regras:
- Cada afirmação tem fonte (URL, documento, header do Filament com caminho e linha, ou medição reproduzível com comando). Número sem fonte fica marcado **hipótese**.
- Nada de código GPL, tabelas ou constantes copiadas de projetos GPL (ADR-36). Descrever comportamento em palavras.
- Não alterar código do jogo.

## Perguntas a responder

### 1. Hardware de 2014 (`hardware-2014.md`)
- Specs das GPUs do perfil mínimo (GTX 660, GTX 750 Ti, Radeon HD 7850, R7 265) e da integrada (Intel HD 4600): GFLOPS, banda de memória, VRAM, ROPs, TMUs.
- Suporte a APIs hoje, no Windows e no Linux: versão de OpenGL e de Vulkan por driver (Kepler, Maxwell 1, GCN 1.0, Haswell). Qual é o último driver de cada fabricante e o que ele suporta.
- Presença dessas GPUs (ou de desempenho equivalente) na pesquisa de hardware da Steam mais recente acessível.
- Fator de escala estimado entre essas GPUs e uma RTX 3060 (GPU de desenvolvimento), com fonte de benchmark comparativo. Esse fator será usado como **hipótese documentada** pelo proxy do perfil mínimo.

### 2. Filament em hardware fraco (`filament-hardware-fraco.md`)
- `FeatureLevel` 0 a 3 no Filament 1.82: o que cada nível tira (headers em `~/.cache/vehiclecraft-cpp/filament-1.82.0/include/`, com arquivo e linha).
- Sombras: custo de shadow map por tamanho e cascatas, opções do `View::setShadowingEnabled`, `LightManager::ShadowOptions` (mapSize, cascades, stable, polygonOffset, screen-space contact shadows), VSM × PCF.
- MSAA × FXAA × TAA no Filament: custo e qualidade; o que funciona em OpenGL 4.1.
- Resolução dinâmica (`View::setDynamicResolutionOptions`): como funciona e limites.
- Custo do clearcoat, do IOR/transmissão, da anisotropia e de cada recurso do material `lit`; o que é variante de shader e quantas variantes são geradas.
- Recomendações oficiais do Filament para mobile/baixo custo (documentação, issues, exemplos).

### 3. Técnicas de orçamento (`tecnicas-orcamento.md`)
- Atlas de texturas e fusão de primitivas por material (impacto em draw calls).
- LOD por distância e transição sem popping.
- AO e lightmap assados no GLB/na textura (o estúdio já assa mapas no CPU, ADR-02/ADR-16).
- Impostores para cenário distante.
- Orçamento de draw calls e triângulos típico de jogos de corrida da época nesse hardware, com fonte (postmortems, GDC, documentação de engine).

### 4. Referências visuais (`referencias-visuais.md`)
- Jogos de corrida que rodavam bem no perfil mínimo (por exemplo, títulos de 2010–2015): resolução, fps, recursos gráficos usados (sombras, reflexos, AO, pós-processamento), descritos em palavras com fonte (análises técnicas, Digital Foundry, documentação).
- O que dá a sensação de "gráfico de ponta" nesse orçamento (iluminação assada, reflexos baratos, color grading).

### 5. Orçamento final (`ORCAMENTO.md`)

Tabela por preset (baixo, médio, alto) com limites para:
- draw calls por quadro;
- triângulos visíveis por quadro (total, carro do jogador, carros a distância, pista, cenário);
- memória de textura e de buffers (MB);
- passes e resolução de sombra, número de cascatas;
- AA;
- variantes de material;
- ms de CPU por fase (sim, sessão, render, UI) e de GPU no perfil mínimo para 16,7 ms.

Cada linha: valor, fonte ou "hipótese", e como o benchmark da J00 mede.

## Critérios aplicáveis

Pesquisa não tem implementação. O juiz da J01 avalia o dossiê pelos critérios **2 Orçamento de render** (só a parte "limites com fonte"), **12 Documentação e retomada**, e confere se cada número tem fonte ou está marcado como hipótese. Afirmação sem fonte é defeito médio; número inventado apresentado como fato é defeito grave.

## Metas

| Meta | Como verificar |
|---|---|
| Os 5 arquivos existem e respondem a todas as perguntas acima | leitura |
| 100 % dos números com fonte ou marcados "hipótese" | auditoria do juiz |
| `ORCAMENTO.md` cobre os três presets e todas as linhas pedidas | leitura |
| Nenhum código ou constante de projeto GPL | leitura |
