# ADR-07 — Cards de parte com miniatura offscreen e cache por hash

- **Status:** aceita (evidência: captura WebGL de 03/12/2026 com miniaturas reais nos cards; `tests/commands.test.ts` — `part.preview` e `part.previewKey`)
- **Revisar se:** a atualização de miniaturas passar de 2 s após uma troca de parâmetro.

## Decisão

1. Toda escolha de parte é `type: 'part'` no schema e aparece como **grade de cards**, nunca dropdown. Enums que não são parte (paleta, acabamento) usam grupo segmentado de rádio, também sem dropdown.
2. O gerador continua headless. O comando `part.preview { key, value }` gera a receita atual com `key = value` em **LOD1** e devolve só as peças com as `previewTags` do parâmetro. O rendering (`src/rendering/thumbnails/part-thumbnails.ts`) desenha essas peças num `WebGLRenderer` offscreen de 112×84 px com a vista `previewView`.
3. **Cache por hash** (`part.previewKey`, sem gerar geometria): FNV-1a de `(família, versão do gerador, estilo, chave, valor, parâmetros da mesma camada + base.*)`. Mudar luzes não invalida miniaturas de rodas (teste dedicado).
4. **Reserva**: ícone SVG por escolha (`src/ui/part-icons.ts`) aparece até a miniatura chegar e permanece se não houver WebGL.
5. Acessibilidade: `role="radiogroup"`/`role="radio"`, `aria-checked`, tabindex móvel, setas/Home/End (seleção segue o foco), Espaço/Enter, descrição via `aria-describedby`, foco e seleção visíveis.

## Consequências

- Miniatura é **representativa**, não exata: pode não refletir mudanças de outra camada (ex.: o tamanho do farol depende da carroceria).
- Cache sem limite (atalho registrado em `part-thumbnails.ts`).
- Fila com `setTimeout` para não travar a interação; ~25 gerações LOD1 de ~4–7 ms após mudar uma medida do carro.

## Adendo (0.1.1)

Os cards de parte usam o mesmo desenho dos cards de "Modelos prontos" do PropCraft (palco 4:3, borda e selo ✓ quando ativo). Os presets ganharam miniatura pelo comando `preset.preview` (LOD1, vista 3/4, 304×228 px). Limitação: nos cards de banda de rodagem a miniatura não distingue os desenhos (a textura é pequena demais na vista lateral).
