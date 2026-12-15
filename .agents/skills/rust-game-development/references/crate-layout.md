# Layout de workspace — Rust Game Development

```
workspace/
├── Cargo.toml                 # members + [workspace.lints] (clippy deny unwrap/expect)
├── rust-toolchain.toml        # canal pinado
├── clippy.toml                # allow-unwrap-in-tests = true
├── crates/
│   ├── sim/                   # vc-sim: núcleo determinístico (sem IO/render/rede)
│   │   └── src/lib.rs         # #![forbid(unsafe_code)]
│   ├── world/                 # vc-world: GLB, pistas, terreno, dados de sessão
│   ├── render/                # vc-render: pipeline wgpu (mundo 3D)
│   ├── game/                  # vc-game: loop, câmeras, replay, regras da partida
│   ├── net/                   # vc-net: Lightyear client/server, snapshots
│   ├── platform/              # vc-platform: trait PlatformServices + impl Steam/Stub
│   ├── app/                   # vc-app: casca GPUI + gpui-kit, telas, HUD
│   └── server/                # vc-server: binário headless autoritativo
└── scripts/verify.sh          # fmt --check, clippy -D warnings, test, build
```

## Direção de dependências (nunca ao contrário)

```
app ──► game ──► world ──► sim
 │        │         ▲
 │        └──► render┘ (render lê estado do sim, nunca escreve nele)
 ├──► net ──► sim        (net serializa estado/inputs; sim não sabe que rede existe)
 └──► platform           (Steam/Stub isolados; gameplay chama a trait)
server ──► sim + net     (sem render, sem UI, sem GPUI)
```

- `sim` não depende de **nada** além da matemática (`glam` quando precisar de vetor — ou tipos próprios `f64`).
- `render` recebe snapshots/estado por valor; nunca chama o sim.
- `app` é a única composição explícita (um ponto só), como manda o padrão de engenharia.
- Fronteiras externas (`unknown` de rede, Steam, disco, GLB) validadas na borda e convertidas para tipos do domínio; erro tipado com `thiserror`, nada de `unwrap` fora de teste.

## Nomes (herda `engineering-standards` + `lang-rust`)

- Funções com verbo (`step_simulation`, `choose_facade_kit`), valores com substantivo, booleanos com `is_/has_/can_`.
- Sem abreviação: nada de `cfg` como nome de variável, `msg`, `pos`. (`cfg` de atributo é sintaxe, não nome.)
- Constantes com significado (orçamentos, thresholds) nomeadas — nada de número mágico solto.
