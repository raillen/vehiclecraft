---
name: rust-game-development
description: Padrão de desenvolvimento de games em Rust do mantenedor (independente do estilo do jogo): stack GPUI+gpui-kit, wgpu com fallbacks OpenGL/WebGL, núcleo de simulação determinístico sem engine, multiplayer Lightyear e Steam atrás de trait. Use ao criar, implementar ou revisar qualquer game em Rust, ao portar física entre linguagens, e sempre que o trabalho envolver sim/render/UI nativa em Rust.
---

# Desenvolvimento de Games em Rust (padrão do mantenedor)

Este é o pacote mestre. Ele **compõe** as skills existentes — não as substitui:

| Skill | O que ela governa aqui |
|---|---|
| `engineering-standards` | Nomes completos, funções de um propósito, módulos removíveis, determinismo, validação na borda, testes+docs no mesmo trabalho |
| `lang-rust` | `#![forbid(unsafe_code)]`, zero `unwrap`/`expect` fora de teste, erros tipados (`thiserror`), clippy `-D warnings` |
| `rust-analyzer-context-indexing` | Navegação do workspace por símbolos (rust-analyzer) em vez de grep às cegas ao mapear crates |
| `clean-code` | Coesão, acoplamento, duplicação, código morto |
| `accessibility` | WCAG 2.2 AA na UI GPUI: foco visível, contraste, teclado, nomes acessíveis (AccessKit) |
| `rendering-3d` | Pipeline 3D: orçamentos de frame/triângulos, LOD, sombras, fixtures visuais |
| `rendering-2d` | HUD/imagens 2D: batching, atlas, culling, pacing de apresentação |
| `architecture-quality` | Direção de dependências (sim não conhece render/UI/rede), fronteiras DTO, sem globais ocultos |

## A stack (resumo; completa em `references/stack.md`)

- **Simulação**: crate próprio, `f64`, passo fixo (120 Hz), puro e determinístico — o mesmo código roda em cliente, servidor dedicado e testes. Física portada de referência por **comportamento** (clean-room), nunca por cópia de código GPL.
- **Render**: `wgpu` com pipeline PBR próprio; viewport 3D como textura offscreen apresentada num elemento GPUI customizado.
- **UI/janela**: **GPUI + gpui-kit** (Apache-2.0) — menus/pausa/garagem com componentes prontos; HUD custom em elementos `Scene`.
- **Fallbacks**: OpenGL (variante GPUI no Linux + backend GL do wgpu) e WebGL (web). Desktop principal: Vulkan/D3D12/Metal.
- **Rede**: Lightyear (predição+reconciliação+interpolação), transporte QUIC nativo / WebRTC-WebTransport na web, `postcard`+`serde`.
- **Steam**: crate `steamworks` atrás da trait `PlatformServices` (impl real + Stub para dev/web/itch).
- **Áudio**: `cpal` + sintetizador procedural próprio (sem samples).
- **Contrato com o gerador**: GLB + receita + resumo de física em JSON, versionados (ADR-33).

## Regras não-negociáveis

1. **Sem game engine.** Nada de Bevy/Unity/Godot como motor. Biblioteca fina (wgpu, winit via GPUI, gilrs, cpal) é bem-vinda; ECS/framework de jogo, não.
2. **O núcleo de sim não conhece plataforma.** Nada de janela, GPU, rede, Steam ou relógio dentro de `vc-sim` — efeitos entram por parâmetro, saída é estado puro.
3. **Determinismo é contrato.** Mesma entrada → mesmo estado, em qualquer máquina. Nada de `HashMap` com ordem de iteração observável, `rand` sem seed derivada, transcendentais que variem por plataforma no caminho de lockstep/predição — quando variar for inevitável, o servidor autoritativo reconcilia.
4. **Integração GPUI×wgpu é spike primeiro.** Textura offscreen → elemento de imagem é o caminho suportado; não prometa passe wgpu livre dentro do frame GPUI sem provar.
5. **Steam nunca vaza para o núcleo.** `PlatformServices` é a única fronteira; o resto do jogo roda com a impl Stub em testes e na web.
6. **Verificar antes de dizer pronto** (skill `engineering-standards` §11): `scripts/verify.sh` do kit — fmt, clippy `-D warnings`, testes e build dos alvos envolvidos; registrar saída real.

## Fluxo de trabalho

1. Ler este arquivo + a referência do crate que você vai tocar (`references/crate-layout.md`).
2. Mudanças no sim: teste de paridade/comportamento **antes** do código (golden vectors contra a referência).
3. Mudanças de render: fixture visual + orçamento (triângulos/draw calls/frame time medidos, não estimados).
4. Mudanças de UI: checklist de acessibilidade (`checks/rust-game-checklist.md`).
5. Fechar com o template de evidência (`templates/verify-report.md`) preenchido no relatório ao mantenedor.

## Template e agentes

O esqueleto compilável mora em `rust-game-kit/template/` (workspace `vc-sim`, `vc-render`, `vc-app`, `vc-server`) e os agentes `rust-game-scaffolder`, `rust-game-implementer`, `rust-game-reviewer` em `rust-game-kit/agents/` — são o caminho padrão para projeto novo em Rust neste ecossistema, qualquer que seja o estilo do jogo.
