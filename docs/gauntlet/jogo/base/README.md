# Base do gauntlet do jogo (candidata — J00)

Base visual (JPEG) e de benchmark (JSON) gerada pela onda J00 com `game/scripts/capture-matrix.py --update-base` e `vehiclecraft-game --benchmark`. Ela vira base aprovada quando o veredito da J00 não apontar defeito nela.

## `sentinelas/` — capturas (26 JPEGs, Vulkan)

Matriz `sentinelas` a 1280×720 (menu, 3 carros × 2 estilos × direção em chase/hood/orbit + pausa) e `hud-demo.jpg` a 2000×1125. Os PNGs originais ficam em `captures/jogo/sentinelas/<data-hora>/` (fora do git); a folha de contato desta geração está em `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/sentinelas-contato.jpg`.

**Limites de `--compare`** (e por quê):
- **diferença média absoluta por canal ≤ 3,0** (em 0–255): absorve a compressão JPEG da base e o serrilhado do rasterizador sem mascarar alterações sutis de iluminação, sombras ou carros.
- **fração de pixels com diferença máxima de canal > 40/255 ≤ 1%**: pega mudança localizada (carro, câmera, HUD) que a média global diluiria.

Falha também (código 1) quando falta a base ou a resolução muda. `--update-base` regrava os JPEGs.

Prova de detecção registrada no `RELATORIO-3.md` (`contato/regressao-plantada.txt`): um desvio global `+4` em cópia transitória de `direcao_chase_car.evo-sedan_arcade.png` deu média `4,192` (limite `3,0`, saída `1`), e uma faixa magenta `1280×140` deu média `25,120` com `19,445%` dos pixels acima de 40 (limite `1,0%`, saída `1`); restaurada a captura limpa, o `--compare` voltou a passar `26/26` (pior média `1,589` e `0,107%` `> 40`), e `--base-dir` inexistente também saiu com código `1`.

## `benchmark/` — linha de base (Release, 5 repetições)

| Arquivo | Backend | FL | Resolução | Carro × estilo |
|---|---|---|---|---|
| `min_opengl-fl1_1280x720_evo-sedan_arcade.json` | OpenGL | 1 | 1280×720 | `car.evo-sedan` × arcade |
| `min_opengl-fl1_1280x720_evo-sedan_simcade.json` | OpenGL | 1 | 1280×720 | `car.evo-sedan` × simcade |
| `min_opengl-fl1_1280x720_opala_arcade.json` | OpenGL | 1 | 1280×720 | `car.opala` × arcade |
| `min_opengl-fl1_1280x720_popular-classico_arcade.json` | OpenGL | 1 | 1280×720 | `car.popular-classico` × arcade |
| `high_vulkan-fl3_1920x1080_evo-sedan_arcade.json` | Vulkan | 3 | 1920×1080 | `car.evo-sedan` × arcade |
| `high_vulkan-fl3_1920x1080_evo-sedan_simcade.json` | Vulkan | 3 | 1920×1080 | `car.evo-sedan` × simcade |

Esquema JSON `1` documentado em `docs/game/README.md`. `load_average` registra `[inicio_1min, fim_1min]` em cada repetição (com `carga_alta` se passar de `limite_carga_alta = 1.2` e `agregado.carga_aceitavel`), além de `"preset_visual": "desempenho"` explícito em `config` durante a mitigação provisória de B-03 até a J05. Na linha de base da J00.3 (código `12f15c6`), todas as 6 configurações foram colhidas em Release `-O2` com máquina livre (`load_average` `0,40–1,18`, `carga_aceitavel: true`, `volta_completa: true`, `frames_skipped: 0`) e reprodutibilidade conferida dentro de `±3%` no pior sentido (`−3,54%` a `−0,41%`). Nota de proveniência (`D-M6`): o sufixo `-dirty` em `"commit": "12f15c665ad5-dirty"` reflete modificações WIP pré-existentes e fora do escopo em `src/generators/ground/car/` na árvore do `main`.
