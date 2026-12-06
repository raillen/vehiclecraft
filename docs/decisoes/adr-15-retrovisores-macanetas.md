# ADR-15 — Retrovisores e maçanetas no estilo DrivAerNet (grupos C e F)

- **Status:** aceita (evidência: `tests/mirrors-handles.test.ts` — 28 casos: giro e deslocamento exatos, base imóvel, cabeça fora do vidro e acima da porta, maçaneta assentada na pele real da porta e dentro do painel em todos os extremos, todas as carrocerias × LOD 0/1/2)
- **Complementa:** [ADR-12](adr-12-encaixe-acessorios.md) (peças leem a pele real) e [ADR-14](adr-14-deformacoes-carroceria.md) (que deixou C e F de fora).
- **Revisar se:** o DrivAerNet publicar a definição geométrica exata dos parâmetros C/F, ou se a maçaneta da forma-base for reassentada na pele (ver "Dívida" abaixo).

## Contexto

O ADR-14 cobriu os grupos B, E, G e H da tabela `ParametricModels/DrivAerNet_ParametricData.csv` do DrivAerNet++ e deixou de fora os retrovisores (C) e as maçanetas (F). Faixas medidas na tabela (4.165 desenhos): rotação −20…+20°, avanço X −10…+20 mm e altura Z −5…+10 mm do retrovisor; espessura −20…+30 mm, posição X ±50 mm e posição Z ±30 mm da maçaneta. Nenhum deles tem correlação relevante com o Cd (|r| ≤ 0,05): são parâmetros de forma, não de arrasto.

## Decisão

Seis parâmetros `car.*` (grupo `details`, `fixed`, padrão 0 = a geometria anterior):

| Parâmetro | Faixa | Efeito |
| --- | --- | --- |
| `car.mirrorYawDegrees` | −20…+20 ° | a carcaça, o vidro, o braço e a seta giram como uma peça só em torno do eixo vertical da dobradiça (dentro da base, 16 mm da face do vidro); positivo = ponta para trás, nos dois lados |
| `car.mirrorShiftForwardMm` | −40…+60 mm | a cabeça avança (+) ou recua (−); o braço se estica |
| `car.mirrorShiftUpMm` | −10…+40 mm | a cabeça sobe (+) ou desce (−) |
| `car.handleThicknessMm` | −20…+30 mm | soma à projeção da maçaneta (arco da alça 19 mm, barra rente 4,5 mm, barra do LOD 2 18 mm); mínimo 1,5 mm |
| `car.handleShiftForwardMm` | −50…+50 mm | a maçaneta e a concha andam ao longo da porta (+ = para a frente) |
| `car.handleShiftUpMm` | −30…+30 mm | a maçaneta sobe/desce na porta; para cima é limitada onde o ombro começa |

As faixas de avanço e altura do retrovisor foram **ampliadas** em relação ao CFD (−10…+20 / −5…+10 mm) para dar curso num estúdio de criação; a do CFD cabe dentro das nossas. O sentido positivo (frente, cima, ponta para trás) é nosso: a tabela não diz qual é o sinal de X.

1. **A base do retrovisor não se move.** Só a cabeça e o braço andam; a placa de fixação fica onde estava, apoiada na cintura e no plano do vidro. Assim ela não pode flutuar nem atravessar a lataria em nenhum valor (o teste exige os mesmos vértices da base com qualquer pose). A cabeça é verificada contra o plano do vidro (`greenhouseSideX`) e contra a porta (`skinTopAt`) em todos os extremos.
2. **A maçaneta anda como uma peça rígida sobre a pele** (`carryAlongSkin`): o centro mantém a folga que tinha em repouso em relação à pele real (`skinHalfWidthAt`, que enxerga o barril, o vinco e o alargador) e o conjunto gira para o plano médio da pele sob a concha (rolagem pela inclinação em y, guinada pela inclinação em z). A rotação é a da pele aplicada de forma gradual nos primeiros 8 mm de curso: em repouso continua vertical, como o golden exige.
3. **Limite para cima:** a borda de cima da concha para onde o arco do ombro começa (`shoulderStartAt`); acima disso a porta curva para dentro e a peça ficaria solta. Passou do limite, o valor é reduzido e o diagnóstico `CAR_HANDLE_UP_LIMITED` (aviso, com `message`, `hint`, `path`, `relatedPaths`) diz quanto sobrou. Curso: ~42 mm nos anos 80, ~20 mm nos 90, ~14 mm nos 2000, ~8 mm no ombro cheio da época atual.
4. A espessura mexe só na alça/barra (a concha não muda) e não cria triângulos: o número de triângulos de qualquer pose é igual ao do padrão.
5. Tudo continua preso ao pivô da porta (`attachGroup`): abrir a porta leva maçaneta, concha e retrovisor juntos.

## Dívida registrada (não resolvida aqui)

A maçaneta da forma-base é posta em `halfWidthAt(z) − 6 mm`, sem olhar o barril nem o vinco: nas épocas com vinco forte (2000s e atual, ou `characterLine: sculpted`) ela fica de 4 a 22 mm fora da pele. O golden fixa essa pose, então este ADR a preserva (folga de repouso mantida) em vez de corrigi-la. Reassentar o repouso na pele (`skinHalfWidthAt` no lugar da constante) é uma linha, mas muda o golden de todas as maçanetas.

## Consequências

- Com os padrões nada muda (golden verde, sem regravação). Receitas antigas ganham os seis parâmetros com valor 0 pela migração de parâmetros ausentes.
- Dependente de `shoulderStartAt` (novo, em `sections.ts`) e do contrato das sondas de pele do ADR-12.

## Reversão

Zerar os seis parâmetros reproduz a geometria anterior; remover `carryAlongSkin` e a pose do retrovisor volta ao desenho fixo.
