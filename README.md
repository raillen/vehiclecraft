# VehicleCraft Studio

Estúdio web para gerar veículos 3D procedurais, modulares, determinísticos e exportáveis. Irmão do [PropCraft](https://github.com/raillen/propcraft) (props), [PolyCraft](https://github.com/raillen/polycraft) (edifícios) e [RetroCraft](https://github.com/raillen/retrocraft) (personagens).

## Estado (v0.2.0)

- **Família implementada:** `ground.car` — hatch, sedã/cupê, perua, SUV e picape, com 2, 3, 4 ou 5 portas; 113 parâmetros, 29 presets, LOD0–2, 3 estilos (PBR realista, Estilizado HQ, Retrô PS1).
- **Dirigir (desligado no estúdio em 18/12/2026: `DRIVE_MODE_ENABLED = false` em `src/model/settings.ts`):** botão "Dirigir" leva o carro ao Circuito do Pirulito (ADR-27): volta fechada de ~896 m em volta da Praça Sete — o obelisco no miolo gramado, meio-fios vermelhos/brancos, guarda-corpo, arquibancada, refletores, prédios de fundo com as fachadas-kit (`public/facades/`) e, no relevo BHMap da Prefeitura, a descida da Av. Afonso Pena até o hairpin sudeste e a subida de volta (variação de ~11 m na volta); sol com sombras que segue o carro e céu em domo. A cidade aberta do ADR-26 fica no código como caminho de volta, fora do modo Dirigir. Em tela cheia como micro jogo (ADR-25): HUD de corrida (conta-giros com luzes de troca, TCS/ABS/ESC, quatro pneus, deriva e divisão de tração, radar G, minimapa e volta/melhor volta cronometradas), `Esc` pausa (menu com estilo de direção Arcade/Sim-cade — ADR-30 —, som e câmera) e só "Sair" volta ao estúdio; câmera de perseguição com olhar livre pelo mouse; W/↑ acelera, S/↓ freia e dá ré, A D/← → viram, Espaço/Shift freio de mão; som do motor e de pneus/freios sintetizado por carro (ADR-22/ADR-32, switch e volume no menu de pausa; o mesmo som segue a puxada na sala de dinamômetro).
- **Animação:** portas, capô, porta-malas/tampa/caçamba, teto solar, esterço, giro das rodas e luzes (baixo, alto, freio, ré, setas, pisca-alerta, neblina) e uma manobra de 16 s (zigue-zague, reta, drift e retorno ao ponto de partida) com a câmera acompanhando — botão ▶ (volta e vitrine, com loop e play/pause), aba "Animação" e comandos `pose.*`; 16 clipes padrão no GLB.
- **Pintura:** brilhante, metálica, perolizada, acetinada, fosca, cromo e camaleão, mais envelopamentos (faixas, degradê, carbono, camuflado).
- **Interface e câmera:** barra superior com métricas inline, busca instantânea (`Ctrl+K` ou `/`) por modelos e parâmetros, temas claro/escuro e `Exportar 3D`; viewport com projeção `Perspectiva / Orto`, navegação `Pan / Orbit`, bússola `N/E/S/W`, captura PNG, modo `Ocultar UI` (`U` ou `Esc`), 6 abas (`Modelos`, `Carroceria`, `Equipamentos`, `Chassi`, `Pintura`, `Animação`), modal *Ficha técnica* comparativo e *Sala de dinamômetro 3D* (`Dinamômetro` no dock); modo *Dirigir* com HUD ao vivo (velocidade, marcha, giro e aderência).
- **Módulos compartilhados:** `wheel-set`, `lights`, `glazing`, `powertrain`, `chassis`, `suspension`, `seating`.
- **Exportação:** GLB 2.0 com hierarquia de pivôs, animações, mapas de cor/normal/metalicidade e extensões de clearcoat, iridescência e emissão + receita JSON reimportável.
- **Inspeção diegética:** pontos discretos sobre o viewport (portas, capô, rodas, faróis…) — hover mostra o nome, clique abre Inspecionar/Abrir·Fechar; botão "Pontos de inspeção" na barra de câmera liga/desliga.
- **API:** 31 comandos headless (inclui `physics.describe` e `physics.dyno`); a UI é cliente do registro.
- **Catálogo documentado:** 14 famílias com prioridade P0–P3 ([catálogo](docs/vehicles/README.md)).
- **Game nativo em C++:** o jogo separado do estúdio ganhou kit próprio em C++23 + Filament + SDL3 ([cpp-game-kit](cpp-game-kit/README.md), [ADR-34](docs/decisoes/adr-34-stack-cpp-filament.md)); o gerador de veículos segue em TS, e o porte dele para C++ ([roadmap](docs/roadmap/gerador-cpp.md)) está adiado pelo [ADR-35](docs/decisoes/adr-35-geometria-solida-manifold.md), que traz o Manifold em WASM para motor, parte de baixo e interior. O ADR-33 (Rust) está substituído e o kit Rust foi removido.

Detalhes e pendências: [ROADMAP](ROADMAP.md).

## Comandos

```bash
./run.sh                 # atalho rápido: exporta/compila se precisar e abre o jogo C++ (Release)
./run.sh estudio         # sobe o estúdio web em http://127.0.0.1:3020
./run.sh tudo            # sobe o estúdio web e o jogo C++ juntos (ver ./run.sh --help)

npm install
npm run dev        # http://127.0.0.1:3020
npm test           # testes headless (node --test via tsx), incluindo golden de geometria/materiais
GOLDEN_UPDATE=1 npx tsx --import ./tests/setup-solid-kernel.ts --test tests/golden.test.ts   # regrava o golden quando a mudança visual é intencional
npx tsx scripts/measure.ts                            # triângulos por LOD, tamanho do GLB e tempo de bake
npx tsx scripts/fetch-bh-streets.ts                   # baixa as camadas do BHMap e as ruas do OSM (rede)
npx tsx scripts/generate-track.ts                     # gera a cidade do Dirigir a partir de docs/research/pista-bh/
npx tsx scripts/spike-manifold.ts                     # spike do ADR-35: bloco de motor com Manifold (tempo e determinismo)
npm run typecheck
npm run build      # typecheck + bundle em dist/
npm run preview
npm run deploy     # build + publica dist/ na branch gh-pages (GitHub Pages)
# Capturas WebGL de verificação (Chrome + SwiftShader; dev server rodando):
node scripts/capture.mjs --out captures --shot car.compacto-moderno:side --shot car.hot-hatch:three-quarter
```

Vistas da captura: `side`, `front`, `back`, `top` (ortográficas, comparáveis a blueprint), `three-quarter`, `rear-three-quarter`, `interior` e `cabin` (olho do motorista); `--hide <peça,prefixo*>` isola defeitos; o 4º campo do `--shot` abre tudo (`1`) ou só um pivô (ex.: `car.tuner-rx7:front:0:headlamps`); `--patch '{"chave":valor}'` altera parâmetros do preset.

Requer Node `^20.19` ou `>=22.12`.

## Jogo nativo (C++)

Game de direção em C++23 (Filament + SDL3 + RmlUi, sem engine) em [`game/`](game/) — ADR-34. Ele consome os GLBs exportados pelo estúdio pelo contrato `vehiclecraft.vehicle`/`vehiclecraft.circuit` v1; especificação, comandos e limitações em [docs/game/README.md](docs/game/README.md).

```bash
npm run game:assets   # exporta carros + circuito para game/assets/generated/
cmake -S game -B game/build -G Ninja --toolchain "$PWD/cpp-game-kit/toolchain/clang-libcxx.cmake"
cmake --build game/build
./game/build/vehiclecraft-game        # janela interativa
bash game/scripts/verify.sh           # formato, build estrito, tidy, testes, sanitizers
```

## Uso pela API

No navegador, `window.__VEHICLECRAFT_AGENT__.dispatch('<comando>', input)`. Exemplos:

```js
dispatch('preset.apply', { presetId: 'car.hot-hatch' });
dispatch('part.select', { key: 'wheels.rimStyle', value: 'mesh' });
dispatch('asset.getPivots', { role: 'wheel-steer' });
dispatch('pose.set', { pose: { pivots: { 'door.front.left': 60 }, lights: { 'low-beam': true } } });
dispatch('asset.export', { format: 'glb' });
```

Lista completa com esquemas: `registry.list()`.

## Documentação

- [AGENTS.md](AGENTS.md) — constituição e papéis de subagente.
- [docs/](docs/README.md) — arquitetura, clean code, ADRs, fundação, fichas de módulos e famílias, materiais.
- [cpp-game-kit/](cpp-game-kit/README.md) — kit do game em C++ (template, agentes, toolchain e `scripts/verify.sh`); skill mestre em `.agents/skills/cpp-game-development/`.
- [docs/game/](docs/game/README.md) — o jogo nativo em `game/`: como rodar, o contrato com o estúdio, camadas e verificação.
- [ROADMAP.md](ROADMAP.md) · [CHANGELOG.md](CHANGELOG.md) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
