# Retrovisores externos — tipos, proporções e proposta

Parte da [pesquisa de customização externa](README.md). Pesquisa de 2026-12-15; nenhum código alterado.

## Resposta curta

Os retrovisores atuais parecem de brinquedo por três motivos (diagnóstico a partir do código, não de teste visual):

1. Só há 2 tipos, ambos presos na porta (`classic` e `aero`).
2. A carcaça do `classic` é uma caixa (135 × 88 × 56 mm) e a do `aero` uma gota (168 × 94 × 88 mm), sem haste fina nem articulação, e o mesmo conjunto serve a qualquer época.
3. Faltam os tipos que mais mudam a silhueta: espelho de para-lama, tipo bala, tipo corrida (haste fina e vidro estreito) e de caminhonete.

Proporções reais de vidro e de haste foram achadas para **espelhos de corrida e de aftermarket** (lojas e regulamento). Medidas de cápsula OEM moderna, de caminhonete e com pisca integrado: **sem fonte**.

## Estado atual (lido de `src/generators/ground/car/details/mirrors.ts` e do schema)

| Item | Valor atual |
| --- | --- |
| Parâmetros | `car.mirrors` (bool), `car.mirrorStyle` (`classic`, `aero`), `car.mirrorYawDegrees` (int °), `car.mirrorShiftForwardMm`, `car.mirrorShiftUpMm` |
| `classic` | largura 0,135 m, altura 0,088 m, profundidade 0,056 m, alcance da haste 0,092 m |
| `aero` | largura 0,168 m, altura 0,094 m, profundidade 0,088 m, alcance 0,052 m; faixa de LED de pisca em eras moderna e dois mil |
| Posição | centro em altura = linha de cintura + 0,068 m; em z = frente da porta − 0,075 m |
| Base | placa de 24 mm de profundidade, ~54 mm de altura, ~95 mm atrás da frente da porta; haste varrida 42 × 22 mm |
| Ausentes | para-lama, bala, haste de corrida, caminhonete, pisca integrado separado, dobrado, ponto no triângulo da coluna A |

## Tipos reais

| Tipo | Forma | Onde se prende | Proporção achada | Época/estilo | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Para-lama (fender mirror) | cápsula pequena na ponta de uma haste curta, sobre o para-lama dianteiro, perto da frente do capô | topo do para-lama, atrás do farol | exemplo de loja (universal): base 85 × 35 mm, alcance 160 mm, vidro oval 128 × 72 mm [R1] | japoneses até a metade dos anos 80 (relato de fórum, fraco) [R2]; classicos | média |
| Bala / bullet | carcaça cilíndrica com fundo arredondado em uma haste curta | porta ou para-lama | caixa de 4,5″ de comprimento × 3″ de diâmetro, vidro 3,5″ (89 mm), base 3,75″ × 1″ [R3]; outra: 4,5 × 4,5 × 4,5″, base 3-5/8″ × 1″ [R4] | hot rod, pré-80, clássicos | baixa |
| Pescoço de cisne (swan-neck) | cabeça de 4″ em braço curvo de 5,5″ | porta | cabeça 4″ (≈ 102 mm), braço 5,5″ (≈ 140 mm) [R5] | hot rod, rat rod | média |
| Haste fina estilo F1 / corrida | vidro estreito e comprido em haste fina ou rótula | porta (adaptador com inclinação de 15° ou 25° conforme a porta) [R2] | vidro 110 × 50 mm, haste 60 mm (35 + 25) ou rótula 70 mm; monolugar: vidro 110 × 50, haste 30 mm; F2/F3: vidro 150 × 50, haste 95–210 mm [R6] | corrida, track day, drift | baixa |
| Corrida alumínio (alloy) | vidro 115 × 45, haste 100 mm | porta | [R7] | idem | baixa |
| Bala de corrida clássico | vidro redondo 3½″ (89 mm), furos a 55 mm | porta | [R6] | corridas clássicas | baixa |
| Cápsula moderna em haste | carcaça arredondada com base triangular de plástico; pode ter pisca | porta, perto do triângulo da coluna A | sem fonte (medida OEM por modelo) | todo carro moderno | média (já é o `aero`) |
| Caminhonete / SUV | carcaça grande e alta, às vezes braço duplo e extensível para reboque | porta | sem fonte; carcaças de reposição GM listam 150–300 mm, mas os eixos não estão claros [R8] | picapes | média |
| Pisca integrado | faixa de LED na carcaça | qualquer cápsula | `aero` já tem faixa; tamanho: sem fonte | moderno | baixa |
| Dobrado (folded) | carcaça girada rente à porta | porta | sem fonte; inferência: girar a cápsula em torno da base 70–90° | animação | média |

