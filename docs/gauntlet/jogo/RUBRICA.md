# Rubrica do jogo (congelada; só o mantenedor altera)

Cópia literal do Anexo A do prompt do gauntlet do jogo C++ (16/12/2026).

## A.1 Escala de âncoras

| Nota | Significado |
|---|---|
| 0 | Inexistente ou quebrado. |
| 2 | Existe, mas é inutilizável ou quebra outra coisa. |
| 4 | Funciona, mas com defeito visível na vista principal ou queda de quadro perceptível no perfil mínimo. |
| 6 | Correto na vista principal e dentro da meta no perfil mínimo; defeitos em close, em preset ou backend secundário, ou em carro não sentinela. |
| 8 | Qualidade de jogo comercial de médio porte rodando no perfil mínimo; só defeitos leves. |
| 9 | Nível dos melhores jogos de corrida que rodavam em hardware equivalente, dentro das restrições do projeto (sem engine, determinismo, contrato procedural). Um ou dois defeitos leves. |
| 10 | O juiz procurou de propósito em toda captura, benchmark e sonda exigidos e não achou defeito. Não resta melhoria concreta de alto valor no escopo e a lista "Para chegar a 10" está vazia. |

## A.2 Critérios e pesos

Os critérios fora do escopo da onda ficam de fora e os pesos são renormalizados. A auditoria global aplica todos.

| # | Critério | Peso | 10 exige |
|---|---|---|---|
| 1 | **Desempenho no perfil mínimo** | 16 | Meta da seção 5 cumprida em Release no preset baixo (pior 1% ≤ 16,7 ms a 720p), medida com 5 repetições e máquina livre; ms de CPU por fase e de GPU registrados; nenhum pico acima de 2× a mediana fora do carregamento; tempo de carregamento medido. |
| 2 | **Orçamento de render** | 8 | Draw calls, triângulos, memória de textura e buffers, passes de sombra e variantes de material dentro dos limites com fonte da J01; LOD por distância funcionando; cada LOD mais leve que o anterior. |
| 3 | **Iluminação, sombras e pós-processamento** | 12 | Sol, IBL e céu coerentes, sem ruído nem banding; sombras estáveis (sem shimmer nem acne) em cada preset; tonemapping e color grading com intenção; AA sem serrilhado visível na vista principal. |
| 4 | **Carros no jogo** | 8 | Todo carro com materiais corretos (pintura, vidro, cromo, borracha, luzes), pivôs batendo com o JSON, rodas e Ackermann certos, sem z-fighting, peça faltando ou textura esticada, em todo preset. |
| 5 | **Pista e mundo** | 7 | Asfalto, zebras, grama, muros, terreno e cenário legíveis e coerentes em escala; sem popping visível; leitura da pista a 200 km/h. |
| 6 | **Escalabilidade gráfica** | 6 | Presets baixo, médio e alto com diferença visível e medida; resolução dinâmica estável; OpenGL e Vulkan equivalentes; troca de preset sem reinício e sem vazamento. |
| 7 | **Física — dirigibilidade** | 12 | Os 9 aceites da handling-spec e os aceites novos da onda verdes em todos os carros × estilos; arcade e sim-cade com identidade clara; valores ajustados com proveniência na ficha; sondas do juiz dentro das faixas. |
| 8 | **Física — robustez e determinismo** | 6 | Bit a bit com `memcmp`; colisão com muro sem atravessar nem prender; voo e pouso estáveis; nenhum NaN ou explosão em entradas extremas; custo do passo do sim medido. |
| 9 | **Sensação e retorno** | 6 | Câmeras sem tremor nem clipping; latência de entrada dentro da meta; áudio coerente com o estado (o timbre é validação humana); HUD legível, com foco por teclado e custo medido. |
| 10 | **Engenharia C++** | 10 | engineering-standards, clean-code e lang-cpp cumpridos; limites do CLEAN_CODE; nenhuma construção proibida; erros tipados; RAII; testes de sucesso e erro; tidy, cppcheck e sanitizers limpos. |
| 11 | **Arquitetura e contratos** | 4 | Direção de dependências do README do jogo; sim isolado; módulos removíveis; contrato versionado com ADR quando muda; nenhuma dependência sem ADR. |
| 12 | **Documentação e retomada** | 5 | PLANO, RELATORIO, ESTADO, placar, LICOES, README do jogo, handling-spec, ADR, ROADMAP e CHANGELOG atualizados; um modelo novo retoma só pelos documentos. |

A "seção 5" citada no critério 1 é o perfil de hardware alvo, reproduzido em [README › Perfil de hardware alvo](README.md#perfil-de-hardware-alvo).

> **Nota do mantenedor (16/12/2026, [P9](PEDIDOS.md)):** até a onda J11, os critérios 7 e 8 são julgados **só no sim-cade**, em todos os carros. "Arcade e sim-cade com identidade clara" e "carros × estilos" ficam suspensos para o arcade. O arcade entra como não-regressão: um teste do arcade que existia e passou a falhar é defeito; a falta de ajuste no arcade não é.

## A.3 Portões (qualquer falha limita a nota da iteração a 3)

- `bash game/scripts/verify.sh` verde (com TSan e cppcheck a partir da J00). Nenhum teste removido, pulado ou afrouxado sem justificativa aceita pelo juiz.
- Determinismo bit a bit e os 9 aceites da handling-spec verdes.
- Benchmark do perfil mínimo executa sem erro, em Release, e o p99 não piora mais de 3% contra a base sem justificativa aceita.
- Capturas da matriz sem erro no console; `compare-race-hud.py` com saída 0.
- Normas da `lang-cpp`: nenhuma construção proibida fora de escape hatch registrado em `.prumo/escape-hatches.json`.
- Nenhuma dependência sem ADR; nenhuma afirmação sem evidência no RELATORIO.
- Sem regressão nas sentinelas.

## A.4 Nota final

```
média        = média ponderada dos critérios aplicáveis
teto_pior    = (pior critério aplicável) + 1
teto_defeito = bloqueante → 3 · grave → 7 · médio → 9 · leve → 9,5 · nenhum → 10
nota = truncar_1_casa( mínimo(média, teto_pior, teto_defeito, teto_portão) )
```

Desempenho soberano: perder desempenho no perfil mínimo para ganhar visual é defeito grave. Um efeito que não cabe
no orçamento vai só para o preset alto. Nota 10 só existe com todos os critérios aplicáveis em 10, zero defeitos
abertos e todos os portões verdes.

## A.5 Severidade

- **Bloqueante:** portão falhou, ou um pedido do mantenedor previsto no PLANO não foi atendido.
- **Grave:**
  - visível na vista principal de uma captura obrigatória;
  - perfil mínimo abaixo da meta;
  - regressão de aceite físico;
  - defeito ignorado sem justificativa.
- **Médio:** só no preset alto ou médio, em close, no backend secundário ou em carro não sentinela.
- **Leve:** só em close extremo ou em medição.
