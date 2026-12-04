# Ficha de família — `ground.motorcycle` (Moto)

- **Prioridade:** P1 ([ADR-06](../../decisoes/adr-06-taxonomia-prioridades.md))
- **Estado:** esqueleto — completar todas as seções do [template](TEMPLATE.md) antes de implementar
- **Módulos compostos (previstos):** [wheel-set](../modules/wheel-set.md), [lights](../modules/lights.md), [powertrain](../modules/powertrain.md), [seating](../modules/seating.md)

## 1. Escopo

Motos de rua, scooter, trail e custom. Duas rodas centradas (`halfTrack = 0`), garfo dianteiro esterçável (`handlebar-steer`), quadro tubular (novo motor de sweep, herdar do PropCraft `sweep.ts`).

## 2. Referências reais

Pesquisa feita em 03/12/2026 (medidas com fonte, técnica, escolas, parâmetros propostos): [docs/research/families/ground.motorcycle.md](../../research/families/ground.motorcycle.md). Ainda é pesquisa, não especificação: a ficha só sai de "esqueleto" quando as seções 3–10 forem preenchidas.

## 3. Anatomia (rascunho)

Quadro tubular, tanque, garfo, guidão (card), carenagem (card), escapamento lateral.

## 4–10. Parâmetros, presets, pivôs e sockets, materiais, LODs, aceite, testes

Pendentes. Seguir [Fundação](../FOUNDATION.md) e a skill `.agents/skills/vehicle-family-authoring`. Modelo de referência: [ground.car](ground.car.md).