## Regras de tamanho que limitam o desenho

| Regra | Valor | Fonte |
| --- | --- | --- |
| Vidro de espelho classe III (UNECE R46): retângulo mínimo 40 mm de altura; segmento b = 70 mm | o valor "a" da base: **sem fonte confirmada** | [R9] |
| Espelho não circular deve caber num círculo de 78 mm; circular tem diâmetro máximo de 150 mm | R46 | [R9] |
| Superfície refletora não circular dentro de retângulo 120 × 200 mm (classe III) | R46 | [R9] |
| Borda inferior < 2 m do chão não pode sair mais que 250 mm além da largura do carro (resumo de tese) | sem fonte oficial direta | [R10] |

Uso no gerador: tomar o vidro de 110 × 50 mm (corrida) como mínimo plausível e 200 × 120 mm como máximo de rua; **não é regra de validação** até alguém conferir o R46 direto (a página oficial devolveu 403).

## Parâmetros propostos

Cada tipo vira um card em `car.mirrorStyle`; os contínuos ficam em sliders (todos viram comandos no registro).

| Parâmetro | Faixa proposta | Origem |
| --- | --- | --- |
| `car.mirrorStyle` | `classic`, `aero` (existem) + `fender`, `bullet`, `racing-stalk`, `truck` | tabela de tipos |
| `car.mirrorAttach` | `door`, `fender`, `a-pillar-sail` | tipos |
| `car.mirrorGlassWidthMm` | 90–200 | inferência a partir das fontes R6, R9 |
| `car.mirrorGlassHeightMm` | 45–120 | idem |
| `car.mirrorStalkLengthMm` | 30–210 | R6 |
| `car.mirrorFolded` | bool | animação/pose |
| `car.mirrorIndicator` | bool | pisca integrado |
| `car.mirrorYawDegrees`, `…ShiftForwardMm`, `…ShiftUpMm` | existentes | — |

Combinações sem sentido: espelho de para-lama em carro sem para-lama destacado (hatch moderno); haste fina de corrida em picape de reboque; bala + pisca integrado em carro dos anos 50 (inferência: pisca no espelho só aparece após os anos 2000).

## Fontes

| Id | URL | Qualidade |
| --- | --- | --- |
| R1 | https://www.ebay.com/ (anúncios de espelho universal de para-lama/porta, 85 × 35 mm) — conferir o anúncio antes de citar | fraca, loja |
| R2 | https://www.miata.net/ e fóruns MX5Nutz (adaptadores F1 de 15°/25°; espelhos de para-lama proibidos nos japoneses a partir de meados dos anos 80) | fraca, fórum |
| R3 | https://www.jegs.com/ (espelho bala estilo Talbot: vidro 3,5″, carcaça 4,5″ × 3,0″) | média, loja |
| R4 | https://www.jegs.com/ (espelho bala preto 4,5″ cúbico) | média, loja |
| R5 | https://www.jegs.com/ (espelho pescoço de cisne, cabeça 4″, braço 5,5″) | média, loja |
| R6 | https://www.demon-tweeks.com/ e https://www.racetech.com/ (espelhos de corrida: vidro 110 × 50, F2/F3 150 × 50, bala de corrida 3½″) | média, fabricantes/lojas |
| R7 | Pitking (alloy 115 × 45, haste 100 mm), pela busca; URL exata não anotada | fraca |
| R8 | listagem de carcaça OEM de reposição da GM; URL não anotada | fraca |
| R9 | https://unece.org/sites/default/files/2024-02/R046r7e(1).pdf (Regulamento UNECE nº 46); o PDF devolveu 403 e li só por resumos de busca | oficial, não lido direto |
| R10 | https://publications.lib.chalmers.se/records/fulltext/143193.pdf (tese; PDF ilegível, só resumo de busca) | média, não lido direto |

Observação: as URLs de lojas são de domínio; a página exata de cada produto não foi guardada. Quem for implementar deve reabrir a busca antes de citar números em ficha.
