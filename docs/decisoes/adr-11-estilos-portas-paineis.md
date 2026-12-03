# ADR-11 — Carrocerias, contagem de portas e painéis recortados do loft

- **Status:** aceita (evidência: `tests/car.test.ts` — 5 carrocerias × 2 contagens de porta; 14 presets × 3 LODs; capturas WebGL com portas, capô e tampas abertas e interior pelo para-brisa)
- **Revisar se:** precisarmos de portas sem moldura com vidro descendo, portas de correr (van) ou recorte não convexo nas janelas fixas.
- **Substitui em parte:** [ADR-08](adr-08-carroceria-loft.md) (o loft continua; "vidro sem booleana sobre a pintura" deixa de valer para portas, tampas e para-brisa).

## Contexto

O usuário apontou que "não existem 4 portas nem 2 portas": a v0.1 só tinha hatch 3/5. Também pediu portas e tampas animáveis e qualidade melhor.

## Decisão

1. `car.bodyStyle` (hatch, sedan, wagon, suv, pickup) e `car.doorCount` (2, 3, 4, 5). A paridade segue a abertura traseira: com tampa (hatch, perua, SUV) 3/5; sem tampa (sedã, picape) 2/4. Card fora da regra fica desabilitado com explicação (`availableWhen`); comandos de edição normalizam 2↔3 e 4↔5 antes de validar.
2. Todas as estações do corpo inferior têm o mesmo layout de pontos, então porta, capô, porta-malas e caçamba são **faixas de índice** da mesma superfície. O painel móvel é recortado do loft com fresta de 5 mm e ganha casca interna; a carroceria fixa recebe o furo correspondente.
3. Vidros de porta e de tampa vão no `attachGroup` do painel; o para-brisa é furo na cabine com o vidro seguindo o contorno do furo estação a estação, sem fresta.
4. O interior (painel, volante, forro) e os bancos (módulo `seating`) aparecem pelos vidros; vidros não têm mais fundo escuro.

## Consequências

- Cada painel é uma peça com pivô e animação (ADR-09).
- Janelas laterais fixas (quarter) ainda ficam sobre a pintura: o limite delas é inclinado e não cai em estação; furo exato exige cortar faces fora da grade (pendência no ROADMAP).
- Bug achado na sonda aleatória e corrigido: em balanço curto o grampo da caixa de roda empurrava o início do para-choque além da curva do canto e a varredura dobrava sobre si.
