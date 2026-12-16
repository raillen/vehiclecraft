# Pedidos do mantenedor (texto literal)

Texto original do mantenedor, copiado da seção 13 do prompt do gauntlet do jogo C++ (16/12/2026). O `[...]` é do original.

> Estamos desenvolvendo esse projeto e precisamos que ele alcance o ápice de qualidade gráfica, física e acima de
> tudo o mais importante performance pois esse jogo precisa rodar em placas de video de 12 anos atras. quero que o
> agent com o deepseek v4.1 flash 1214 execute a melhoria em gauntlet loop sendo julgado por um outro agent com o
> opus 5.5 high a cada implementação com uma nota de 0/10 que leve em conta todos os critério possíveis para as
> melhorias, preciso que cada onda de implementação seja documentada para servir de contexto para caso eu troque de
> modelo... preciso que ele continue a implementação até alcançar a nota 10. Preciso que todos os modelos e estilos
> que forem implementados sigam essa rigidez. [...] toda nossas implementacoes devem seguir engineering-standards,
> clean-code, lang-cpp.

## Pedidos numerados (para os PLANOs e para o juiz conferir cobertura)

| ID | Pedido | Onde é coberto |
| --- | --- | --- |
| P1 | Desempenho é o critério soberano: rodar em GPUs de 12 anos (dez/2014) | Critérios 1, 2 e 6; J00, J01, J04, J05 |
| P2 | Ápice de qualidade gráfica | Critérios 3, 4 e 5; J06, J07 |
| P3 | Ápice de física | Critérios 7 e 8; J08, J09 |
| P4 | Implementador DeepSeek V4.1 Flash 1214, juiz Opus 5.5 high, nota 0–10 por implementação, com todos os critérios possíveis | [README › Papéis](README.md#papéis), [RUBRICA](RUBRICA.md) |
| P5 | Cada onda documentada para retomada por outro modelo | Critério 12; ESTADO, PLANO, RELATORIO, LICOES |
| P6 | Continuar até a nota 10 (confirmada) | [README › O ciclo](README.md#o-ciclo) |
| P7 | Todo modelo e estilo implementado segue a mesma rigidez | [README › Definição de pronto](README.md#definição-de-pronto) |
| P8 | engineering-standards, clean-code e lang-cpp em toda implementação | Critério 10; portões |
| P9 | (16/12/2026) "Iremos por agora mexer só na física de sim-cade; arcade vamos deixar para o futuro, quando tudo já estiver pronto." | Critérios 7 e 8 só no sim-cade; arcade congelado como não-regressão; onda J11 no [BACKLOG](BACKLOG.md) |
