<!-- Adaptado de PropCraft docs/CLEAN_CODE.md. -->
# Regras obrigatórias de clean code

Normativo para código novo e alteração de código existente; ver [AGENTS](../AGENTS.md) e [arquitetura](ARCHITECTURE.md). MUST = bloqueia merge; SHOULD = preferir, exceção justificada.

| ID | MUST |
|---|---|
| CC-01 | TS strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitReturns; sem any, non-null assertion ou type assertions para burlar contrato. unknown + guard na fronteira. Exceção registrada: `readString(...) as NoseShape` e similares logo após `validateRecipeEnvelope`, que já garantiu a escolha. |
| CC-02 | Identificadores completos em inglês; funções com verbos; booleanos is/has/can; tipos PascalCase, arquivos kebab-case. IDs públicos estáveis. |
| CC-03 | Uma responsabilidade e nível de abstração por função; guard clauses; não misturar parsing, geometria, GPU e DOM. Evitar funções com muitos argumentos: objeto tipado e imutável. |
| CC-04 | Dependências acíclicas conforme arquitetura. Injetar serviços de geração, material e IO; não usar singleton mutável nem service locator oculto. |
| CC-05 | Dados declarativos separados de ações. Sem enums/string literals duplicados em UI, API e gerador. Um schema de opções é a fonte de verdade. Chaves sempre com namespace do dono (`wheels.*`, `car.*`). |
| CC-06 | Não duplicar primitivas, aleatoriedade, transformação de sockets ou validação. Extrair abstração quando houver responsabilidade e reuso demonstráveis; evitar framework especulativo. |
| CC-07 | Constantes nomeadas com unidade e justificativa para limites, epsilon e budgets. Sem números mágicos de domínio espalhados. |
| CC-08 | Sem Math.random/Date.now em geração, sem mutar receitas, sem ordem de PRNG global. Sub-seeds derivadas de (seed, dono, versão do dono, componente) e teste de independência entre módulos. Sem hash baseado em `sin()` (não é bit-idêntico entre motores JS). |
| CC-09 | Validação estrutural e semântica na borda; erros estruturados com code/path/message; sem catch vazio, log e seguir, nem fallback silencioso. |
| CC-10 | Geometria finita, índices válidos, winding e normais coerentes, UV, pivôs e suportes testáveis. Sem interseções não declaradas. |
| CC-11 | Gerenciar ownership de recursos: dispose geometria/material/textura quando último consumidor liberar; evitar reconstruir cena completa a cada input; cancelar trabalho obsoleto. |
| CC-12 | Separar configurações de sessão e receita persistente; mudanças incompatíveis exigem versão, migração/teste ou rejeição explícita. |
| CC-13 | Todo controle acessível por comando; schema, diagnósticos, testes headless positivos e negativos. UI não duplica regras de negócio. Escolha de parte = grade de cards (`type: 'part'`), nunca dropdown. |
| CC-14 | Testes determinísticos e independentes; assertivas de contrato/resultado, não implementação interna; não reduzir cobertura para passar. |
| CC-15 | Comentar porquê, invariantes, unidades e trade-offs; remover código morto, TODO sem issue ou contexto, logs de debug e imports não usados. |
| CC-16 | Labels, foco visível, teclado, toque, contraste, mensagens de erro vinculadas ao campo; respeitar reduced-motion. |
| CC-17 | Sem segredos em repo/receitas; validar tamanho e estrutura de import, sanitizar texto em HTML, evitar innerHTML não confiável; dependências e assets com licença rastreável. |
| CC-18 | Atualizar README, roadmap e changelog conforme papel; links válidos, testes e evidências reportados; sem prometer funcionalidade ausente. |

## Limites de revisão (SHOULD, gatilho de análise)

Função acima de 40 linhas úteis, complexidade ciclomática acima de 10, arquivo acima de 350 linhas, mais de 4 argumentos posicionais ou 3 níveis de aninhamento exigem revisar responsabilidade. Não quebrar código mecanicamente para bater número; exceções registradas na revisão (ex.: tabelas declarativas, geradores matemáticos coesos). Evitar abstrações que só encaminham uma chamada sem contrato ou responsabilidade real.

## Exemplo

```ts
// Ruim: mutação, unidade implícita, sorteio não reproduzível.
// function make(a: any) { a.h += Math.random(); return a; }

type TireCode = Readonly<{ widthMm: number; aspectPercent: number; rimInches: number }>;
function calculateTireDiameterMeters(tire: TireCode): number {
  const diameterMm = (2 * tire.widthMm * tire.aspectPercent) / 100 + tire.rimInches * 25.4;
  if (!Number.isFinite(diameterMm) || diameterMm <= 0) {
    throw new RangeError('Tire code must produce a positive diameter');
  }
  return diameterMm / 1000;
}
```

Validar entradas na borda antes de chamar funções internas; na API converter erros esperados em diagnósticos tipados. Evitar comentários que apenas repetem código.

## Definition of Done

- [ ] Schema, defaults, limites e regras de combinação validados; opções expostas em UI e registry.
- [ ] Testes unitários, invariantes de geometria, seeds, travas, exportação e regressão de contrato.
- [ ] npm test e npm run build aprovados; fluxo WebGL real quando aplicável; orçamento medido e comparado.
- [ ] Sem violações de arquitetura ou dependências cíclicas; recursos descartados, mensagens acionáveis.
- [ ] Ficha, roadmap, changelog e README revisados; riscos e exceções explícitos.

Gates automatizados hoje: `npm test` (inclui `tests/architecture.test.ts`: direção de camadas, ciclos, famílias isoladas, módulos sem família, geradores headless) e `npm run build` (typecheck + bundle). CI de Pages ainda não existe neste repositório (ver ROADMAP).
