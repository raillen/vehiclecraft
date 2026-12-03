---
name: part-card-thumbnails
description: Expor uma escolha de parte como grade de cards com miniatura offscreen, cache por hash e ícone SVG de reserva, acessível por teclado e acionável por comando (ADR-07).
---

# Cards de parte com miniatura

## Gatilho

Novo parâmetro de escolha de parte (carroceria, roda, farol, casco, asa, cabine…) ou card sem miniatura/ícone.

## Passos

1. **Schema**: `type: 'part'`; cada choice com `value`, `label`, `description` (frase curta, vira `aria-describedby`/tooltip) e `icon` (`PartIconId`); `previewTags` = tags das peças que mostram a diferença; `previewView` = `front | rear | side | three-quarter | wheel`.
2. **Peças com tags**: o gerador marca as peças afetadas com as tags usadas em `previewTags`. Sem tag, `part.preview` volta vazio e o card fica só com o ícone.
3. **Ícone SVG** em `src/ui/part-icons.ts` (viewBox 48×32, traço `currentColor`, sem preenchimento). Novo id → adicionar ao tipo `PartIconId`.
4. **Cache**: a chave vem de `part.previewKey` (família, versão, estilo, chave, valor, parâmetros da mesma camada + `base.*`). Não inclua outras camadas, senão qualquer edição invalida tudo.
5. **Render**: só em `src/rendering/thumbnails/part-thumbnails.ts`; o gerador continua headless. Fila com `setTimeout` para não travar interação.
6. **Acessibilidade**: `radiogroup` com rótulo, `radio` com `aria-checked`, tabindex móvel, setas/Home/End selecionam, Espaço/Enter selecionam, foco visível (outline) e selecionado visível (borda + ✓). Sem WebGL o card continua usável com o ícone.
7. **Comando**: o clique chama `part.select`; teste de sucesso/erro em `tests/commands.test.ts` já cobre qualquer chave `part`.

## Checklist

- [ ] Nenhum dropdown para parte.
- [ ] Miniatura aparece no navegador com WebGL; ícone aparece sem WebGL.
- [ ] Mudar outra camada não invalida o cache deste card (teste como o de rodas × luzes).
