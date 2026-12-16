# Base do gauntlet do jogo (candidata — J00)

Base visual (JPEG) e de benchmark (JSON) gerada pela onda J00 com `game/scripts/capture-matrix.py --update-base` e `vehiclecraft-game --benchmark`. Ela vira base aprovada quando o veredito da J00 não apontar defeito nela.

## `sentinelas/` — capturas (26 JPEGs, Vulkan)

Matriz `sentinelas` a 1280×720 (menu, 3 carros × 2 estilos × direção em chase/hood/orbit + pausa) e `hud-demo.jpg` a 2000×1125. Os PNGs originais ficam em `captures/jogo/sentinelas/<data-hora>/` (fora do git); a folha de contato desta geração está em `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/sentinelas-contato.jpg`.

**Limites de `--compare`** (e por quê):
- **diferença média absoluta por canal ≤ 6,0** (em 0–255): absorve a compressão JPEG da base e o serrilhado do rasterizador; entre duas corridas + JPEG o ruído medido ficou ≤ 1,75.
- **fração de pixels com diferença máxima de canal > 40/255 ≤ 1%**: pega mudança localizada (carro, câmera, HUD) que a média global diluiria; o ruído medido ficou ≤ 0,16%.

Falha também (código 1) quando falta a base ou a resolução muda. `--update-base` regrava os JPEGs.

Prova de detecção registrada no RELATORIO-1: uma faixa rosa plantada no topo de `direcao_chase_car.evo-sedan_arcade.png` deu média 25,530 e 19,575% dos pixels acima de 40 (reprovado); restaurada a captura, voltou a passar.

## `benchmark/` — linha de base (Release, 5 repetições)

| Arquivo | Backend | FL | Resolução | Carro × estilo |
|---|---|---|---|---|
| `min_opengl-fl1_1280x720_evo-sedan_arcade.json` | OpenGL | 1 | 1280×720 | `car.evo-sedan` × arcade |
| `min_opengl-fl1_1280x720_evo-sedan_simcade.json` | OpenGL | 1 | 1280×720 | `car.evo-sedan` × simcade |
| `min_opengl-fl1_1280x720_opala_arcade.json` | OpenGL | 1 | 1280×720 | `car.opala` × arcade |
| `min_opengl-fl1_1280x720_popular-classico_arcade.json` | OpenGL | 1 | 1280×720 | `car.popular-classico` × arcade |
| `high_vulkan-fl3_1920x1080_evo-sedan_arcade.json` | Vulkan | 3 | 1920×1080 | `car.evo-sedan` × arcade |
| `high_vulkan-fl3_1920x1080_evo-sedan_simcade.json` | Vulkan | 3 | 1920×1080 | `car.evo-sedan` × simcade |

Esquema JSON `1` documentado em `docs/game/README.md`. `load_average` dentro de cada JSON registra o 1 min do início e do fim de cada repetição; a máquina tinha load 5,7–8,2 durante a coleta (ver RELATORIO-1). `gpu_ms` foi preenchido pelo `FrameInfo.gpuFrameDuration` nos dois backends. Serve de base para o portão de p99 ±3%.
