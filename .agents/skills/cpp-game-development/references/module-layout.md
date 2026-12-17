# Layout de módulos — C++ Game Development

```
projeto/
├── CMakeLists.txt                # alvos da árvore abaixo; flags estritos só nos alvos próprios
├── CMakePresets.json             # preset clang-libcxx (toolchain do kit)
├── .clang-format / .clang-tidy   # formato e análise do kit
├── source/
│   ├── sim/                      # game-simulation: núcleo determinístico (sem IO/render/rede)
│   │   └── simulation.hpp/.cpp   # passo fixo 120 Hz em double, entrada/saída por valor
│   ├── platform/                 # game-platform: interface PlatformServices + Stub
│   │   └── platform-services.hpp/.cpp
│   ├── render/                   # game-render: wrapper RAII do Filament (gltfio entra aqui)
│   │   └── render-engine.hpp/.cpp
│   ├── app/                      # game-app: janela SDL3, loop, composição explícita
│   │   └── main.cpp
│   └── server/                   # game-server: binário headless, linka só o sim
│       └── main.cpp
├── tests/                        # Catch2: determinismo e valores conferidos à mão
├── toolchain/                    # cópia de cpp-game-kit/toolchain quando fora do repo
└── scripts/verify.sh             # formato, build estrito, clang-tidy, testes, ASan/UBSan, includes
```

Módulos futuros ocupam pastas irmãs com o mesmo contrato (ex.: `source/net/`
para transporte/predição, `source/audio/` para a síntese). Nada de pasta
genérica `utils`/`helpers`.

## Direção de dependências (nunca ao contrário)

```
app ──► render (lê estado do sim, nunca escreve nele)
 │        ▲
 │        └── sim ◄── server (sem render, sem UI, sem janela)
 ├──► platform        (Steam/Stub isolados; gameplay chama a interface)
 └──► sim             (app alimenta entrada e passo; o sim não sabe quem chamou)
```

- `sim` não depende de **nada** além da biblioteca padrão: nada de SDL,
  Filament, RmlUi, JSON, rede ou Steam nos includes (o `verify.sh` barra).
- `render` recebe snapshots/estado por valor; nunca chama o sim.
- `app` é a única composição explícita (um ponto só), como manda o padrão de engenharia.
- Fronteiras externas (rede, Steam, disco, GLB, JSON) são validadas na borda e
  convertidas para tipos do domínio; erro tipado com `std::expected`, nada de
  exceção atravessando o núcleo nem de `new`/`delete` crus.

## Nomes (herda `engineering-standards` + `lang-cpp`)

- Funções com verbo (`stepSimulation`, `createRenderEngine`), valores com substantivo, booleanos com `is/has/can` (`isHandbrakeEngaged`).
- Sem abreviação: nada de `cfg`, `msg`, `pos` como nome.
- Constantes com significado (orçamentos, limites do modelo) nomeadas — nada de número mágico solto.
- Um arquivo, um assunto; o resto do módulo fica escondido atrás do `.hpp`.
