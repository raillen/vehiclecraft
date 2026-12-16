# C++ Game Kit — padrão de games em C++ (qualquer estilo)

**TL;DR:** kit próprio para desenvolver games em C++23 **sem game engine**:
simulação determinística própria em 120 Hz, render Filament, janela e
entrada SDL3, UI RmlUi sobre Filament, rede e Steam só atrás de fronteiras
explícitas. Registrado no ADR-34 do VehicleCraft e sempre carregado pela
skill `cpp-game-development`.

## Exemplo mínimo

```bash
cpp-game-kit/scripts/verify.sh            # verifica o template deste kit
cpp-game-kit/template/build/verify/game-app --frames 120 --backend vulkan
cpp-game-kit/template/build/verify/game-server --steps 120
```

Deve imprimir `game-app: backend=vulkan frames=120 ...` e sair com código 0.

## Quando usar

Qualquer jogo novo em C++ deste ecossistema — corrida, arcade, sim-cade ou
outro gênero. A física de direção é um perfil de parâmetros sobre o núcleo;
o kit não assume gênero.

## Mapa

| Pasta | O que é |
|---|---|
| `template/` | Esqueleto completo e compilável: `source/sim`, `source/render`, `source/platform`, `source/app`, `source/server`, `tests/` |
| `toolchain/` | Toolchain provada (não editar sem ADR): `setup.sh`, `clang-libcxx.cmake`, `dependencies.cmake` — Filament 1.82.0 pré-compilado, libc++ 18, dependências fixadas por URL+SHA256 via FetchContent |
| `agents/` | Agentes `cpp-game-scaffolder`, `cpp-game-implementer`, `cpp-game-reviewer` (copiar para o diretório de agentes do harness) |
| `scripts/verify.sh` | Formato + build estrito + clang-tidy + testes + ASan/UBSan + checagem de includes do sim |
| Skill | `.agents/skills/cpp-game-development/` (no repo VehicleCraft): stack, layout, determinismo, paridade de física, contrato de assets, checklist |

## Começar um jogo novo

Copie **template e toolchain** — o template sozinho não compila fora do repo:

```bash
cp -r cpp-game-kit/template ~/meu-jogo
cp -r cpp-game-kit/toolchain ~/meu-jogo/toolchain
cd ~/meu-jogo
cmake -S . -B build -G Ninja \
  --toolchain toolchain/clang-libcxx.cmake \
  -DVEHICLECRAFT_CPP_KIT_ROOT="$PWD"
cmake --build build
ctest --test-dir build --output-on-failure
./build/game-app --frames 120 --backend vulkan
```

Dentro deste repo, o padrão é o preset: `cmake --preset clang-libcxx`
(a toolchain é encontrada pela variável `VEHICLECRAFT_CPP_KIT_ROOT`, cujo
padrão é o diretório pai do template).

Requisitos de sistema (Linux): Clang 18 e CMake 3.28+ com Ninja no `PATH`;
a toolchain instala Filament, libc++ 18, clang-tidy e clang-format sem root
em `~/.cache/vehiclecraft-cpp` (`toolchain/setup.sh`). SDL3, RmlUi, JSON e
Catch2 são baixados com hash fixo na primeira configuração. Sem GPU, use
Vulkan com Mesa lavapipe ou o backend OpenGL offscreen (abaixo).

## Spikes pendentes (não são premissas — validar antes de construir em cima)

1. **OpenGL em janela:** o backend OpenGL do Filament falha com `BadMatch`
   do GLX ao apresentar numa janela X11 do XWayland (medido em 15/12/2026;
   o Vulkan apresenta na mesma janela). Por isso o template renderiza
   OpenGL offscreen. Caminhos a provar: janela Wayland do SDL3 (superfície
   wl_surface/EGL) ou plataforma EGL própria do Filament.
2. **Windows e macOS:** não verificados. A mesma toolchain (Clang+libc++)
   é o caminho, mas Filament/SDL3/RmlUi precisam de build provado por SO.
3. **Web:** Emscripten é fase futura (ADR-34); nada do template foi
   exercitado em WASM.
4. **Rede:** dois processos trocando poses (predição/reconciliação próprias
   sobre GameNetworkingSockets) ainda não foram exercitados.
5. **Steam:** `PlatformServices` nasce com impl Stub; o SDK real entra
   atrás da interface, sem vendorizar, com AppID de teste (480).

## Regras que o kit carrega

- Sim puro e determinístico (sem IO/relógio/rede/GPU/SDK dentro do núcleo),
  passo fixo de 120 Hz em `double`, `-ffp-contract=off`, nunca `-ffast-math`.
- RAII em toda fronteira, erros tipados com `std::expected`, sem
  `new`/`delete` crus, sem cast C, sem número mágico solto.
- Referência GPL (clones de jogos comerciais) só como comportamento
  observável — nunca cópia de código (ver `references/physics-parity.md`
  da skill).
- Nomes completos, funções de um propósito, módulos removíveis
  (`engineering-standards`).
- Contrato com o gerador: GLB + JSON de veículo (`vehiclecraft.vehicle`
  v1) + JSON de circuito (`vehiclecraft.circuit` v1), versionados dos dois
  lados (ADR-34 e `references/asset-contract.md` da skill).
