# Decisões arquiteturais

[Docs](../README.md) · [Fundação](../vehicles/FOUNDATION.md) · [Roadmap](../../ROADMAP.md)

Registro canônico das decisões difíceis de reverter. O código e as fichas citam a decisão; o ADR guarda o motivo, as alternativas e a condição de revisão. Formato herdado do RetroCraft.

| ADR | Decisão | Status | Revisar quando |
| --- | --- | --- | --- |
| [ADR-01](adr-01-parametros-em-camadas.md) | Parâmetros em 3 camadas por composição de capacidades (base + módulos + família) | aceita | uma família precisar alterar a semântica de uma chave de módulo |
| [ADR-02](adr-02-materiais-cpu.md) | Materiais: algoritmos do GLSL Studies portados para TS na CPU, bake no GLB | aceita | o custo de bake passar de 150 ms por asset ou o estilo exigir efeito dependente de luz/vista |
| [ADR-03](adr-03-eletrico-variante.md) | Elétrico é variante do módulo `powertrain`, não família | aceita | um veículo elétrico exigir anatomia própria que nenhuma família cubra |
| [ADR-04](adr-04-stack-versoes.md) | Stack PropCraft em versões atuais: Three r187, Vite 8, TypeScript 7, Tailwind 4.3 | aceita | build ou testes quebrarem em atualização menor, ou adoção de WebGPU |
| [ADR-05](adr-05-coordenadas-pivos.md) | Coordenadas glTF (+Y cima, +Z frente), pivô no chão, pivôs nomeados na origem do nó | aceita | um consumidor exigir hierarquia aninhada (ex.: eixo de esterço real com caster) |
| [ADR-06](adr-06-taxonomia-prioridades.md) | Taxonomia `categoria.família`, P0–P3 por reuso, complexidade e valor | provisória | o mantenedor reordenar prioridades ou uma família P2 bloquear outra |
| [ADR-07](adr-07-miniaturas-cards.md) | Cards de parte com miniatura offscreen + cache por hash; ícone SVG de reserva | aceita | a geração de miniaturas passar de 2 s por troca de parâmetro |
| [ADR-08](adr-08-carroceria-loft.md) | Carroceria por loft de estações; caixa de roda pela borda inferior da seção; vidro sem booleana | provisória | a família precisar de portas abertas, interior visível ou recortes não convexos |

## Quando criar um ADR

Crie um arquivo novo, em vez de reescrever um existente, quando a mudança:

- substitui uma decisão vigente ou altera contrato consumido por outra camada;
- remove de propósito uma abordagem, com o motivo que impede recriá-la;
- troca stack, formato de exportação ou representação de parâmetros;
- só pode ser validada por experimento (registre hipótese, métrica e critério).

## Regras

1. Status: `provisória`, `aceita`, `substituída por ADR-NN`, `rejeitada`. `aceita` exige evidência executada (teste, build ou captura) citada no próprio ADR.
2. ADR substituído não é apagado: recebe o status e o link do substituto.
3. Número e arquivo são imutáveis depois de publicados.
