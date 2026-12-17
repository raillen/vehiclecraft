# Checklist — C++ Game Development

Marcar só o que foi verificado com comando/screenshot real. Não verificado = escrever "não verificado" + por quê.

## Núcleo de simulação

- [ ] Passo fixo de 120 Hz deslocado do relógio (acumulador com clamp); nenhuma leitura de relógio/IO dentro do núcleo
- [ ] Determinismo: mesma sequência de entradas → estado bit a bit igual (teste com `memcmp`, não aproximado)
- [ ] Pelo menos um valor conferido à mão fora do código (conta fechada no teste)
- [ ] `-ffp-contract=off` ativo; nenhum `-ffast-math`; sim sem includes de SDL/Filament/RmlUi/JSON/rede/Steam (checagem do `verify.sh`)
- [ ] Sem `unordered_map` de ordem observável; seeds derivadas estavelmente

## Render

- [ ] Orçamento medido: triângulos, draw calls e tempo de frame registrados
- [ ] Sombras/LOD com troca por distância ou célula (sem re-render desnecessário por frame)
- [ ] Backend exercido de verdade (Vulkan na janela; OpenGL offscreen até o spike fechar), não só declarado
- [ ] GLB do contrato carregado via `gltfio` com pivôs conferidos contra o JSON do veículo

## UI (RmlUi)

- [ ] Foco visível e ordem de tab lógica; operável só por teclado (menus/pausa)
- [ ] Contraste AA (4,5:1 texto, 3:1 componentes) nos temas claro/escuro
- [ ] Nomes acessíveis nos controles críticos; HUD não depende só de cor
- [ ] Movimento reduzido respeitado onde houver animação não essencial

## Rede

- [ ] Servidor autoritativo: cliente nunca é fonte de verdade do próprio estado
- [ ] Transporte trocável (nativo/web) sem tocar a lógica de partida
- [ ] Serialização versionada; snapshot antigo é rejeitado com erro claro, não crash

## Plataforma

- [ ] Nenhuma chamada Steam fora de `game-platform`; build sem Steam compila e roda (Stub)
- [ ] Save/load falha de forma explícita e recuperável (nunca perde o progresso por crash)

## Fechamento

- [ ] `scripts/verify.sh <projeto>` verde (formato, build estrito, clang-tidy, testes, ASan+UBSan, includes) — saída colada no relatório
- [ ] Docs afetados atualizados no mesmo trabalho (ADR/contrato do projeto)
