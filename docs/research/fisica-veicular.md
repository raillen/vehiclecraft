# Dossiê — física e engenharia veicular (peso, suspensão, tração, motor)

Data: 12/12/2026 · Branch `fisica/peso-suspensao-tracao-motor` · Serve ao [plano de implementação](../PHYSICS_PLAN.md) e ao [ADR-21](../decisoes/adr-21-fisica-por-carro.md).

## Como ler (e o que este dossiê NÃO é)

**Resposta curta:** o repositório já tem boa base para **suspensão e geometria de direção** e para **distribuição de peso por layout**. Não tem **nenhum dado de massa, potência, torque, altura do centro de massa, atrito de pneu ou relação de marchas por carro**. Onde faltou dado, este dossiê marca a lacuna em vez de inventar.

Pesquisa feita **somente nas referências do projeto** (lista abaixo). **Nenhuma fonte externa foi consultada nesta sessão.** Tudo que depende de fonte externa está marcado ❓ e precisa de verificação antes de virar número no código.

| Marca | Significado |
|---|---|
| ✅ | Está nas referências do projeto (com link). Vale como fonte, dentro do que o próprio documento diz. |
| ⚠️ | Faixa de projeto: valor de partida plausível, **ainda sem fonte primária**. Pode entrar em código só como padrão ajustável, nunca como "fato". |
| 🔢 | Calculado aqui por fórmula padrão de mecânica. A conta está mostrada e foi conferida; a fórmula é de física geral, não de fonte do projeto. |
| ❓ | Lacuna: precisa de fonte externa ou decisão do mantenedor. |

Fontes do projeto usadas:

- [`docs/research/dossie-pesquisa.md`](dossie-pesquisa.md) — §2.1–2.5 (chassi, layout, suspensão) e Apêndice D (D.3 colisores, D.4 suspensão/direção, D.7 lacunas).
- [`docs/vehicles/modules/powertrain.md`](../vehicles/modules/powertrain.md), [`wheel-set.md`](../vehicles/modules/wheel-set.md), [`propulsion.md`](../vehicles/modules/propulsion.md).
- [ADR-18](../decisoes/adr-18-modo-dirigir.md) e `src/model/play/drive-physics.ts` (a física que existe hoje).
- [ADR-03](../decisoes/adr-03-eletrico-variante.md) (elétrico é variante do `powertrain`).
- O dossiê visual local `VehicleCraft Dossier.html` (§3.1–3.3, §14.1, §15.3–15.8) repete e amplia o Apêndice D. Ele **não está versionado**; por isso as citações abaixo apontam para o `.md`.

---

## 1. Estado atual no código (o ponto de partida)

✅ `src/model/play/drive-physics.ts` é um modelo arcade puro e determinístico (`stepDrive`, passo fixo `1/120 s`). Todas as constantes são iguais para todos os carros e estão marcadas no código como atalho:

