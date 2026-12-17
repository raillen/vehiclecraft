# Paridade de física — portar referência sem copiar código

## Regra de ouro (jurídica e de engenharia)

Projetos de referência abertos de games comerciais (ex.: clones GPL de GRID
(NFS) e NFS Underground 2) são **especificação de comportamento**, não fonte
de código. Portar linha a linha, tabelas ou constantes extraídas de binários
cria obra derivada copyleft e contamina o projeto. O caminho limpo é
**clean-room por métricas**:

1. Descreva o comportamento observável do alvo (o que um jogador mede):
   latG por velocidade, ângulo de drift sustentado, velocidade de entrada/
   saída do drift, esterço máximo vs. velocidade, tempo de resposta da
   traseira ao freio de mão, recuperação de rodada.
2. Traduza isso em **testes de comportamento** no nosso sim (skidpad,
   círculo constante, flick, frenada) com faixas de aceite.
3. Tune **parâmetros do nosso modelo** (curva de grip, relaxamento,
   bias de freio traseiro, ganho do contraesterço assistido) até as faixas
   baterem — com o julgamento de mão do mantenedor em GPU/nativo.

## Determinismo

- `double` em tudo no núcleo; passo fixo de 120 Hz; `-ffp-contract=off`
  (fusão multiplicar-somar muda o resultado entre CPUs — medido: a mesma
  expressão deu `0x1p-54` em vez de 0) e nunca `-ffast-math`.
- Sem `unordered_map` com iteração observável; seeds derivadas de forma estável.
- Se a paridade exata com a referência TS for exigida (porte TS→C++), a
  suíte TS vira **vetores dourados**: mesmas sequências de entrada →
  mesmo estado final (tolerância zero onde o modelo for o mesmo).

## Perfis de direção

| Perfil | Caráter | Como se obtém |
|---|---|---|
| Arcade (NFS-like) | Aderência alta, drift por estado (entrada pela regra, ângulo sustentado pelo jogo), esterço sensível à velocidade, recuperação generosa | Parâmetros + estado de drift no núcleo (nunca no render/UI) |
| Sim-cade (GRID/Forza-like) | Drift nasce dos pneus; contraesterço manual/assistido segura | Curva de pneu + relaxamento + assistências tunadas |

Ambos são **dados** (perfil nomeado), não código ramificado: novo estilo =
nova entrada de dados com testes, sem tocar na lógica.
