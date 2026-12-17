# Base do gauntlet do jogo (candidata — J00)

Base visual (JPEG) e de benchmark (JSON) gerada pela onda J00 com `game/scripts/capture-matrix.py --update-base` e `vehiclecraft-game --benchmark`. Ela vira base aprovada quando o veredito da J00 não apontar defeito nela.

## `sentinelas/` — capturas (26 JPEGs, Vulkan)

Matriz `sentinelas` a 1280×720 (menu, 3 carros × 2 estilos × direção em chase/hood/orbit + pausa) e `hud-demo.jpg` a 2000×1125. Os PNGs originais ficam em `captures/jogo/sentinelas/<data-hora>/` (fora do git); a folha de contato desta geração está em `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/sentinelas-contato.jpg`.

**Limites de `--compare`** (e por quê):
- **diferença média absoluta por canal ≤ 3,0** (em 0–255): absorve a compressão JPEG da base e o serrilhado do rasterizador sem mascarar alterações sutis de iluminação, sombras ou carros.
- **fração de pixels com diferença máxima de canal > 40/255 ≤ 1%**: pega mudança localizada (carro, câmera, HUD) que a média global diluiria.

Falha também (código 1) quando falta a base ou a resolução muda. `--update-base` regrava os JPEGs.

Prova de detecção registrada no RELATORIO-2: um bloco magenta plantado em cópia transitória de `direcao_chase_car.evo-sedan_arcade.png` deu média `12,297` (limite `3,0`) e `8,339%` dos pixels acima de 40 (limite `1,0%`, saída 1); removida a planta, o `--compare` sobre a matriz fresca voltou a passar 26/26 (pior média `1,402` e `0,064%` > 40).

## `benchmark/` — linha de base (Release, 5 repetições)

| Arquivo | Backend | FL | Resolução | Carro × estilo |
|---|---|---|---|---|
| `min_opengl-fl1_1280x720_evo-sedan_arcade.json` | OpenGL | 1 | 1280×720 | `car.evo-sedan` × arcade |
| `min_opengl-fl1_1280x720_evo-sedan_simcade.json` | OpenGL | 1 | 1280×720 | `car.evo-sedan` × simcade |
| `min_opengl-fl1_1280x720_opala_arcade.json` | OpenGL | 1 | 1280×720 | `car.opala` × arcade |
| `min_opengl-fl1_1280x720_popular-classico_arcade.json` | OpenGL | 1 | 1280×720 | `car.popular-classico` × arcade |
| `high_vulkan-fl3_1920x1080_evo-sedan_arcade.json` | Vulkan | 3 | 1920×1080 | `car.evo-sedan` × arcade |
| `high_vulkan-fl3_1920x1080_evo-sedan_simcade.json` | Vulkan | 3 | 1920×1080 | `car.evo-sedan` × simcade |

Esquema JSON `1` documentado em `docs/game/README.md`. `load_average` registra `[inicio_1min, fim_1min]` em cada repetição (com `carga_alta` se passar de `limite_carga_alta = 4.0` e `agregado.carga_aceitavel`). Na linha de base da J00.2 (pós-`3d661ec`, `--benchmark` com mitigação provisória `VisualQualityPreset::Performance` para B-03 até a J05), todas as 6 configurações foram colhidas em Release `-O2` com máquina livre (`load_average` `1,49–2,09`, `carga_aceitavel: true` e `volta_completa: true`), mantendo `gpu_ms` preenchido pelo `FrameInfo.gpuFrameDuration` nos dois backends para o portão de p99 ±3%. Nota de proveniência (`D-M6`): os arquivos foram colhidos imediatamente antes do commit único da J00.2 sobre a base `11bf559` e por isso estampam `"commit": "11bf55945e55-dirty"` em vez de ocultar modificações locais.
