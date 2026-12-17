# Pesquisa: motor no cofre, parte de baixo e interior profundo

> Estado: pesquisa concluída, **nenhum código alterado**. Data: 2026-12-15.
> Só aparência e empacotamento. A mecânica do motor está em [powertrain](../../vehicles/modules/powertrain.md); a ergonomia geral está no [dossiê](../dossie-pesquisa.md).

## Resumo

1. O motor do cofre hoje é um conjunto de caixas que **ignora layout e número de cilindros**. Os dados de layout (`engineLayout`) existem, mas não chegam à geometria.
2. **`transversal / longitudinal` não existe.** É o parâmetro que mais muda o visual do cofre (hatch FWD × sedã RWD).
3. Dimensões de motor com fonte: V8 small-block 762 × 660 × 711 mm, V6 transversal 665 × 740 × 695, unidade elétrica Tesla ≈ 670 × 600 × 320. Para i3, boxer-6, V10 e Fusca: **sem fonte**.
4. A parte de baixo **não existe** além do difusor. Tem fonte só para escapamento (51–76 mm), tanque (45–65 L), bateria de EV e vão livre. Subchassi, cardã e cárter: **sem fonte**.
5. Interior: já existem painel, volante, bancos e tapete. **Faltam** console, câmbio, pedais, freio de mão, gaiola, arnês e banco de competição.
6. Com norma FIA há números firmes: tubo de gaiola 45 × 2,5 / 50 × 2,0 mm, fita de arnês 50 ou 75 mm, encosto de concha 870–920 mm.
7. Diâmetro do volante por época tem fonte: ~500 mm (anos 50) → 350–380 mm (hoje).
8. Quase tudo que falta são sólidos fechados simples; Manifold ajuda em tampas, coletor, tanque, concha de banco e painel recortado. Tubos (escapamento, cardã, gaiola) são varreduras.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| [motor.md](motor.md) | 10 layouts + elétrico, dimensões, vista de cima, transversal × longitudinal, tipo de carro e época |
| [parte-de-baixo.md](parte-de-baixo.md) | Peças visíveis por tração, escapamento, tanque, bateria, vão livre |
| [interior.md](interior.md) | Bancos, painel, volante, console, competição, ergonomia |

## Convenções

- **Estado:** existe / parcial / falta, conferido no repositório (`src/generators/modules/powertrain.ts`, `src/generators/ground/car/interior/`, `src/generators/modules/seating.ts`).
- **Dificuldade:** baixa, média, alta, para gerar proceduralmente.
- **sem fonte:** não achei número confiável. Não inventei.
- **(inferência minha):** cálculo ou dedução a partir de outros dados da própria pesquisa.
- Fontes de fórum e loja foram usadas só como faixa e estão marcadas como fracas.

---

## O que isso pede do gerador (visão única)

### Parâmetros novos propostos

| Área | Parâmetro | Existe hoje? |
| --- | --- | --- |
| Motor | `powertrain.engineMounting` (`transversal`, `longitudinal`) | não |
| Motor | `powertrain.engineBayStyle` (`dressed`, `exposed`, `carbureted`) | não |
| Motor | `powertrain.intake` (plenum, ITB, panela de carburador, Roots) | não |
| Motor | `powertrain.forcedInduction` (nenhum, turbo, compressor) | não |
| Baixo | `underbody.undertray`, `exhaustRouting`, `fuelTankStyle`, `rearAxleStyle`, `showSubframe` | não |
| Interior | `cockpit.*` (volante, painel, console, câmbio, freio de mão, arnês, gaiola) | não (módulo previsto na Onda 6 do ROADMAP) |
| Bancos | `seating.frontStyle` com `competition-bucket` e `monocoque-seat`; `seating.rearFold` | parcial (só bucket, sport, bench) |

Regras do projeto que valem para todos: toda escolha de peça é `type: 'part'` com cartão e miniatura; toda opção é comando em `src/agent/commands.ts` com teste de sucesso e de erro; nada de importar uma família na outra.

### Onde o Manifold ajuda (ADR-35)

| Onde | Peças |
| --- | --- |
| Motor | Bloco + cabeçote, tampa de válvulas (furos), coletor (união de tubos), capa plástica (recortes), carcaça do turbo |
| Baixo | Tanque, cárter, subchassi, silenciosos, protetor plano, caixa da bateria |
| Interior | Concha de banco com furos de cinto, console, painel com saídas de ar, gaiola (uniões) |

Fora do Manifold (continua varredura ou revolução): tubos de escapamento, cardã, estabilizadora, coifa de câmbio, aro de volante.

O [ADR-35](../../decisoes/adr-35-geometria-solida-manifold.md) está **provisório**. Por isso as peças acima devem ser tratadas como candidatas, não como decisão final.

### O que o LOD esconde

| LOD | Motor | Baixo | Interior |
| --- | --- | --- | --- |
| Alto | Tudo | Tudo | Tudo |
| Médio | Bloco, cabeçotes, tampas, coletor, radiador, bateria | Escapamento, tanque, subchassi simples, protetor | Bancos, painel, volante, console grosso |
| Baixo | Uma ou duas caixas escuras (ou nada, com capô fechado) | Protetor plano e saídas | Silhueta de bancos e painel |

O ADR-35 prevê esconder por **omissão** na regeneração do LOD.

---

## Ordem proposta de implementação (ondas pequenas)

