# Checklist — Rust Game Development

Marcar só o que foi verificado com comando/screenshot real. Não verificado = escrever "não verificado" + por quê.

## Núcleo de simulação

- [ ] Passo fixo deslocado do relógio (acumulador com clamp); nenhuma leitura de relógio/IO dentro do núcleo
- [ ] Determinismo: mesma sequência de inputs → mesmo estado (teste dourado ou propriedade)
- [ ] Sem `HashMap` de ordem observável; seeds derivadas estavelmente
- [ ] `#![forbid(unsafe_code)]` no crate; nenhum `unwrap`/`expect` fora de teste (clippy)

## Render

- [ ] Orçamento medido: triângulos, draw calls e tempo de frame (renderer.info ou equivalente) registrados
- [ ] Sombras/LOD com troca por distância ou célula (sem re-render desnecessário por frame)
- [ ] Fallback gráfico exercido ao menos uma vez (GL/WebGL), não só declarado

## UI (GPUI)

- [ ] Foco visível e ordem de tab lógica; operável só por teclado (menus/pausa)
- [ ] Contraste AA (4,5:1 texto, 3:1 componentes) nos temas claro/escuro
- [ ] Nomes acessíveis (AccessKit) em controles críticos; HUD não depende só de cor
- [ ] Movimento reduzido respeitado onde houver animação não essencial

## Rede

- [ ] Servidor autoritativo: cliente nunca é fonte de verdade do próprio estado
- [ ] Transporte trocável (nativo/web) sem tocar a lógica de partida
- [ ] Serialização versionada; snapshot antigo é rejeitado com erro claro, não panic

## Plataforma

- [ ] Nenhuma chamada Steam fora de `vc-platform`; build sem Steam compila e roda (Stub)
- [ ] Save/load falha de forma explícita e recuperável (nunca perde o progresso por panic)

## Fechamento

- [ ] `scripts/verify.sh` verde (fmt, clippy -D warnings, testes, build) — saída colada no relatório
- [ ] Docs afetados atualizados no mesmo trabalho (ADR/carteira do projeto)
