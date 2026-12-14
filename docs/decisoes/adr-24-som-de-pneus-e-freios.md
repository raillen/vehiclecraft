# ADR-24 — Som de pneus e freios: vozes procedurais por velocidade, escorregamento, freio e superfície

- **Status:** aceita (13/12/2026 — decisão do mantenedor registrada na tarefa; evidência em "Evidência")
- **Data:** 13/12/2026
- **Revisar se:** o timbre não agradar ao ouvido do mantenedor, se o custo passar do orçamento do worklet em hardware alvo, ou quando houver áudio posicional por roda (quatro fontes) em vez do conjunto.
- **Relaciona-se com:** [ADR-22](adr-22-som-do-motor.md) (mesma casca de worklet, mesmo switch/volume, mesma filosofia sem amostras) · [ADR-23](adr-23-motor-termodinamico.md) (o mesmo `DriveState` alimenta motor e pneus) · [ADR-21](adr-21-fisica-por-carro.md) (superfícies e `surfaceAt` vêm da pista).

## Contexto

O motor tinha voz própria por carro; pneu e freio estavam mudos. A pesquisa (13/12/2026) levantou bibliotecas e modelos:

- **Ruído pneu/estrada** se decompõe por mecanismo com expoentes de velocidade medidos (Sandberg & Ejsmont, compilados em Bondgraff et al. e no modelo do MITRE): vibração radial da carcaça/blocos 100–500 Hz (~v³), tangencial de bloco >1 kHz (v³–v^5,5), bombeamento de ar 1–3 kHz (v⁴–v⁵), ressonâncias de cavidade/tubo (independentes da velocidade). O modelo do MITRE para o componente de padrão de desenho é ruído modulado pela frequência de passagem dos blocos (`v/pitch`), com sequência de pitches irregular por volta — o chamado tread-pitch noise, separável por order-tracking.
- **Guincho de freio** é vibração auto-excitada por stick-slip/acoplamento de modos do disco e da pastilha: um modo quase senoidal (2–6 kHz típico) que entra e sai conforme pressão, velocidade e temperatura, limitado pelo contato não linear — não é ruído filtrado nem tom fixo de pedal.
- **Patinagem do pneu** (escorregamento lateral/longitudinal) produz o guincho clássico ~800–1.500 Hz mais ruído de banda larga na faixa de 1–2 kHz.

Nenhuma biblioteca mantida em TypeScript implementa isso em tempo real com licença compatível e entrada por estado de condução; amostras gravadas esbarram na mesma rejeição do ADR-22 (não interpolam velocidade/escorregamento/superfície) e em custo de licença. Decisão: sintetizar proceduralmente, com as leis acima como parâmetros.

## Decisão

1. **Voz nova em `core/audio/tire-brake-synthesizer.ts`**, pura e deterministicamente semeada (`<perfil>|tires`), com o mesmo contrato de bloco de 128 do motor:
   - **Textura de rolamento**: ruído branco → passa-baixas Butterworth de corte móvel com a velocidade; ganho `~(v/27,8)^2,2` (dentro dos expoentes medidos).
   - **Tread pitch**: impactos modulados pela fase de passagem dos blocos, com sequência de 24 comprimentos de passo por volta (2,0–3,4 cm) girando como o padrão real; ganho `~(v/27,8)^2,6`.
   - **Cascalho**: rajadas de ruído por distância percorrida (~a cada 12 cm) em passa-faixa de 1,4 kHz; grama abafa (ganhos e corte menores por superfície).
   - **Patinagem**: tom de ~950–1.450 Hz com oscilação lenta ±140 Hz (o warble do guincho real) + harmonia de 2ª ordem fraca, ganho quadrático na severidade, mais ruído em passa-faixa de 1,3 kHz. Severidade vem do excesso de utilização de aderência e do ângulo de deriva medido no estado.
   - **Freio**: ruído passa-faixa de 2,8 kHz sob pressão × velocidade; modo de guincho senoidal por carro (2,6–4,2 kHz semeado) com gate lento (entra/sai como o fenômeno), frequência caindo ~5% com um estado de calor acumulado/friamento, e janela de velocidade (some acima de ~40 m/s).
   - **Superfícies** (`asphalt|curb|gravel|grass` de `surfaceAt`) escalam cada componente por tabela (`design-range`).
