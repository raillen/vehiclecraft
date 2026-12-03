# Ficha de família — `<categoria>.<família>`

> Template fixo. Copie, preencha todas as seções e apague as instruções em itálico. Uma ficha está pronta para implementação quando um modelo que leia só AGENTS.md + esta ficha + as fichas dos módulos citados consegue implementar sem perguntar.

- **Prioridade:** P0–P3 (ver [ADR-06](../../decisoes/adr-06-taxonomia-prioridades.md))
- **Estado:** esqueleto | especificada | implementada (versão do gerador)
- **Módulos compostos:** _lista com links para as fichas_

## 1. Escopo

_O que entra e o que fica fora (sub-tipos como estilos de carroceria, variantes, o que é de outra família)._

## 2. Referências reais

_Tabela com medidas de 2–4 veículos reais (comprimento, largura, altura, entre-eixos ou equivalentes), com link da fonte. Normas aplicáveis. Marque hipóteses não verificadas como "a verificar"._

## 3. Anatomia em partes

_Lista de peças com `partId`, tags, dono (família ou módulo) e motor geométrico (loft, lathe, panel)._

## 4. Parâmetros próprios × herdados

_Tabela das chaves `<ns>.*` (tipo, limites com unidade, default, random, grupo, efeito). Tabela dos módulos com os overrides (só estreitam). Regras semânticas com código de diagnóstico, mensagem e `relatedPaths`._

## 5. Presets (≥ 5)

_Id, rótulo, intenção, valores que mudam, estilo, semente._

## 6. Pivôs e sockets

_Fórmula de cada socket oferecido (posição, normal, limites) e quem consome. Pivôs declarados (só de peças que existem como nó)._

## 7. Materiais

_Peça → preset de material → cor (paleta) → sub-seed._

## 8. LODs e orçamento de triângulos

_Segmentos por LOD; orçamento máximo por LOD; o que some em LOD2._

## 9. Critérios de aceite

_Verificáveis: sem erro de geometria em presets × LOD e N receitas aleatórias, dimensões dentro de tolerância, pivôs na origem dos nós, sockets ocupados corretamente, GLB round-trip, verificação visual WebGL._

## 10. Testes exigidos

_Arquivo `tests/<família>.test.ts` e casos mínimos (use `tests/car.test.ts` como modelo)._
