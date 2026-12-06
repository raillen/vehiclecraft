# ADR-17 — Retrovisores e maçanetas no estilo DrivAerNet (grupos C e F)

- **Status:** aceita (evidência: `tests/mirrors-handles.test.ts` — 33 casos: giro e deslocamento exatos, pé imóvel e apoiado na pele nos 19 presets e nos extremos de pose, cabeça fora do vidro e acima da porta, concha assentada na pele real da porta e dentro do painel em todos os extremos, limite de subida medido em todas as portas, todas as carrocerias × LOD 0/1/2)
- **Complementa:** [ADR-12](adr-12-encaixe-acessorios.md) (peças leem a pele real) e [ADR-14](adr-14-deformacoes-carroceria.md) (que deixou C e F de fora).
- **Revisar se:** o DrivAerNet publicar a definição geométrica exata dos parâmetros C/F.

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

1. **O pé do retrovisor não se move e apoia no que existe.** Só a cabeça e o braço andam; o pé (a "vela" de fixação, `buildMirrorFoot`) fica onde foi desenhado e nenhuma pose o toca (o teste exige os mesmos vértices com qualquer pose). Ele assenta na cintura (a base sobe 0,5 mm da borda da porta) e acompanha o plano do vidro inclinado pelo caimento (`greenhouseSideX`). Onde o para-brisa inclina para trás o lado da cabine acaba: antes o pé mantinha o contorno inteiro e pairava no ar à frente do vidro (em 14 dos 19 presets). Agora a aresta da frente segue a coluna e o topo desce até caber (`frontLimit`, lido nas cascas que o corpo construiu: porta, acabamento da coluna e estufa), e cada canto interno pousa na superfície real, a no máximo 1,5 mm (medido 0,3–0,7 mm; LOD 0 e 2). A face externa é o plano do vidro a 24 mm; a raiz do braço fica enterrada nele. Carro aberto (pioneiro, sem vidro nem coluna ali) leva um calço de 20 mm sobre a borda de cima da porta. O vidro nunca é invadido (nenhum vértice a mais de 1,5 mm atrás dele). A cabeça é verificada contra o plano do vidro (`greenhouseSideX`) e contra a porta (`skinTopAt`) em todos os extremos.
2. **A maçaneta é assentada na pele em repouso e anda como uma peça rígida sobre a pele** (`seatOnSkin`): o meio da concha pousa de 0,5 a 1,5 mm atrás da pele real, lida da malha da porta (`doorSkinReader`; sem a malha, da seção, `skinHalfWidthAt`, que enxerga o barril, o vinco e o alargador) e o conjunto gira para o plano de melhor ajuste da pele sob a concha (rolagem pela inclinação em y, guinada pela inclinação em z, mínimos quadrados em 5 × 3 pontos). O vinco da porta passa pelo meio da concha, então uma placa plana não encosta nas bordas: o afundamento do meio (0,5–1,5 mm) divide a diferença entre o ponto mais alto e o mais baixo da amostra. Valem as mesmas regras em repouso e deslizada; antes o repouso era vertical e a 4 mm da lataria, e o conjunto flutuava de 4 a 22 mm nas épocas dos anos 2000 e atual.
3. **Limite para cima:** a borda de cima da concha para onde o arco do ombro começa (`shoulderStartAt`); acima disso a porta curva para dentro e a peça ficaria solta. O limite é medido em **cada porta**, ao longo de todo o alcance da maçaneta (centro, comprimento da concha e curso de ±50 mm), e `handleUpLimit(layout)` devolve o menor deles, de modo que todas as maçanetas sobem a mesma quantidade e a fileira fica nivelada (`handleUpLimit(layout, porta)` dá o de uma porta). Hoje o ombro tem a mesma altura em todas as portas de qualquer receita alcançável (0,00 mm de diferença em 400 receitas sorteadas), mas isso era coincidência de forma: antes o limite lia só `layout.doors[0]`. Passou do limite, o valor é reduzido e o diagnóstico `CAR_HANDLE_UP_LIMITED` (aviso, com `message`, `hint`, `path`, `relatedPaths`) diz quanto sobrou. Curso: ~42 mm nos anos 80, ~20 mm nos 90, ~14 mm nos 2000, ~8 mm no ombro cheio da época atual.
4. A espessura mexe só na alça/barra (a concha não muda) e não cria triângulos: o número de triângulos de qualquer pose é igual ao do padrão.
5. Tudo continua preso ao pivô da porta (`attachGroup`): abrir a porta leva maçaneta, concha e retrovisor juntos.

## Limites conhecidos

- **A concha é uma placa plana sobre uma pele dobrada.** O vinco da porta (`creaseTop`) passa exatamente pelo meio da concha, e perto do arco traseiro com para-lama a pele também curva ao longo do carro. O meio da concha pousa a ≤ 1,5 mm (medido de −1,2 a −0,2 mm); o vértice mais próximo da pele fica entre 1,0 mm de folga e 2,5 mm de afundamento no LOD 0 e as bordas da placa (com a face da frente de 2,5 mm) a até 7,3 mm. Nos LOD 1 e 2 a pele da porta é mais grossa e a folga do vértice mais próximo chega a 2,6 mm. Acompanhar a dobra de verdade pede uma concha com vértices no meio, o que muda o orçamento de triângulos.
- A alça (`handle`) assenta na concha, não na pele: a base da alça `flush` fica 2 mm sobre a face de trás da concha.

## Consequências

- Com os padrões a geometria de maçaneta e pé do retrovisor mudou (assentamento na pele): no golden mudam só as 162 alças, 162 conchas e 114 bases/braços de retrovisor (a cabeça, o vidro e a seta não mudam). Receitas antigas ganham os seis parâmetros com valor 0 pela migração de parâmetros ausentes.
- Dependente de `shoulderStartAt` (novo, em `sections.ts`) e do contrato das sondas de pele do ADR-12.

## Reversão

Zerar os seis parâmetros reproduz a pose neutra; remover `seatOnSkin` e `buildMirrorFoot` volta ao desenho fixo (maçaneta vertical a 4 mm da lataria, pé do retrovisor vertical com o contorno inteiro).
