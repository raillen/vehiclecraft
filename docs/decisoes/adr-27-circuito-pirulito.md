# ADR-27 — Dirigir no Circuito do Pirulito (Praça Sete), não mais nas ruas abertas

- **Status:** aceita provisória
- **Substitui:** a pista do ADR-26 (ruas abertas) e, por tabela, o traçado do ADR-18. Os dados e a cena da cidade ficam no repositório como caminho de volta (abaixo), fora do modo Dirigir.
- **Contexto:** depois das correções do ADR-26 item 10, o mantenedor decidiu reduzir o escopo do mapa: cidade aberta de 700 m não estava funcionando (custo de cena ≈5,2 milhões de triângulos num frame parado, dominado pelas árvores em LOD0; fronteiras, encaixes e leituras de rua cada vez mais diffíceis de fechar). Pedido: "um circuito mesmo, tendo o Pirulito da Praça Sete como centro", com "um pouco da subida e da descida da Av. Afonso Pena para não ficar um circuito apenas arredondado".

## Decisão

O modo Dirigir passa a correr no **Circuito do Pirulito**: uma volta fechada de ≈896 m em volta da Praça Sete (origem do recorte BHMap), desenhada como modelo puro em `src/model/play/circuit.ts` e vestida por `src/rendering/play/circuit-scene.ts`. Nada de cidade aberta ao redor da pista: grama do terreno BHMap, arquibancada, refletores, guarda-corpo, pilhas de pneus e um anel distante de caixas com as fachadas-kit como horizonte urbano.

- **Traçado:** Catmull-Rom fechada por 17 pontos de controle, 612 amostras. Da curva leste, a volta desce a **perna sudeste ao longo do eixo da Av. Afonso Pena** (NW–SE) até um hairpin em arco de ~40 m no fim, e volta pela perna paralela **subindo** até a Praça Sete; depois varre oeste e norte e fecha a leste. Amostras medidas no terreno real: mínimo −8,6 m no hairpin, máximo +2,4 m, variação de 11 m na volta — a subida/descida é o relevo BHMap (a física usa o mesmo `groundHeight`), não uma elevação pintada. Raio mínimo de curva ≈21–26 m (o hairpin; as demais curvas folgadas), largura de asfalto 13 m.
- **Pirulito:** o obelisco fica na origem, no miolo gramado (a borda interna mais próxima está a >60 m), sobre praça pavimentada circular de 17 m de raio: base escalonada, fuste quadrado afunilado de 19 m com faces planas (normais lisas faziam o obelisco ler como cone) e piramidion de bronze.
- **Largada e voltas:** linha xadrez sobre a subida da Afonso Pena, de frente para o Pirulito ao longe. O viewport acumula amostras da linha de centro percorridas (`nearestCircuitSampleIndex`/`circuitSampleDelta`); 612 amostras fecham a volta. O HUD ganha **Volta** (atual) e **Melhor volta** (m:ss,t), com resumo falado incluindo os dois.
- **Colisão:** dois anéis — a linha externa do meio-fio interno e a linha do guarda-corpo externo. A normal "para fora" é o lado fixo do tangente escolhido uma vez pela área com sinal do polígono: escolher por amostra ("longe do Pirulito") virava nas pernas quase-radiais da Afonso Pena e torcia as bordas (pego por teste de continuidade de normal + teste de dentro/fora do polígono).
- **Cena:** fitas de asfalto/meio-fio (texturas procedurais em canvas: asfalto com faixas e tracejado, meio-fio vermelho/branco) drapeadas sobre as amostras na altura física; guarda-corpo metálico com postes a cada ~6 m; pilhas de pneus pintados nos ápices; arquibancada de 46 m na reta da largada; 4 refletores; ~80 árvores low-poly instanciadas fora da pista; 26 prédios-caixa de fundo (180–245 m) com as 12 fachadas-kit. Sol e céu são os mesmos da cidade (`addSunAndSky` compartilhado, extraído de `track-scene.ts`); a neblina de direção (170–820 m) esconde o disco externo sob o gramado.
- **Custo:** ≈78 mil triângulos e ~140–200 chamadas num frame parado das capturas — contra ≈5,2 milhões da cidade aberta.

## Alternativas descartadas

- **Circuito de rua sobre as vias reais em volta da praça:** reaproveitaria a cena da cidade, mas mantém o custo das árvores LOD0 e exige fechar cada travessa que cruza a volta; o problema de escopo continua.
- **Elevação artificial (perfil em seno somado ao terreno):** exigiria uma função de solo nova e consistente entre física e cena; o relevo real ao longo da Afonso Pena já dá 11 m de variação na volta desenhada, então não há o que inventar.
- **Apagar a cidade aberta neste passo:** `buildTrackScene`, `street-buildings`, `street-scenery` e os dados gerados ficam fora do modo Dirigir como caminho de volta documentado; remover de vez é o passo seguinte, depois da aprovação em GPU real (atalho consciente).

## Evidência

- `tests/circuit.test.ts` (7 testes): fechamento e espaçamento das amostras; bordas a meia-largura; continuidade da normal e dentro/fora do polígono; raio mínimo >20 m; variação de altitude >7 m com o ponto mais baixo no hairpin SE e a largada >3 m acima dele; Pirulito no miolo a >45 m da borda interna; largada sobre a linha no sentido da volta; delta de amostras cruzando a linha nos dois sentidos.
- `tests/ui-physics.test.ts`: resumo do HUD com volta/melhor volta e `formatLapTime`.
- `tsc --noEmit` e `npm run build` limpos; `npm test`: 1167 testes, 1165 passam, 0 falham, 2 `todo`.
- Chrome headless + SwiftShader sobre a cena real (página temporária, removida): vista aérea da volta em lágrima com o Pirulito no miolo, largada na subida olhando o obelisco, e o hairpin no fim da descida. A captura pegou e corrigiu dois defeitos: a fita do asfalto espelhada (normal para baixo implicava culling pelo sentido de volta novo — corrigido o winding) e a cabeça do refletor orbitando o poste (rotação sobre a origem do grupo — geometria centrada + posição no mesh).

## Limites conhecidos

- Não verificado em GPU real nem dirigindo pelo app: o equilíbrio sol × luzes de estúdio × PMREM é o mesmo ajuste provisório do ADR-26 item 10.
- Os prédios de fundo são caixas com a fachada esticada (leitura de horizonte, não de rua); as árvores são low-poly instanciadas de propósito.
- O hairpin é apertado de propósito (~21–26 m de raio); se ficar impossível para os carros mais pesados, é o primeiro ponto a rever.

## Revisar quando

o mantenedor aprovar o circuito em GPU real (aí remover a cidade adormecida), o hairpin travar os carros pesados, ou o circuito ganhar setores/pit lane.
