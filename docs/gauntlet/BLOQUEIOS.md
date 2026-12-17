# Bloqueios e validações humanas

Perguntas ao mantenedor que pausam **só** o trabalho que depende delas. Cada entrada traz contexto, opções e recomendação. Quando houver resposta, registre a data e a decisão e mova a entrada para "Resolvidos".

## Abertos

### Q1 — Trigonometria determinística entre Node e Chrome (16/12/2026, não trava nenhuma onda)

- **Contexto.** `Math.sin`, `cos`, `atan2`, `tan`, `exp`, `log` e `cbrt` diferem no último bit entre o V8 do Node e o do Chrome. Por isso a mesma receita gera um pouco de geometria diferente nos dois: eletrico-urbano −45 triângulos e hot-hatch +16 ([RELATORIO-2 da Onda 00](ondas/00-infraestrutura/RELATORIO-2.md), O3). O determinismo do AGENTS.md vale dentro de um mesmo motor JS, mas o GLB exportado no navegador pode não bater com o golden do Node.
- **Opções.**
  1. **Aceitar e documentar.** A página é a fonte canônica da base visual e os goldens valem para o Node. Custo zero.
  2. **Funções trigonométricas próprias no gerador.** Implementação determinística em `src/core` usada por todas as famílias. Muda a saída de todos os presets, então exige bump de `generatorVersion` e regenerar os goldens.
- **Recomendação:** opção 1 agora. A opção 2 vira trabalho se o export precisar ser idêntico entre máquinas (jogo C++, multiplayer). Até haver resposta, o gauntlet segue com a opção 1.

## Validações humanas pendentes

Pontos que só o mantenedor valida. Não contam contra a nota e não travam o ciclo, mas aparecem em todo ENCERRAMENTO.

- Sensação e desempenho em GPU real. As capturas do gauntlet usam SwiftShader.

## Resolvidos

Nenhum.
