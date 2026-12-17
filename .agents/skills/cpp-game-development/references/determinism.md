# Determinismo — o contrato do sim

Mesma entrada, mesma saída, **bit a bit**, em qualquer máquina e compilador
suportado. É o que permite servidor autoritativo segurando predição do cliente.

## Regras

1. **Passo fixo:** 120 Hz em `double`. O relógio vive fora do sim; quem dirige
   acumula o tempo real com clamp (nunca mais que o orçamento do laço) e chama
   `stepSimulation` um número inteiro de vezes. Tempo variável nunca entra.
2. **Sem contração FMA:** `-ffp-contract=off` em todos os alvos (a toolchain já
   impõe). Medido em 15/12/2026: com FMA ligada, a mesma expressão que devia
   dar 0 deu `0x1p-54`. Nunca `-ffast-math` em nada que toque o sim.
3. **Sem aleatoriedade crua:** nada de relógio, endereço ou `rand` sem seed.
   Semente derivada de forma estável por (seed, dono, versão do dono,
   componente), como no gerador TS.
4. **Sem ordem observável de hash:** `unordered_map` só onde a ordem de
   iteração não aparece em estado, rede ou arquivo.
5. **Transcendentais com critério:** `sin`/`cos`/`atan2` podem variar entre
   bibliotecas matemáticas. No caminho de lockstep/predição, prefira
   aritmética elementar; onde a transcendental for inevitável, o servidor
   autoritativo reconcilia e o teste de paridade registra a tolerância.

## Como provar

- Teste de determinismo: rode duas vezes a mesma sequência e compare **bits**
  (`memcmp` do estado), não valores aproximados.
- Valor conferido à mão: pelo menos um caso com conta fechada fora do código
  (ex.: um passo a aceleração plena a partir do repouso).
- Vetores dourados TS→C++: onde o modelo for o mesmo, tolerância zero;
  onde divergir por arquitetura (JS×C++), a diferença entra no relatório
  com o motivo, nunca como "quase igual" silencioso.

## Consequência prática

O sim não inclui SDL, Filament, RmlUi, JSON, rede nem Steam — o
`scripts/verify.sh` do kit barra esses includes em `source/sim` (e no
servidor). Entrada de rede/disco chega validada na borda e vira
`SimulationInput`/estado por valor.