| Onda | Entrega | Por quê primeiro | Depende de |
| --- | --- | --- | --- |
| 1 | `engineMounting` + caixa do motor por layout (dimensões das tabelas) | Destrava tudo; é só dado e dimensão | Dados de `engineLayout` |
| 2 | Cofre "vestido": tampa de válvulas, coletor, capa, radiador, bateria, torres | Maior ganho visual com sólidos simples | Onda 1 |
| 3 | Escapamento (linha de tubo + silenciosos) e protetor plano | Visível de lado e de baixo, só varredura | Onda 1 |
| 4 | Volante por época e por forma (3 raios, 4 raios, fundo reto, vintage) | Já existe base de aro e raios | Nenhuma |
| 5 | Console, câmbio, freio de mão, pedais | Dão "profundidade" ao interior | Onda 4 (cockpit) |
| 6 | Turbo/intercooler, Roots, ITB | Peças com forma mais difícil | Onda 2 |
| 7 | Tanque, cárter, subchassi, cardã, diferencial, bateria de EV | Só aparecem em vistas de baixo | Onda 3 |
| 8 | Banco de competição, arnês, gaiola | Normas FIA dão medidas firmes | Onda 5 |
| 9 | Monoposto (motor atrás do piloto, banco moldado) | Exige socket traseiro novo | Ondas 1 e 8 |

---

## O que falta (tabela de pendências)

| Pendência | Tipo | Observação |
| --- | --- | --- |
| Medidas de i3, boxer-6, V10 e Fusca | Dado | **sem fonte**; estimar por espaçamento de cilindros e marcar |
| Medidas de subchassi, cardã, diferencial, cárter, silenciosos, catalisador | Dado | **sem fonte** |
| Dimensões de câmbio, freio de mão, pedais, extintor, painel de porta | Dado | **sem fonte** |
| Descrição visual de painel por época, instrumentos, head-up e acessórios do cofre | Dado | Conhecimento geral; **sem fonte baixada**; validar com fotos |
| Inconsistência do preset `formula-1` | Revisão | V6 a 60° nos dados; regulamento FIA 2026 diz 90° |
| Mapa de montagem dos presets (transversal × longitudinal) | Decisão | É inferência minha; o mantenedor confirma |
| Entrada do módulo `cockpit` | Decisão | ROADMAP já prevê; falta ficha em `docs/vehicles/modules/` |
| Ficha de módulo para `underbody` | Decisão | Não existe |
| Socket traseiro de motor (carro de motor central/traseiro) | Contrato | `EngineBaySocket` só existe sob o capô dianteiro |
| ADR-35 | Governança | Segue provisório |
| Verificação no navegador | Teste | Nada foi gerado ou testado aqui; é só pesquisa |

---

## Fontes por seção

As fontes completas estão no fim de cada arquivo da pasta, ao lado de cada tabela. Resumo por assunto:

| Assunto | Fontes principais |
| --- | --- |
| Dimensões de motor | [SS396](https://www.ss396.com/cars/engine-swaps-what-fits-in-your-ride/), [Speedway](https://www.speedwaymotors.com/the-toolbox/engines-that-fit-my-car-dimensions-for-common-engine-swaps/130014), [Modatek (DFV)](https://modatek.co.uk/cosworth-dfv-engine-birth/), [enginetechspecs (2GR-FE)](https://enginetechspecs.com/toyota_2gr_fe_technical_data.html), [Wikipedia, LS](https://en.wikipedia.org/wiki/GM_LS-based_small-block_engine), [Wikipedia, Honda K](https://en.wikipedia.org/wiki/Honda_K_engine), [Wikipedia, Isuzu V12](https://en.wikipedia.org/wiki/Isuzu_V12_F1_engine) |
| Transversal e longitudinal | [Wikipedia, Transverse engine](https://en.wikipedia.org/wiki/Transverse_engine), [Wikipedia, Longitudinal engine](https://en.wikipedia.org/wiki/Longitudinal_engine), [Wikipedia, Powertrain layout](https://en.wikipedia.org/wiki/Powertrain_layout) |
| Elétrico | [DIY Electric Car](https://www.diyelectriccar.com/threads/model-3-rear-drive-unit-dimensions.207183/), [EVShop](https://evshop.eu/en/electric-motors/1522-tesla-model-3-drive-unit.html), [Wikipedia, Rivian R1T](https://en.wikipedia.org/wiki/Rivian_R1T) |
| F1 (regulamento) | [FIA 2026 PU (PDF)](https://www.fia.com/sites/default/files/fia_2026_formula_1_technical_regulations_pu_-_issue_3_-_2023-06-20.pdf) |
| Parte de baixo | [Tech9](https://tech9autorepair.com/what-size-exhaust-pipe-do-i-need/), [Wikipedia, Fuel tank](https://en.wikipedia.org/wiki/Fuel_tank), [Wikipedia, Ride height](https://en.wikipedia.org/wiki/Ride_height), [Green Car Reports](https://www.greencarreports.com/news/1088380_how-tesla-may-beef-up-its-model-s-battery-protection-system) |
| Competição | [FIA Anexo J art. 253](https://www.fia.com/sites/default/files/253_2020_chap_8_wmsc_2020.10.09.pdf), [FIA 8853-2016](https://api.fia.com/sites/default/files/8853-2016_safety_harnesses_2.pdf), [FIA, guia de bancos](https://www.fia.com/sites/default/files/fia_standard_guidelines_-_seats.pdf) |
| Volante | [Fanatec](https://www.fanatec.com/eu/en/explorer/products/steering-wheel/evolution-of-f1-steering-wheels-from-1950-to-today/), [Fordification](https://www.fordification.com/forum/viewtopic.php?t=52968), [Yinggene](https://www.yinggene.com/help/size-guide) |
| Kei car | [Wikipedia, Kei car](https://en.wikipedia.org/wiki/Kei_car) |

Nota de honestidade: valores marcados "(inferência minha)" não vêm de nenhuma página consultada. Os links acima foram lidos ou vistos como resultado de busca em sessões de pesquisa; não baixei imagens nem arquivos.
