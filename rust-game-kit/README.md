# Rust Game Kit — padrão de games em Rust (qualquer estilo)

Kit/framework próprio para desenvolver games em Rust **sem game engine**:
simulação determinística própria, render `wgpu`, UI GPUI + gpui-kit,
multiplayer Lightyear e Steam atrás de trait. Registrado no ADR-33 do
VehicleCraft e sempre carregado pela skill `rust-game-development`.

## Quando usar

Qualquer jogo novo em Rust deste ecossistema — corrida, arcade, simcade ou
outro gênero. A física de direção é um perfil de parâmetros sobre o núcleo;
o kit não assume gênero.

## Mapa

| Pasta | O que é |
|---|---|
| `template/` | Workspace Cargo esqueleto: `crates/sim`, `crates/render`, `crates/app`, `crates/server` |
| `agents/` | Agentes `rust-game-scaffolder`, `rust-game-implementer`, `rust-game-reviewer` (copiar para o diretório de agentes do harness) |
| `scripts/verify.sh` | fmt + clippy `-D warnings` + testes + build |
| Skill | `.agents/skills/rust-game-development/` (no repo VehicleCraft): stack, layout, paridade de física, checklist |

## Começar um jogo novo

```bash
cp -r rust-game-kit/template ~/meu-jogo   # ou para dentro do repo alvo
cd ~/meu-jogo
# renomear pacotes (game-sim, game-render, ...) e o título da janela
./scripts/verify.sh                        # fmt/clippy/test/build
```

Requisitos de sistema (Linux, para o `vc-app`/GPUI): bibliotecas de
Wayland/X11 e fontconfig para compilar a casca; o `game-sim` compila em
qualquer lugar (zero dependências).

## Spikes pendentes (não são premissas — validar antes de construir em cima)

1. **GPUI × wgpu**: viewport 3D como textura offscreen num elemento GPUI,
   medindo o custo da cópia por frame.
2. **GPUI no WASM**: hello-world `wasm32` com o mesmo caminho de textura.
3. **Steam**: `steamworks` com AppID de teste (480) — overlay, achievement, lobby.
4. **Rede**: dois processos trocando poses via Lightyear em loopback.

## Regras que o kit carrega

- Sim puro e determinístico (sem IO/relógio/rede/GPU dentro do núcleo).
- `#![forbid(unsafe_code)]`, zero `unwrap`/`expect` fora de teste, erros tipados.
- Referência GPL (clones de jogos comerciais) só como comportamento observável — nunca cópia de código (ver `references/physics-parity.md` da skill).
- Nomes completos, funções de um propósito, módulos removíveis (`engineering-standards`).