| Constante | Valor | O que faz |
|---|---|---|
| `ENGINE` | 7 m/s² | Aceleração máxima a baixa velocidade; cai linearmente até `TOP_SPEED`. |
| `TOP_SPEED` | 30 m/s (108 km/h) | Velocidade máxima. |
| `BRAKE` / `HANDBRAKE` | 16 / 8 m/s² | Frenagem. |
| `GRIP` / `HANDBRAKE_GRIP` | 9 / 1,6 s⁻¹ | Amortecimento exponencial da velocidade lateral. |
| `MAX_STEER` (unificado na Fase 2) | 35° | Esterço máximo interno; antes havia três fontes (34° em `drive-motion.ts`, 35° aqui, 35° no socket do carro), agora unificadas em `CAR_MAX_STEER_DEGREES` via limites do pivô `wheel-steer` ([plano, achados](../PHYSICS_PLAN.md#31-achados-de-código)). |
| `ROLLING_DRAG` / `AIR_DRAG` | 0,5 m/s² / 0,0025 | Resistências. |

- Cinemática: taxa de guinada `turn = ahead·tan(steer)/wheelbase`. A distância entre eixos (`wheelbase`) vem dos pivôs `wheel-spin`; sem eles, cai para `comprimento × 0,6`.
- Colisão: 3 círculos. Altura e inclinação do chão são lidas sob os dois eixos (`rideHeight`).
- ❌ Não existe massa, inércia, centro de massa, transferência de carga, modelo de pneu, curva de motor, marchas, nem tração por eixo.
- O [ADR-18](../decisoes/adr-18-modo-dirigir.md) aceitou isso de propósito ("desempenho igual para todos os carros") e deixou "desempenho por carro" na cláusula *Revisar se*. Este trabalho é essa revisão.

✅ O contrato de ativo (`AssetMetadata`) não carrega nada físico: só dimensões, limites, pivôs, sockets, `groundContacts`, `collisionBounds`, materiais. `AssetMetrics` só tem contagens de geometria.

✅ `ground.car` **já tem o vão de arco como parâmetro**: `car.archClearanceMm` (inteiro 15–70 mm, padrão **32**, fixo no sorteio), com faixas por classe na própria descrição (esportivos 20–30 mm, comuns 30–45, fora-de-estrada 40–60), como pede o dossiê (tabela 3.2; ver a seção 3.3 abaixo). A constante morta `ARCH_CLEARANCE_METERS` foi removida de `layout.ts` na Fase 2, e a opção (b) da lacuna 11 separou o curso visual (`≤ vão + 5 mm`) do físico.

✅ Módulos hoje:

- `powertrain` (v4): só partes visíveis (escapamento, tampas de carga, `EngineBaySocket`). "Motor, bateria, radiador e transmissão não são modelados." Não existe layout motriz: o motor fica sempre na frente.
- `wheel-set` (v7): roda, pneu, `AxleSocket` com `maxSteerDegrees` único; pivôs `spin` (eixo +X) e `steer` (eixo +Y, sem caster/KPI). "Suspensão fora de escopo."
- `propulsion` (proposto): hélice, turbofan, foguete. **Não cobre** motor de carro de rua.

---

## 2. Peso, centro de massa e distribuição

### 2.1 Distribuição por layout

✅ Fonte: [dossiê §2.2](dossie-pesquisa.md).

| Layout | Distribuição D/T típica | Observação |
|---|---|---|
| FF | 65/35 | subesterço, tração na neve |
| FR | 55/45 | tração ganha aderência traseira ao acelerar |
| FMR | ~50/50 | motor atrás do eixo dianteiro |
| MR | 45/55 | momento polar baixo |
| RR | 35/65 | sobresterço ao aliviar o acelerador |
| F4 / AWD | varia | EV dual-motor = AWD de skate |

✅ Regra já escrita no dossiê: elétrico com motor traseiro único se comporta como RR; dual-motor como AWD; sem restrição de capô.

No código (decisão de 12/12/2026) o layout vira o **par** `powertrain.enginePosition` × `powertrain.drivenAxles`, e a distribuição sai de uma tabela indexada por ele. Só cinco células têm fonte (FF, FR, FMR, MR, RR); as demais, incluindo o EV dual-motor, são ⚠️ (ficha do [chassis](../vehicles/modules/chassis.md#valores-derivados)).

### 2.2 Chassi e massa

✅ Fonte: [dossiê §2.1](dossie-pesquisa.md). Longarinas (body-on-frame, ~33% dos registros nos EUA em 2020–21) e monobloco (~67%). Há ainda backbone, estrutura tubular, alumínio ASF, monobloco de carbono (<80 kg contra ~300 kg em aço) e skate elétrico (CG baixo, piso plano, AWD fácil).

❓ **Massa por carro não existe no repositório.** Só há valores soltos: MX-5 ND 990 kg e 911 de 1.380–1.710 kg (`ground.car-bodies.md`), motos, caminhões por PBT, "hipercarro WEC mín. 1.030 kg". A tabela de âncoras (28 carros, §14.1 do dossiê visual) tem medidas e entre-eixos, **sem massa**.

⚠️ Proposta para o código: massa **derivada** de volume e classe, não digitada. Por exemplo `massa = densidade_de_classe × (C × L × A)` com uma densidade por classe e um ajuste por tipo de chassi e powertrain. As densidades são ⚠️ e **precisam ser calibradas contra as âncoras com massa verificada** (item ❓ 1 na lista de lacunas).

### 2.3 Transferência de carga 🔢

Fórmulas padrão de corpo rígido, com `m` massa, `h` altura do CG, `L` entre-eixos, `t` bitola:

- Longitudinal: `ΔW = m·a·h / L`
- Lateral (total, entre os dois lados): `ΔW = m·aᵧ·h / t`
- Carga estática no eixo dianteiro: `Wf = W·b / L` (b = CG até o eixo traseiro). Distribuição 55/45 com L = 2,48 m dá `a = 1,116 m` e `b = 1,364 m`.

Exemplo conferido (massa **hipotética** de 1.100 kg, h = 0,50 m, ambos ⚠️): frear/acelerar a 5 m/s² move `1100·5·0,5/2,48 = 1.109 N` (≈113 kg) entre eixos. Curva a 8 m/s² com bitola 1,432 m (2 × 0,716) move `1100·8·0,5/1,432 = 3.072 N` (≈313 kg) entre os lados.

❓ **Altura do CG** não existe em nenhuma fonte do projeto. Precisa de fonte ou de uma regra por classe ⚠️.

### 2.4 Inércia de guinada ❓

Não existe. Para o modo arcade, uma aproximação `Iz ≈ m·(C² + W²)/12` (caixa uniforme; C = comprimento total e W = largura total da carroceria, não entre-eixos e bitola) 🔢 já separa carros curtos de longos; MR e RR têm momento polar menor/maior ✅ (qualitativo no §2.2). Precisa de calibração.

---

## 3. Suspensão

### 3.1 Tipos ✅

Fonte: [dossiê §2.3](dossie-pesquisa.md). MacPherson (dianteira padrão), duplo A, multi-link (traseira), eixo rígido (caminhão/off-road), eixo de torção (traseira de FWD pequeno), pushrod (corrida, interno).

### 3.2 Ângulos e geometria de direção ✅

Fonte: [dossiê D.4](dossie-pesquisa.md), medidos da vertical:

- Caster 2–8° (típico 2–4°; corrida 7–10°). KPI/SAI 7–15°. Camber −1,5° a +1° (esporte até −3°). Toe até 3 mm.
- Valores iniciais por classe ⚠️: FWD caster 3–5° / KPI 8–12° · RWD esportivo 5–7° / 7–10° · SUV 3–5° / 9–13° · picape 2–4° / 10–14° · F1 7–10° / 5–8°.
- Trilha mecânica 🔢 `t = r·tan(caster)`: r = 0,316 m, caster 4° → `0,316·0,06993 = 22 mm` ✓.
- **Ackermann** 🔢 `cot δext − cot δint = bitola/entre-eixos`: 1,55/2,48 = 0,625; δint 35° → `cot 35° = 1,428`, `cot δext = 2,053` → **δext = 26,0°** ✓.
- ✅ Lacuna endereçada na Fase 2: o pivô `wheel-steer` segue com um só `maxSteerDegrees` (esterço interno), e o esterço externo de Ackermann passou a ser **derivado** em `src/model/physics/suspension.ts`, sem criar parâmetro.

### 3.3 Curso e vão do arco ✅

Fonte: [dossiê D.4](dossie-pesquisa.md).

| Classe | Curso total (mm) | Vão de arco de projeto ⚠️ (mm) |
|---|---|---|
| Esportivo | 51–102 | 20–30 (rebaixado 5–15) |
| Hatch/sedã | 76–127 (compacto 100–150) | 30–45 |
| SUV | 150–180 | 40–60 |
| Picape / off-road | 200–250 | 40–60 |

- Compressão (jounce) é 60–70% do curso, extensão (rebound) 30–40% ✅.
- Regra de validação ⚠️ (D.4; a folga regulatória abaixo é ✅, a fórmula é `design-range`): `jounce ≤ vão + 10 mm (achatamento do pneu) − 5 mm (margem)`, senão aviso `CAR_SUSPENSION_ARCH_CLASH`. Folga radial mínima regulatória ≥10 mm (Europa) / ≥5 mm (Japão/EUA) ✅.

> **Incoerência jounce × vão (lacuna 11, achada em 12/12/2026):** as duas regras acima não fecham juntas. Com jounce de 60–70% do curso total e limite `vão + 5 mm`:
>
> | Classe | Jounce (mm) | Limite `vão + 10 − 5` (mm) |
> |---|---|---|
> | Esportivo | 31–71 | 25–35 |
> | Hatch/sedã | 46–89 | 35–50 |
> | SUV | 90–126 | 45–65 |
> | Picape / off-road | 120–175 | 45–65 |
>
> Só uma faixa estreita do esportivo (31–35 mm) e do hatch/sedã (46–50 mm) cabe; SUV e picape violam em toda a faixa. A causa é de geometria: o código não tem caixa de roda mais funda que o lábio (o vão visível é igual à folga interna). Opções: **(a)** profundidade de caixa de roda derivada; **(b)** limitar o curso **visual** da roda à folga e manter o curso **físico** separado. **Recomendação: (b).** Dono: Fase 2 do [plano](../PHYSICS_PLAN.md).

### 3.4 Mola, amortecedor e frequência de rodagem 🔢

Para um quarto de carro, massa suspensa `m` e rigidez da mola `k`:

- Frequência natural `f = (1/2π)·√(k/m)` ⇒ `k = m·(2π·f)²`.
- Deflexão estática `δ = m·g/k = g/(2π·f)²`.
- Amortecimento crítico `c_crit = 2·√(k·m)`; coeficiente real `c = 2·ζ·√(k·m)`.
- Razão de amortecimento ζ ⚠️ 0,2–0,3 (conforto) a 0,6–0,7 (esporte): o D.4 dá a faixa sem marca de fonte.

Exemplo conferido (massa suspensa de **300 kg por roda**, ⚠️ hipotética): `f = 1,2 Hz` ⇒ `k = 300·(2π·1,2)² = 17,05 kN/m`, `δ = 173 mm`. Com ζ = 0,3, `c = 2·0,3·√(17.055·300) = 1.357 N·s/m`.

**Faixa de frequência de rodagem** (conforto ~1,0–1,5 Hz, esporte ~1,5–2,0 Hz, corrida acima) é conhecimento geral de engenharia: marcar ⚠️ ❓ até haver fonte.

### 3.5 ✅ Conflito encontrado no próprio dossiê — resolvido em 12/12/2026

**Resolução (decisão de 12/12/2026, [plano §1.2](../PHYSICS_PLAN.md#12-saída-derivada-metadataphysics-campo-opcional-novo)):** `k` deriva da **frequência de rodagem** (seção 3.4), `k = m·(2π·f)²`, com `f` a frequência de rodagem (mola e pneu em série) e `c = 2ζ·√(k·m)` com a mesma taxa. O contrato carrega a **taxa na roda** (*wheel rate*); a taxa da mola real (`wheelRate / motionRatio²`) é só documental. A regra "deflexão = 25–35% do curso" **deixa de ser regra de derivação**; os 18–25 kN/m do D.4 viram **conferência** (para 300 kg, f = 1,2–1,5 Hz dá 17,1–26,6 kN/m: confere). O curso serve só para os limites de jounce e rebound e para o vão de arco. Detalhe e atalho do pneu em série: [plano, seção 1.2](../PHYSICS_PLAN.md#12-saída-derivada-metadataphysics-campo-opcional-novo).

**Interpretação adotada (a confirmar com fonte externa; lacuna 6):** o curso é medido **a partir do assentamento estático**, não da extensão total. É isso que deixa a deflexão estática derivada (≈ 110–173 mm para f = 1,5–1,2 Hz) maior que o "curso total" do D.4 sem contradição.

O texto abaixo é o registro original do conflito.

O [D.4](dossie-pesquisa.md) dá duas regras que **não fecham juntas**:

1. `k = m·g ÷ deflexão estática`, com deflexão = **25–35% do curso**.
2. Valores iniciais de rigidez de **18–25 kN/m** (hatch/sedã) etc.

Conta: curso de 120 mm, 30% ⇒ δ = 36 mm. Com m = 300 kg isso dá `k = 300·9,81/0,036 = 81,8 kN/m` e `f = 2,63 Hz` — rigidez de pista, não de rua. Já os 18–25 kN/m com m = 300 kg dão `δ ≈ 118–164 mm` e `f ≈ 1,2–1,5 Hz`, coerente com carro de rua, mas **maior que o curso total** de 76–127 mm.

Isto indica que "deflexão % do curso" não pode ser a regra de derivação, ou que "curso" ali significa outra coisa (por exemplo, curso até o batente, medido de queda total). **Decisão do plano:** derivar `k` pela **frequência de rodagem** (seção 3.4) e usar o curso só para o limite de compressão/extensão e para o vão de arco. Resolvido na Fase 0 (ver o bloco no início desta seção).

### 3.6 Escala de massa ✅

O próprio dossiê avisa: demos públicos usam chassi de 80–150 kg; carro real tem 1.200–2.500 kg. Sempre derivar `k` da massa e **validar por teste de assentamento** (a compressão estática deve bater com a deflexão derivada).

---

## 4. Pneu e tração

### 4.1 O que o repositório sabe

- ✅ Geometria do pneu: raio ISO. 205/55R16 ⇒ `203,2 + 112,75 = 315,95 mm ≈ 0,316 m` 🔢 ✓ (confere com D.4).
- ✅ `frictionSlip` 1,4 (pneu comum) a 2,8 (semi-slick) — referência de outro motor (cannon-es), **não é μ**.
- ✅ `wheels.treadPattern` existe (4 valores: `street`, `semi-slick`, `all-terrain`, `slick`), e, desde a Fase 3 (13/12/2026), define μ e Crr por uma tabela de dados, sem chave nova (ficha do [wheel-set](../vehicles/modules/wheel-set.md#extensão-adr-21); valores `design-range`).
- ❓ Não há μ por composto, nem rigidez de curva (Pacejka), nem coeficiente de resistência ao rolamento.

### 4.2 Modelo recomendado para o jogo 🔢

Três níveis, do mais barato ao mais fiel. O arcade usa o nível 1; o 2 e o 3 ficam como evolução:

1. **Limite de atrito por eixo:** `F_máx = μ·N`; aceleração máxima `μ·g` (com μ = 1,0 ⇒ 9,81 m/s²). A carga `N` vem de 2.3 (peso estático ± transferência). Sobre isso, uma curva suave `F = F_máx·tanh(k·s)` do escorregamento `s`.
2. **Círculo de atrito:** `√(Fx² + Fy²) ≤ μ·N`. Frear ou acelerar no limite tira aderência lateral. Isto dá subesterço/sobresterço por layout "de graça".
3. **Fórmula mágica de Pacejka** `F = D·sin(C·atan(B·s − E·(B·s − atan(B·s))))`. Exige coeficientes B, C, D, E por pneu ❓ sem fonte — **fora do escopo**.

⚠️ μ de partida (pneu de rua ~0,8–1,2; semi-slick acima; off-road menor em asfalto) vai como padrão ajustável, com ❓ de verificação.

### 4.3 Tração por layout 🔢

A força que o chão aceita é limitada só pelas rodas motrizes: `F_tração ≤ μ·N_motriz`. Com `a` a distância do CG ao eixo dianteiro, `b` ao traseiro e `aₓ` a aceleração: eixo dianteiro `N_f = W·b/L − m·aₓ·h/L` (cai ao acelerar), eixo traseiro `N_r = W·a/L + m·aₓ·h/L` (sobe); AWD soma os dois. Daí vem o caráter de cada layout do §2.2 sem tabela extra.

---

## 5. Motor e transmissão

### 5.1 O que o repositório sabe

- ✅ Tipo (combustão/híbrido/elétrico) e layout de escapamento existem ([ficha](../vehicles/modules/powertrain.md)). Motor, bateria e transmissão **não são modelados**.
- ✅ Elétrico é variante do `powertrain` ([ADR-03](../decisoes/adr-03-eletrico-variante.md)).
- ✅ Raras potências soltas: muscle car Chevelle SS 454 com 450 hp; hipercarro WEC máx. 500 kW.
- ❓ **Não há potência, torque, rotação, nem relação de marchas por carro.** Tampouco massa para derivar relação peso-potência.

### 5.2 Modelo recomendado 🔢

Força na roda: `F = T_motor · G_total · η / r_roda`, com `G_total = relação_de_marcha × relação_final`, `η` ≈ 0,85–0,92 ⚠️ e `r_roda` do pneu (4.1).

- **Combustão:** curva de torque por três pontos (rotação de torque máximo, de potência máxima, de corte). Potência `P = T·ω`. Marcha automática simples escolhe a relação que dá mais força na roda.
- **Elétrico:** torque constante até a rotação-base, depois potência constante `T = P/ω`. Uma só relação fixa.
- **Limite de potência:** `a = (P/v − resistências)/m`. Em baixa velocidade manda a tração (`μ·N`), em alta manda a potência. O cruzamento é o ponto em que o carro "para de patinar".
- **Velocidade final:** onde `η·P = F_arrasto·v + F_rolamento·v`.

### 5.3 Resistências 🔢

- Aerodinâmica `F = ½·ρ·v²·Cd·A`. O dossiê (§15.3 visual) cita 441 N a 120 km/h (v = 33,33 m/s), ≈ 14,7 kW; isso implica `Cd·A ≈ 0,65 m²` 🔢 (441 ÷ (0,5·1,225·1111)), por exemplo Cd 0,32 × A 2,0 m². ❌ O estimador de Cd **não existe no código**. Está **especificado** no dossiê de pesquisa ([D.2](dossie-pesquisa.md): `Cd = base + Σ delta`, MAE 0,020 em 9 âncoras; área frontal `0,85×L×A`, validada em **um** carro) e **planejado** como P1-3 no [plano de implementação](../IMPLEMENTATION_PLAN.md). Até ele existir, a Fase 4 usa o CdA da faixa provisória (lacuna 7).
- Rolamento `F = Crr·m·g`. Com Crr ≈ 0,012 ⚠️ e 1.100 kg ⚠️: ≈ 129 N. O `ROLLING_DRAG = 0,5 m/s²` do código atual (≈ 550 N para essa massa) é arcade e **não** deve ser lido como física.
- ❓ Sem coeficiente de sustentação (Cl / downforce).

---

## 6. Lacunas que bloqueiam números "de verdade"

Cada item precisa de **fonte externa ou decisão do mantenedor** antes de virar valor fixo. Até lá, entram como padrão ⚠️ ajustável e visível na ficha do módulo.

Os [7 repositórios de física avaliados](referencias-fisica-externas.md) **não fecham nenhuma destas lacunas**: nenhum cita fonte para os seus números. Eles dão faixas de conferência (`design-range`) para os itens 1, 2, 3, 5, 6, 8 e para a área frontal do item 7 (seção 5 daquele documento).

| # | Lacuna | Impacto | Como destravar | Dono | Faixa provisória (`design-range`) |
|---|---|---|---|---|---|
| 1 | Massa por carro/classe (e por tipo de chassi/powertrain) | rigidez, transferência de carga, aceleração | Tabela de 10–20 carros com massa de fabricante, cruzada com a tabela de âncoras | Mantenedor aprova a fonte | 800–1780 kg (Fase 1: faixas por classe de 550 a 2.700 kg em `CAR_MASS_CLASSES`, ainda `design-range`) |
| 2 | Altura do CG por classe | transferência de carga, rolagem | Fonte externa, ou regra derivada de `H` e da altura livre ❓ | Fase 1 + fonte externa | 0,30–0,58 m (Fase 1: fração 0,27–0,31 da altura útil, ainda `design-range`; SUV e picape passam de 0,58 m, ver [PHYSICS_PLAN](../PHYSICS_PLAN.md#fase-1--massa-cg-e-distribuição)) |
| 3 | μ por padrão de banda e Crr | aderência e resistência | Fonte externa; manter padrão ajustável | Fonte externa; mantenedor aprova (**aberta, não bloqueia:** Fase 3 implementada com valores de projeto `design-range` em 13/12/2026) | μ 1,0–1,15; Crr 0,012–0,015 (só `street`). **Usado:** μ `all-terrain` 0,90, `street` 1,05, `semi-slick` 1,20, `slick` 1,40; Crr 0,013 nas quatro ([wheel-set](../vehicles/modules/wheel-set.md#extensão-adr-21)) |
| 4 | Potência/torque/rotação por motor | aceleração, velocidade final | Fichas de fabricante por classe de motor | Fichas de fabricante (**aberta, não bloqueia:** Fase 3 implementada com valores de projeto `design-range` em 13/12/2026) | **Usado:** cinco classes de combustão de 60 a 330 kW e de 110 a 540 N·m, e cinco de elétrico de 70 a 450 kW ([powertrain](../vehicles/modules/powertrain.md#tabelas-e-dinamômetro-v6)); o 0–100 do carro padrão (6,92 s) ficou abaixo da faixa de sanidade de 8–14 s: decisão do mantenedor em aberto |
| 5 | Relações de marcha e final | força na roda por marcha | Mesma fonte do item 4 | Mesma fonte do 4 (**aberta, não bloqueia:** Fase 3 implementada em 13/12/2026) | 1ª 3,6–3,8; última 0,72–0,84; final 3,0–4,44. **Usado:** `short` 3,80 → 0,84 com final 4,44; `medium` 3,70 → 0,80 com 3,90; `long` 3,60 → 0,72 com 3,00; elétrico: uma relação, final 9,0 |
| 6 | Frequência de rodagem por classe | rigidez e amortecimento | Fonte externa; o conflito da seção 3.5 já foi resolvido na Fase 0 | Fonte externa (aberta, não bloqueia: Fase 2 implementada com 1,5 Hz e ζ 0,31 `design-range` por decisão do mantenedor de 12/12/2026) | 1,35–1,6 Hz; ζ 0,30–0,32 |
| 7 | Cl (downforce) e área frontal por malha | arrasto e aderência em alta | Projetar a malha; Cl fora do escopo inicial | Fase 4 (a Fase 3 usa **0,67 m² provisório** e igual para todo carro, `CAR_DRAG_AREA_SQUARE_METERS`, `shortcut:` até o estimador de Cd) | CdA 0,62–0,72 m² |
| 8 | Inércia de guinada | resposta de esterço | Calibrar por jogo-teste ou fonte | Fase 4 | `Iz = 0,95·m·a·b` (FSAE) × fator de calibração a decidir; o alvo `Iz/m ≈ 1,8 m²` vem só do drive-game, e a heurística dá 1,33–1,58 m² nos nossos exemplos |
| 9 | Coeficientes de pneu (Pacejka) | fidelidade de curva | Fora do escopo; revisar se o jogo pedir simulação | Nenhum (só por ADR novo) | — |
| 10 | Calibração da sensação | "carro bom de dirigir" | O mantenedor dirigir em GPU real (já pendente no ADR-18) | Mantenedor em GPU real | — |
| 11 | Curso de jounce × vão de arco (seção 3.3) | aviso `CAR_SUSPENSION_ARCH_CLASH` dispara em quase todo carro | **Decidido e implementado na Fase 2 (opção b):** curso visual limitado a `vão + 10 − 5 mm` e curso físico separado; aviso confere o vão mínimo da classe | Fase 2 ✅ | — |

As faixas provisórias vêm dos [repositórios externos](referencias-fisica-externas.md#5-faixas-para-conferir-os-nossos-números) e entram como `design-range`, nunca como `dossie`. As lacunas 1–10 vêm do levantamento original; a 11 foi achada em 12/12/2026 ao conferir o vão de arco no código.

---

## 7. O que isto significa para o plano

1. **Dá para começar já** por suspensão e direção (dados ✅ e contas 🔢 conferidas), e por distribuição de peso por layout (✅).
2. **Massa, potência e aderência entram como padrões ⚠️ derivados da receita** — não como "fato" — até a lacuna correspondente fechar.
3. A física de jogo continua **arcade, pura e determinística** (decisão em [ADR-21](../decisoes/adr-21-fisica-por-carro.md), caminho A confirmado pelo mantenedor em 12/12/2026): os números por carro substituem as constantes globais, sem biblioteca de física.
4. A regra do dossiê vale: **colisor e roda saem dos mesmos números que geram a malha**, nunca da medição da malha.
