# Pedidos do mantenedor (fonte primária)

> §6 do prompt do gauntlet, copiada em 16/12/2026. Em caso de dúvida de intenção, este texto vence o resumo das ondas no [BACKLOG](BACKLOG.md). O que os "sim" dos itens 2, 3 e 5 aprovaram está em [DECISOES-INICIAIS.md](DECISOES-INICIAIS.md).

> Quero que o agent execute a melhoria em gauntlet loop, sendo julgado por um outro agent a cada implementação com uma nota de 0 a 10 que leve em conta todos os critérios possíveis para a melhoria da modelagem. Cada onda de implementação deve ser documentada para servir de contexto caso eu troque de modelo. Continue a implementação até alcançar a nota 10. Todos os modelos e estilos que forem implementados devem seguir essa rigidez. O objetivo é alcançar o ápice de qualidade gráfica, proceduralidade, modelagem e opções de personalização.
>
> 1. Pode integrar ele já com a grade, as rodas e os para-choques, não só no furo do farol de neblina, mas também no furo de que os escapamentos precisam.
> 2. Sim.
> 3. Sim. Também precisamos planejar outros tipos de portas e aberturas futuras, como a abertura em forma de asa para cima, a deslizante para os lados etc.
> 4. Precisamos melhorar de maneira profunda a realidade da parte interna. Pensei em criar um modo "personalização interna" que cortaria a parte de cima da carroceria (só de forma visual) com algum shader, para visualizar melhor a parte interna e as modificações sendo feitas. Precisamos de tipos de bancos variados, painéis diferentes, volantes diferentes, incluindo as diferenças entre carros a combustão e elétricos; enfim, tudo o que puder personalizar na parte de dentro.
>    1. Os retrovisores precisam com urgência de uma recriação, pois destoam totalmente do visual e parecem peças de brinquedo. Além de melhorar a modelagem, precisamos criar modelos diferentes.
> 5. Sim, precisamos fazer essa pesquisa mais aprofundada.
> 6. Precisamos pesquisar de maneira aprofundada, principalmente em games arcade, mais opções de customização para o capô, as saias laterais, frontais e traseiras do carro, mais aerofólios, mais rodas e pneus. Também precisamos criar um módulo de personalização total do carro com vinis e pinturas, com suporte a PNG, SVG etc., podendo deslocá-los sobre a carroceria.

## Outros pedidos em vigor (mesma conversa, 15–16/12/2026)

- A física do `car.evo-sedan` (recalibração da classe `performance` para 206 kW) fica **pausada como está**, documentada no CHANGELOG ("Em andamento — recalibração…") e na ficha do `powertrain`. Os 3 testes de física que falham por causa dela são conhecidos e não contam como regressão do gauntlet até a física ser retomada.
- Polígonos não limitam: priorize o visual e suba o orçamento por LOD quando precisar, mantendo cada LOD mais leve que o anterior.
- No máximo 2 subagentes ao mesmo tempo.
