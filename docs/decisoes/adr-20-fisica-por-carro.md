# ADR-20 — Física por carro: peso, suspensão, tração e motor derivados da receita (arcade, sem biblioteca)

- **Status:** provisória (caminho A **confirmado pelo mantenedor em 12/12/2026** — ver "Resposta do mantenedor"; ainda sem código. Vira `aceita` quando houver testes e captura citados em "Evidência")
- **Data:** 12/12/2026
- **Revisar se:** o jogo pedir simulação fiel (Pacejka, diferencial, fluxo de ar), colisão entre carros com resposta de massa, ou se as lacunas de dados do [dossiê](../research/fisica-veicular.md) não puderem ser fechadas por fonte externa.
- **Relaciona-se com:** [ADR-18](adr-18-modo-dirigir.md) (estende; o limite "desempenho igual para todos os carros" deixa de valer quando este ADR for aceito) · [ADR-01](adr-01-parametros-em-camadas.md) (camadas de parâmetros) · [ADR-03](adr-03-eletrico-variante.md).

## Contexto

Hoje a direção usa constantes globais iguais para qualquer carro (`drive-physics.ts`). Um picape e um esportivo aceleram, freiam e fazem curva do mesmo jeito. O mantenedor quer que **peso, suspensão, tração e motor** passem a existir de verdade e a **diferenciar os carros**.

A pesquisa nas referências do projeto ([dossiê](../research/fisica-veicular.md)) achou dados bons de suspensão e direção, e **nenhum** dado de massa, potência, torque, CG, atrito de pneu ou marchas por carro.

## Decisão

1. **Continuar com o modelo arcade puro** em `src/model/play/` (passo fixo, determinístico, sem DOM). Nenhuma biblioteca de física (mantém a rejeição de Rapier/cannon-es do ADR-18).
2. **Derivar** os números de cada carro a partir da receita e dos módulos, em uma função pura `derivePhysics(...)`, e guardar o resultado no ativo (`metadata.physics`). O jogo lê o resultado; a UI exibe e edita só os parâmetros de entrada.
3. **Parâmetros novos seguem o ADR-01.** Capacidades físicas ficam em módulos com namespace próprio (`chassis`, `suspension`) e em extensões de `powertrain` e `wheel-set`. A família continua sem importar outra e os módulos sem conhecer famílias.
4. **Números sem fonte entram como padrão ajustável marcado ⚠️**, nunca como fato. Cada lacuna do dossiê vira linha na ficha do módulo correspondente.
5. **Nada de comportamento mudar para o carro de referência sem decisão:** a Fase 4 calibra para que o carro-padrão reproduza a sensação atual (testes de `play.test.ts` seguem verdes).

## Alternativas rejeitadas

| Alternativa | Por que não |
|---|---|
| Biblioteca de física (cannon-es `RaycastVehicle`, Rapier) | Pede ADR de dependência; o jogo é "um carro num plano"; as constantes da lib são calibradas para chassi de 80–150 kg e precisariam de escala própria de qualquer jeito (dossiê D.4, aviso de escala). Quebra o determinismo headless sem esforço extra. |
| Tabela fixa de desempenho por preset | Não reage a mudança de parâmetro (se o usuário troca a roda ou o motor, nada muda) e fere a regra "colisor e roda saem dos mesmos números da malha". |
| Simulação completa (Pacejka, suspensão multicorpo) | Sem dados de pneu (lacuna 9); custo alto para um modo de jogo arcade. Fica como evolução. |

## Consequências e limites

- Mudar `chassis`, `suspension`, `powertrain` ou `wheel-set` exige **bump de versão do módulo e do `generatorVersion`** das famílias consumidoras (regra do AGENTS.md); goldens e `docs-drift` devem ser atualizados.
- `AssetMetadata` ganha um campo opcional `physics` → mudança de contrato: passar pelo **Revisor de contratos** antes de aceitar.
- O vão de arco já é o parâmetro `car.archClearanceMm` (padrão 32 mm). A Fase 2 só ajusta presets e faixas recomendadas por classe e remove a constante morta `ARCH_CLEARANCE_METERS`. O golden de geometria só muda se algum preset mudar de vão.
- Valores ⚠️ podem estar errados por razão do mundo real. O plano manda um **relatório de procedência** por número (fonte ou ⚠️) para que ninguém o confunda com dado medido.
- Fica **fora do escopo**: dano, resposta de colisão com massa, suspensão multicorpo, aerodinâmica com sustentação, câmbio manual, multiplayer.

## Resposta do mantenedor

O AGENTS.md exige perguntar antes de seguir um caminho que condiciona o resto. A pergunta foi: **caminho A** (arcade derivado da receita, sem biblioteca) ou **caminho B** (biblioteca de física, com ADR de dependência).

- **12/12/2026 — o mantenedor escolheu o caminho A.** A decisão acima vale como está; o caminho B só volta por ADR novo (ver "Revisar se").
- Na mesma resposta, o mantenedor confirmou a seção "Padrão de engenharia" do [AGENTS.md](../../AGENTS.md): o código da física segue a skill `engineering-standards` onde as regras locais forem omissas. Consequência prática: os nomes do modelo de dados não abreviam unidades (`massKilograms`, não `massKg`). As diferenças entre a skill e as regras locais estão em [CLEAN_CODE.md](../CLEAN_CODE.md#padrão-de-engenharia-global).

## Evidência

Nenhuma ainda: só documentos (dossiê, plano, fichas da Fase 0). O status vira `aceita` quando houver testes e captura citados aqui.

Pesquisa de apoio: [7 repositórios externos avaliados](../research/referencias-fisica-externas.md) (12/12/2026). Nenhum serve como dependência (nenhum é TypeScript determinístico sem DOM), o que reforça o caminho A. As fórmulas úteis serão reescritas a partir da forma de livro, não copiadas.
