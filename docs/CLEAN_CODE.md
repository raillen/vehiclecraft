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

## Padrão de engenharia global

A seção "Padrão de engenharia" do [AGENTS](../AGENTS.md) manda carregar a skill global `engineering-standards` antes de escrever ou revisar código. **Este arquivo, o AGENTS.md e os ADRs vencem; a skill preenche o que eles não dizem.** Onde os dois tratam do mesmo assunto, vale isto (decidido em 12/12/2026, junto com o [ADR-21](decisoes/adr-21-fisica-por-carro.md#resposta-do-mantenedor)):

| Assunto | Skill | O que vale neste projeto |
|---|---|---|
| Unidade no nome | nunca abreviar | Segue CC-02 (nome completo) e CC-07 (unidade): nome novo escreve a unidade por extenso (`jounceTravelMillimeters`, `casterDegrees`, `massKilograms`). As chaves públicas já publicadas com `Mm` ou `Pct` (`wheels.tireWidthMm`, `car.archClearanceMm`, `car.noseTaperPct`…) **ficam como estão**: são IDs estáveis de receita, e renomear exige migração (CC-12). Símbolo de fórmula (`k`, `c`, `ζ`, `μ`) só em texto e comentário, nunca como identificador (`frictionCoefficient`, não `mu`). |
| Parâmetros por função | no máximo 3; acima disso, objeto nomeado | Código novo segue a skill (3). O gatilho de revisão do código existente continua "mais de 4 posicionais" (seção abaixo). |
| Profundidade de pastas | 3–4 níveis | Vale o mapa da [arquitetura](ARCHITECTURE.md): `src/model/families/<categoria>/<família>/` tem 5 níveis por causa da taxonomia do ADR-06. Pasta nova fora desse mapa fica em até 4 níveis (ex.: `src/model/physics/`). |
| Agentes | `standards-scaffolder`, `standards-implementer`, `standards-reviewer` | Vale a tabela de papéis do AGENTS.md. Todo papel que escreve código carrega também a skill `engineering-standards` (o Autor de módulo recebe o aviso pela skill `vehicle-module-authoring`, porque não lê o AGENTS.md). |
| Atalho consciente | comentário `atalho: <limite>, <quando trocar>` | Adotado em inglês, como os demais comentários do código: `shortcut: <limite>, <quando trocar>` (forma já usada em `src`). Complementa CC-15. |

## Exemplo

```ts
// Ruim: mutação, unidade implícita, sorteio não reproduzível.
// function make(a: any) { a.h += Math.random(); return a; }

const MILLIMETERS_PER_INCH = 25.4;
const MILLIMETERS_PER_METER = 1000;

type TireCode = Readonly<{ widthMillimeters: number; aspectPercent: number; rimInches: number }>;
function calculateTireDiameterMeters(tire: TireCode): number {
  const sidewallMillimeters = (tire.widthMillimeters * tire.aspectPercent) / 100;
  const diameterMillimeters = 2 * sidewallMillimeters + tire.rimInches * MILLIMETERS_PER_INCH;
  if (!Number.isFinite(diameterMillimeters) || diameterMillimeters <= 0) {
    throw new RangeError('Tire code must produce a positive diameter');
  }
  return diameterMillimeters / MILLIMETERS_PER_METER;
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
