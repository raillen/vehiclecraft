# ADR-14 — Deformações da carroceria no estilo DrivAerNet

- **Status:** aceita (evidência: `tests/body-morphs.test.ts` — 14 casos, incluindo os detectores de peça pendurada sob o difusor e de peça saltada sobre a tampa; capturas Chrome + SwiftShader de 05/12/2026: sedã com e sem deformações nas vistas ¾ traseira, lateral e de cima; RX-7, aventureiro e hot-hatch com para-lamas)
- **Complementa:** [ADR-08](adr-08-carroceria-loft.md) (o loft continua lendo as funções de seção) e [ADR-12](adr-12-encaixe-acessorios.md) (as sondas de pele passam a ver as deformações).
- **Revisar se:** um parâmetro precisar de deformação que não caiba numa função de seção (por exemplo, um vinco novo), ou se o DrivAerNet publicar a definição geométrica exata de cada parâmetro.

## Contexto

Na primeira entrega dos planos 2.4 e 2.5, cada parâmetro somava um número a uma heurística: subir o piso em linha reta atrás do eixo, inclinar a placa do difusor no para-choque, deslocar a coluna em mm. O mantenedor reprovou a qualidade. A comparação com o DrivAer (geometria base do [DrivAerNet++](https://github.com/Mohamedelrefaie/DrivAerNet), 4.165 desenhos simulados em CFD, tabela `ParametricModels/DrivAerNet_ParametricData.csv`) mostrou o que faltava:

- os parâmetros de lá são **deformações suaves da superfície** (caixas de morphing e "direct fitting movements" do ANSA), com região e decaimento, não constantes;
- os três com mais efeito no arrasto, medidos na tabela, são o deslocamento do arco do para-lama (correlação com Cd 0,41), o ângulo do difusor (0,40) e a espessura das colunas (−0,32). A primeira entrega não tinha o primeiro e tinha o segundo no lugar errado;
- o DrivAer tem rampa sob a traseira, difusor no assoalho, tampa curva e para-lamas saltados; o nosso carro, uma caixa vertical atrás e lateral reta.

## Decisão

1. **Cada parâmetro é uma deformação aplicada nas funções de seção** (`sections.ts`): `halfWidthAt`, `lowerSection`, `lowerTopAt`, `lowerFloorAt`, `deckDropAt`. O loft, as tampas, o interior, os recortes e os detectores (`skinHalfWidthAt`, `skinTopAt`) leem as mesmas funções, então tudo acompanha sem casos especiais.
2. **Faixas e nomes do DrivAerNet++ (tabela 5 do artigo)**, como deltas sobre a forma base, padrão 0 = forma anterior:
   - E `car.archFlareMeters` (−25…+55 mm): saliência local em volta de cada roda; cheia do soleiro ao vinco, some ao longo do ombro (75 %) e do carro (cos² em 1,32 raio de arco). Agora entra nas sondas de pele, então interior e detector a enxergam; o aviso `CAR_WHEEL_POKE` conta com ela.
   - E `car.pillarThicknessPct` (−15…+30 %; DrivAerNet −15…+5): uma escala para as colunas A, B e C, no lugar dos dois ajustes em mm da primeira entrega.
   - B `car.diffuserAngleDegrees` (0…15°): o assoalho entre as rodas traseiras sobe a partir do eixo, com início parabólico (sem quina), e ganha aletas de 5–8 cm (`body.diffuser-strakes`).
   - B `car.rampAngleDegrees` (0…15°): a parte de baixo do para-choque traseiro sobe nos últimos 12–38 cm; a borda inferior do para-choque, a placa, a valância e as saídas de escape acompanham, e a linha de cima fica onde estava (`bumperBaseY`, `bumperTopY`).
   - B/G `car.trunklidAngleDegrees` (−8…+20°) e `car.trunklidCurvature` (−0,4…+0,8): tampa do sedã inclinada e abaulada (12 % do comprimento a +1), encontrando o vidro traseiro na cintura.
   - H `car.frontBumperCurvature` (−0,4…+1) e `car.frontBumperLengthMm` (−25…+60 mm): abaulamento do nariz em planta e avanço do nariz.
   - D `car.rearWindowLengthMm` (−95…+150 mm).
3. **O que sobe junto:** o piso do porta-malas sobe em degraus sobre o difusor (como o piso elevado de um carro real), as paredes internas apoiam na mesma altura, as vedações da tampa seguem a tampa, o aerofólio segue a tampa.
4. **Não sorteados:** todos são `fixed`, exceto o arco do para-lama, que mantém o sorteio antigo (0–5 cm).
5. **Fora:** retrovisores (C) e maçanetas (F) do DrivAerNet; inclinação do para-brisa já é `car.windshieldRakeDegrees`; comprimento do para-brisa e ângulo da estufa não ganharam parâmetro próprio.

## Consequências

- Com os padrões, só os 4 presets que já tinham alargador (`aventureiro`, `tuner-rx7`, `envelopado`, `hot-hatch`) mudam de forma: o alargador agora some no ombro em vez de levantá-lo.
- `SectionOptions.flare` saiu: a saliência vem do layout, então nenhuma sonda pode esquecê-la.
- Detectores novos: nada pendura sob o assoalho levantado além de rodas, aletas e pontas de escape; nada fica saltado sobre a tampa inclinada.

## Reversão

Zerar os parâmetros reproduz a forma anterior. Remover as funções `underbodyRiseAt` e a fase de ombro de `lowerSection` volta ao comportamento antigo (alargador uniforme, assoalho plano).
