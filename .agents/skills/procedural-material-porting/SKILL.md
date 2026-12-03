---
name: procedural-material-porting
description: Portar um algoritmo de textura/material do GLSL Studies (GLSL ES 3.00) para TypeScript determinístico na CPU, com bake no GLB, conforme ADR-02.
---

# Porte de material GLSL → TypeScript

## Gatilho

Uma peça precisa de aparência que nenhuma receita em `src/core/materials/texture-recipes.ts` cobre e existe um estudo no GLSL Studies que serve de referência.

## Passos

1. **Ler o estudo inteiro.** Separe o que é algoritmo de padrão 2D (hash, ruído, células, sulcos, frentes) do que é cena (câmera, SDF, luz, tone mapping). Só o primeiro é portável. Se não houver padrão 2D, escreva código original e diga isso no cabeçalho.
2. **Determinismo**: hash inteiro (`hash2` em `noise.ts`, com `Math.imul` e `>>>`). Proibido `fract(sin(x)*43758…)` e qualquer `Math.random`.
3. **Periodicidade em U**: use `valueNoise(..., periodX, periodY)` e `fbm`; estruturas por linha usam distância módulo 1.
4. **Sem iluminação**: cor base apenas; rugosidade/metal/clearcoat são fatores do preset.
5. **Integração**: novo `TextureRecipeId` em `contract.ts`, caso em `shadePixel`, preset em `MATERIAL_PRESETS` se preciso, variantes via `textureVariant`.
6. **Atribuição**: cabeçalho no arquivo com estudo, URL, licença MIT e mudanças; linha em `docs/materials/porting-log.md`; checar `THIRD_PARTY_NOTICES.md` (se o estudo usa helper de terceiros, como o hash de Hoskins, inclua o aviso ou não porte o helper).
7. **Testes** em `tests/export-and-materials.test.ts`: determinismo, mudança com seed, alfa 255, quantização PS1 quando aplicável.
8. **Verificação visual** no viewport e no GLB exportado.

## Checklist

- [ ] Mesmo buffer no viewport e no GLB (`createTextureBakeInput`).
- [ ] Custo medido (bake 256² < 10 ms no Node).
- [ ] Registro de porte e avisos atualizados.