2. **Fiação mínima, dono único do áudio**: mensagem `tireBrake` no mesmo worklet (mix 0,7 sob o motor, clamp final), mesmo switch/volume do HUD, stale-timeout compartilhado. O viewport alimenta velocidade real, severidade (utilização de aderência + ângulo de deriva + freio de mão), pressão de freio e superfície a cada quadro no Dirigir — inclusive no modelo arcade, que tem estado mas não tem RPM — e a velocidade dos rolos no dinamômetro.
3. **Sem campo novo em contrato/receita**: como no motor, tudo deriva do estado de condução e da sessão (viewport); o carro exportado não carrega som.

## Alternativas rejeitadas

| Alternativa | Por que não |
|---|---|
| Biblioteca de áudio veicular pronta (JS/TS) | Nenhuma mantida com licença clara sintetiza pneu/freio por estado de condução em tempo real; as existentes são bancos de amostras ou efeitos genéricos. |
| Amostras gravadas (loops de rolamento/freio) | Não interpolam velocidade, escorregamento, superfície nem o carro; peso e licença por faixa. Mesma rejeição do ADR-22. |
| Quatro vozes por roda com pan individual | O estado expõe utilização agregada por eixo; por roda exigiria telemetria nova na física. Fica como evolução se a telemetria nascer. |
| Guicho de freio como tom fixo sob o pedal | O fenômeno real entra/sai com pressão, velocidade e temperatura; tom constante vira alarme. O gate lento + calor reproduzem o comportamento. |

## Consequências e limites

- **Fonte única no conjunto**: pneu/freio não são espacializados por roda (a espacialização do ADR-23 posiciona só a ponteira do escape); o mix entra centrado, sob o motor já espacializado.
- **Sem ABS/derrapagem modelados como áudio separado**: o guincho de patinagem cobre o deslize; travamento de roda em frenagem forte aparece como patinagem + freio, não como voz própria.
- **Superfícies molhadas não existem** na pista (mesmo limite do ADR-22); a tabela de ganhos é `design-range` por literatura, não medição dos nossos pneus virtuais.
- **Custo**: ~6 filtros biquad/passa-baixas + 2 osciladores por amostra; sem medição em hardware fraco (mesma pendência do ADR-22/23).

## Evidência

- **Testes** (`tests/tire-brake-sound.test.ts`, 9): silêncio exato parado e com volume zero; determinismo; crescimento com a velocidade (RMS a 25 m/s > 4× o de 8 m/s); cascalho > 2× asfalto a 12 m/s (medido 4,2×); guincho de patinagem com pico espectral 1,1–1,7 kHz > 20× o vale a 300 Hz (medido 0,049 a 1.450 Hz); banda de freio 2–5 kHz > 5× sem freio (medido 22×); varredura combinada finita e ≤1; sanitização de valores hostis.
- **WAVs de conferência** (`captures/som-pneus-freios/`, fora do commit): cruzeiro a 22 m/s, cascalho a 12 m/s, freio até parar (25→0 m/s), patinagem a 18 m/s com rampa de severidade — RMS 0,05–0,15.
- **Navegador** (3020, headless+SwiftShader): Dirigir e sala de dinamômetro sem erros/warnings novos além do favicon pré-existente (a voz roda no mesmo worklet do motor).
- **Não verificado:** timbre ao ouvido (idem ADR-22), custo em hardware fraco, e a separação por roda. Até a escuta do mantenedor, "soa bem" é hipótese — o verificado é lei de escala, bandas e níveis.
