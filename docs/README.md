# Documentação do VehicleCraft

Mapa de leitura. Cada fato tem um dono: motivos nos ADRs, contratos na fundação, estado no [ROADMAP](../ROADMAP.md), histórico no [CHANGELOG](../CHANGELOG.md).

## Para implementar uma família

1. [AGENTS.md](../AGENTS.md) — constituição.
2. [Fundação](vehicles/FOUNDATION.md) — contratos comuns.
3. A ficha da família em [vehicles/families/](vehicles/README.md) e as fichas dos módulos que ela usa em [vehicles/modules/](vehicles/modules/README.md).
4. Skill `.agents/skills/vehicle-family-authoring`.
5. Skill global `engineering-standards` (seção "Padrão de engenharia" do [AGENTS.md](../AGENTS.md)); diferenças em [CLEAN_CODE](CLEAN_CODE.md#padrão-de-engenharia-global).

## Índice

| Documento | Conteúdo |
| --- | --- |
| [ARCHITECTURE](ARCHITECTURE.md) | Pastas, fronteiras de camada, fluxo |
| [CLEAN_CODE](CLEAN_CODE.md) | Regras verificáveis (CC-01…CC-18), Definition of Done e padrão de engenharia global |
| [REFERENCE_REUSE](REFERENCE_REUSE.md) | O que foi reaproveitado, adaptado ou deixado de fora dos repositórios de referência |
| [decisoes/](decisoes/README.md) | ADR-01 a ADR-34 (o ADR-33 está substituído pelo ADR-34) |
| [roadmap/gerador-cpp](roadmap/gerador-cpp.md) | Plano do gerador de veículos em C++ em paridade com o TS (segunda parte do ADR-34) |
| [game/](game/README.md) | Especificação do game nativo em C++ (dono: o trabalho do game; o kit fica em `cpp-game-kit/`) |
| [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md) | Plano em fases: modelagem, modularidade e materiais do carro (v0.4) |
| [research/](research/vehicle-references.md) | Pesquisa de referências (v0.2) e [dossiê completo](research/dossie-pesquisa.md) (04/12/2026) |
| [PHYSICS_PLAN](PHYSICS_PLAN.md) | Plano em 6 fases: peso, suspensão, tração e motor por carro (aprovado: caminho A, 12/12/2026) |
| [research/fisica-veicular](research/fisica-veicular.md) | Dossiê de física veicular e [7 repositórios de física avaliados](research/referencias-fisica-externas.md) (12/12/2026) |
| [research/referencias](research/referencias/README.md) | Fichas de referência dos carros reais: fontes, medidas de fábrica, comparação vista a vista e defeitos (13/12/2026) |
| [research/catalogo-pecas](research/catalogo-pecas/README.md) | Catálogo de peças, carrocerias e interiores: análise, matriz e referências (05/12/2026) |
| [research/customizacao](research/customizacao/README.md) | Dossiê de customização (Onda 01): 17 jogos, 40 categorias de peça, 257 variantes, metas numéricas e 13 propostas (17/12/2026) |
| [vehicles/README](vehicles/README.md) | Catálogo com prioridades e matriz de reuso |
| [vehicles/FOUNDATION](vehicles/FOUNDATION.md) | Camadas, schema, sub-seeds, sockets, pivôs, bounds, diagnósticos, exportação |
| [vehicles/modules/](vehicles/modules/README.md) | Fichas de módulos (7 implementados, 5 propostos) |
| [vehicles/families/](vehicles/families/TEMPLATE.md) | Template + ficha detalhada de `ground.car` + 13 esqueletos |
| [materials/](materials/README.md) | Sistema de materiais e registro de porte GLSL → TS |
