# Backlog do gauntlet do jogo

Estados: `aberta`, `em andamento`, `estacionada`, `fechada`. A ordem só muda por dependência técnica ou por defeito de base achado pelo juiz; o motivo fica em [Reordenações](#reordenações).

Razão da ordem: medir antes de otimizar, refatorar antes de espalhar, e o perfil mínimo antes do visual alto.

| Onda | Slug | Estado | Escopo | Depende de | Pedidos |
|---|---|---|---|---|---|
| J00 | infraestrutura | em andamento | Passo 0; `CMakePresets.json` (Debug, Release, RelWithDebInfo, Sanitizer, TSan); `--benchmark` com JSON; script de capturas por matriz com comparação contra `base/`; contadores de render; cppcheck + TSan no `verify.sh`; `.prumo/escape-hatches.json`. O juiz faz a auditoria de linha de base nos 12 critérios. Plano: [ondas/J00-infraestrutura/PLANO.md](ondas/J00-infraestrutura/PLANO.md) | — | P1, P4, P5, P8 |
| J01 | pesquisa | em andamento (paralela à J00) | Hardware de 2014; Filament em hardware fraco; técnicas de orçamento; referências visuais. **Saída: limites numéricos do orçamento, com fonte.** Plano: [ondas/J01-pesquisa/PLANO.md](ondas/J01-pesquisa/PLANO.md) | — | P1, P2 |
| J02 | decomposicao-app | aberta | `game-application.cpp` (2151 linhas) vira módulos coesos, sem mudar comportamento: capturas e benchmark idênticos. Inclui os demais arquivos fora do `sim` acima de 350 linhas (ver nota 1) | J00 | P8 |
| J03 | opengl-janela | aberta | Spike → solução do `BadMatch` do GLX sob XWayland; matriz Vulkan × OpenGL | J00 | P1 |
| J04 | orcamento-carro | aberta | Atlas de texturas, fusão por material, LODs pelo contrato (ADR + bump se preciso), clearcoat por preset | J01, J02 | P1, P2 |
| J05 | escalabilidade | aberta | Presets baixo, médio e alto (o PLANO da J05 define o médio, que o README do trilho não traz; lacuna apontada pela J01); resolução dinâmica; sombras (cascatas, tamanho, atualização por célula); pacing | J01, J03 | P1, P2 |
| J06 | grafico-mundo | aberta | Céu e IBL (resolver o ruído do KTX), pista PBR assada, cenário, pós-processamento barato, color grading | J05 | P2 |
| J07 | grafico-carro | aberta | Pintura, vidro, cromo, pneus, sombra de contato, reflexos, por preset | J04, J05 | P2 |
| J08 | fisica-dirigibilidade | aberta | Lacunas P1/P2 do backlog de física; **só sim-cade** (P9), em todos os carros; aceites numéricos novos na handling-spec. Inclui dividir os arquivos do `sim` acima de 350 linhas (nota 1) | J00 | P3 |
| J09 | fisica-robustez | aberta | Só sim-cade (P9). Colisão com muros (hoje 3 círculos), voo e pouso, superfícies, casos limite; custo do passo do sim medido | J08 | P3 |
| J10 | sensacao | aberta | Câmeras, áudio (voz do elétrico), latência de entrada (mediana ~15 ms e máximo ≤ 30 ms a 60 Hz FIFO), custo do HUD RmlUi | J02 | P2, P3 |
| J11 | arcade | estacionada (P9) | Dirigibilidade e sensação do arcade em todos os carros. Só começa quando J00–J10 estiverem fechadas | J10 | P3, P9 |
| final | auditoria-global | aberta | Todos os critérios, matriz completa (também a cada 3 ondas fechadas) | todas | todos |

## Notas da auditoria do orquestrador (16/12/2026)

1. **Arquivos acima de 350 linhas** (limite do CLEAN_CODE), medidos com `wc -l` no commit `2f4bde4`:

   | Arquivo | Linhas | Onda que divide |
   |---|---|---|
   | `source/app/src/game-application.cpp` | 2151 | J02 |
   | `tests/handling.test.cpp` | 1184 | J08 |
   | `source/sim/src/drive-physics.cpp` | 911 | J08 |
   | `source/sim/src/drive-dynamics-step.cpp` | 818 | J08 |
   | `source/render/src/track-scene.cpp` | 579 | J02 |
   | `source/world/src/vehicle-contract.cpp` | 557 | J02 |
   | `source/audio/src/drive-audio.cpp` | 512 | J02 (ou J10, se a J02 estourar) |
   | `source/session/src/driving-session.cpp` | 430 | J02 |
   | `source/render/src/render-engine.cpp` | 428 | J02 |
   | `tests/race-hud.test.cpp` | 397 | J02 |
   | `source/render/src/race-hud-elements.cpp` | 379 | J02 |
   | `source/world/src/circuit-contract.cpp` | 372 | J02 |

   Os arquivos do `sim` ficam para a J08 porque mexer neles exige as skills de física e a guarda do determinismo bit a bit, que a J08 já carrega.
2. **Número de desempenho anterior não vale** como base: o build não tinha `CMAKE_BUILD_TYPE` (efetivamente `-O0`).
3. A única GPU disponível é uma RTX 3060; todo número do perfil mínimo é proxy (README › Perfil de hardware alvo).

## Reordenações

Nenhuma ainda.

**Regra do P9 (16/12/2026):** até a J11, o arcade não recebe ajuste, recurso novo nem retune. Ele vale como **não-regressão**: os testes do arcade que existem continuam verdes, e uma mudança comum aos dois estilos (por exemplo, colisão ou pouso) não pode quebrá-lo. Se uma correção do sim-cade obrigar a mexer no arcade, o implementador para e registra em BLOQUEIOS.
