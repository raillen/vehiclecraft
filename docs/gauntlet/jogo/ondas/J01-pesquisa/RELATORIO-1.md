# RELATORIO — J01 Pesquisa, iteração 1

Escrito pelo orquestrador a partir da resposta final do pesquisador (Sonnet 5.5 xhigh, subagente). São só fatos declarados pelo pesquisador e contagens conferidas pelo orquestrador. Não há código nesta onda.

## 1. Base e HEAD

- Base: `da9ff84`. O dossiê entrou no commit da iteração (ver o `git log` da J01).
- O pesquisador declarou que escreveu só em `docs/research/jogo/` e não fez commit.

## 2. Comandos e conferências do orquestrador

- `wc -l docs/research/jogo/*.md`: `hardware-2014.md` 105, `filament-hardware-fraco.md` 226, `tecnicas-orcamento.md` 120, `referencias-visuais.md` 68, `ORCAMENTO.md` 204 (total 723).
- Ocorrências de "hipótese" (`grep -ci`): 12, 7, 10, 5 e 49, na mesma ordem.
- Linhas com URL (`grep -c http`): 6, 5, 10, 6 e 0. O `ORCAMENTO.md` remete às fontes dos outros quatro arquivos, não a URLs próprias. O juiz confere se essa remissão basta.

## 3. Defeitos do veredito anterior

Não há; é a iteração 1.

## 4. Resultado declarado pelo pesquisador (preset baixo, 750 Ti ou HD 7850, 720p60)

| Item | Limite | Situação declarada |
|---|---|---|
| GPU | ≤ 14,0 ms (≈ 2,3 ms na RTX 3060, pela H1) | hipótese H1 |
| CPU | ≤ 8,5 ms (sim 3,0 + sessão 1,0 + render 3,5 + UI 1,0) | hipóteses H2 e H4 |
| Draw calls | ≤ 600 (carro do jogador ≤ 20 por passada) | ver dossiê |
| Triângulos | ≤ 324 mil (jogador ≤ 40 mil) | ver dossiê |
| Memória | ≤ 512 MB (384 de textura + 128 de buffers) | ver dossiê |
| Sombra | 1 cascata, 1024, PCF | ver dossiê |
| AA e materiais | FXAA, ≤ 8 `Material` únicos | ver dossiê |
| Efeitos fora do baixo | bloom, SSAO, SSR, clearcoat | ver dossiê |

Comparação declarada com os carros atuais: 47–64 mil triângulos, 115–156 draws por passada e 53–59 materiais por carro. **Nenhum cabe no preset baixo.**

## 5. Capturas

Não se aplica.

## 6. Medido × hipótese

Nada foi medido no jogo: o `--benchmark` só existe depois da J00. Hipóteses que mais pesam, segundo o pesquisador:
- H1: perfil mínimo ≈ 1/6 da RTX 3060.
- H2: CPU de desenvolvimento ≈ 2× o de 2012 (não pesquisado).
- H3: ≈ 5 µs por draw call.
- H4: CPU e GPU trabalham em pipeline (o quadro custa o máximo dos dois, não a soma).
- Também: custo do ubershader, do pós-processamento e do clearcoat em GPU fraca; VRAM da 750 Ti; definição do preset médio, que o README do trilho não traz.

## 7. O que não foi verificado

- Algumas fontes só chegaram por resumo de busca: TechPowerUp, Eurogamer e Wayback Machine bloquearam o acesso direto.
- A pesquisa de hardware da Steam precisa de nova conferência.
- Risco declarado: se H4 falhar, o preset baixo precisa de CPU + GPU ≤ 16,7 ms, e a soma dos limites hoje dá 22,5 ms. O perfil integrado (HD 4600, 30 fps) provavelmente não fecha com esse preset.

## 8. Arquivos tocados

- `docs/research/jogo/hardware-2014.md`
- `docs/research/jogo/filament-hardware-fraco.md`
- `docs/research/jogo/tecnicas-orcamento.md`
- `docs/research/jogo/referencias-visuais.md`
- `docs/research/jogo/ORCAMENTO.md`
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-1.md` (este arquivo, do orquestrador)
