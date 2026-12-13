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
| 1 | Massa por carro/classe (e por tipo de chassi/powertrain) | rigidez, transferência de carga, aceleração | Tabela de 10–20 carros com massa de fabricante, cruzada com a tabela de âncoras | Parcial na Fase 4a (piso do SUV em `dossie`) | 800–1780 kg (Fase 4a: SUV **1.200–2.400 kg** com piso `dossie` pelo VW T-Cross 1.252 kg; sedã **1.100–1.850 kg** `design-range` conferido pelo Opala 1970 1.125 kg na *Quatro Rodas*; demais classes 550–2.700 kg, densidades e fatores de estrutura seguem `design-range`) |
| 2 | Altura do CG por classe | transferência de carga, rolagem | Frações ajustadas às bandas medidas NHTSA/SAE 1999-01-1336 (carros 0,511–0,561 m, SUV 0,600–0,752 m, picape 0,547–0,706 m, p10–p90) | Recalibrada na Fase 4a (bandas `dossie`, frações `design-range`) | Fase 4a: frações 0,297 (`hatch-city`), 0,307 (`hatch`), 0,30 (`sedan`), 0,29 (`wagon`), 0,343 (`coupe-sport`, revisada de 0,27), 0,31 (`suv`), 0,30 (`pickup`). **Nota:** a NHTSA mede *com motorista* e a nossa massa é *sem motorista*; `hatch-city` e `coupe-sport` usam ±0,015 m por terem presets nos dois extremos ([chassis](../vehicles/modules/chassis.md#lacunas-registradas)) |
| 3 | μ por padrão de banda e Crr | aderência e resistência | Fontes primárias para `street` e μ de `slick`; `all-terrain` e `semi-slick` só com secundárias | Parcial na Fase 4a (`street` e μ `slick` são `dossie`) | **Fase 4a:** `street` μ **0,90** (`dossie`, Han et al. 2022 `[0,80; 0,92]`) e Crr **0,0085** (`dossie`, Reg. UE 2020/740 A–D `0,0065–0,0105`); `slick` μ **1,50** (`dossie`, Pacejka 2006) e Crr **0,0080** (`design-range`); `all-terrain` μ **0,85** / Crr **0,0095** (`design-range`, conf. promobil); `semi-slick` μ **1,05** / Crr **0,0090** (`design-range`, conf. UHP 0,99–1,08) ([wheel-set](../vehicles/modules/wheel-set.md#extensão-adr-21)) |
| 4 | Potência/torque/rotação por motor | aceleração, velocidade final | Fichas primárias de fabricante por classe de motor | Parcial na Fase 4a (4 combustão + 1 elétrico `dossie`) | **Fase 4a:** picos dentro de ±15 % das âncoras primárias viram `dossie` (combustão: `economy` HB20 1.0, `standard` VW 1.0 TSI, `performance` Golf GTI / RB26DETT, `high-performance` Mustang GT 5.0; elétrico: `standard` BYD Dolphin Plus 150 kW/310 N·m). Combustão `work` (Hilux +20 %/+16 %), demais elétricos, marcha lenta, corte e giros de pico seguem `design-range` ([powertrain](../vehicles/modules/powertrain.md#tabelas-e-dinamômetro-v6)) |
| 5 | Relações de marcha e final | força na roda por marcha | Fichas primárias pelo total (marcha × final) | Fechada para combustão na Fase 4a (`dossie`); elétrico `design-range` | Envelope primário da amostra: 1ª total 12,7–19,8; última 2,1–3,9. **Fase 4a:** `long` ajustado de final 3,00 → **3,60** (1ª total 10,80 → 12,96). `short` (HB20 1.0 MT), `medium` (MX-5 2020 MT) e `long` (HB20 1.0T AT) em `dossie`; elétrico `[1]` × 9,0 segue `design-range` |
| 6 | Frequência de rodagem por classe | rigidez e amortecimento | Faixas primárias abertas situam passeio em 1,0–1,5 Hz (dianteira med. ~1,12–1,33 Hz; ζ típico 0,25–0,4); a Fase 5 adotou tabela por segmento (`SUSPENSION_DESIGN_RANGES`) ainda em `design-range` (padrão 1,5 Hz / ζ 0,31 para preservar o carro-base) | **Parcial** (`design-range` na Fase 5) | Default 1,5 Hz e ζ 0,31; tabela por segmento na Fase 5 (1,05–1,85 Hz / ζ 0,28–0,50). Fontes abertas conferidas em 13/12/2026: Sharma et al. IOP 2020 `[P]`, Dixon (via espelho não oficial) e Milliken reproduzido em *Suspension 101* `[S]` |
| 7 | Cl (downforce) e estimador de Cd / área frontal | arrasto e aderência em alta | Estimador de Cd v1 do D.2 ligado em `drivetrain.ts`; Cl e projeção de malha ficam para depois | **Cd v1 implementado na Fase 4a** (Cl fora do escopo) | Bases DrivAerNet++ e Hilux VIII (`dossie`); deltas (`design-range`); `A = 0,85 × L × A` (`shortcut:`); `0,67 m²` mantido apenas como fallback para monoposto, cockpit aberto e pioneiro ([ground.car](../vehicles/families/ground.car.md#aerodinâmica)) |
| 8 | Inércia de guinada | resposta de esterço | Base medida NHTSA/SAE 1999-01-1336 | **Fechada na Fase 4a (`dossie`)** | `Iz = k·m·a·b` em `src/model/physics/mass.ts` (`deriveYawInertia`), com medianas NHTSA `k = 1,095` (carro), `1,055` (SUV) e `0,949` (picape) (`dossie`) |
| 9 | Coeficientes de pneu (Pacejka) | fidelidade de curva | Fora do escopo; revisar se o jogo pedir simulação | Nenhum (só por ADR novo) | — |
| 10 | Calibração da sensação | "carro bom de dirigir" | O mantenedor dirigir em GPU real (já pendente no ADR-18) | Mantenedor em GPU real | **Fase 4b (13/12/2026):** números medidos no `stepDrive` (esterço a 63 % em 0,058 s, raio a 30 km/h 12,01 m, raio a 10 km/h 4,15 m, 0–100 igual ao dinamômetro, frenagem 44,6 m) em [PHYSICS_PLAN](../PHYSICS_PLAN.md#fase-4b--integração-na-direção-stepdrive); o julgamento em GPU real **segue aberto** |
| 11 | Curso de jounce × vão de arco (seção 3.3) | aviso `CAR_SUSPENSION_ARCH_CLASH` dispara em quase todo carro | **Decidido e implementado na Fase 2 (opção b):** curso visual limitado a `vão + 10 − 5 mm` e curso físico separado; aviso confere o vão mínimo da classe | Fase 2 ✅ | — |
| 12 | Constantes de calibração do `stepDrive`: freio-motor, ângulo de deriva de pico, demanda e viés de freio | frenagem, curva e sensação de soltar o pedal | Fonte primária para freio-motor; viés de freio (`60–70 %` D, Chalmers MMF062 `[P]`) e α de pico (`9–11°` passeio, Stanford/Pacejka + TU/e `[P]`) conferidos; α de pico passou a 9° `dossie` na calibração sim-cade de 13/12/2026 | Fase 4b ✅ (`design-range`) | `ENGINE_BRAKING_TORQUE_FRACTION = 0,15` (sem fonte); `TIRE_SLIP_ANGLE_AT_PEAK_RADIANS = 9°` (`dossie`: Pacejka medido 9–11°, rejeitando os 18° legados de Wong; os 5° anteriores eram calibração de raio do arcade) com `TIRE_SHAPE_FACTOR = 1,3`; `FULL_BRAKE_FRICTION_DEMAND_FRACTION = 0,95`; `DEFAULT_BRAKE_FRONT_BIAS_RATIO = 0,65` (centro de 0,60–0,70 `[P]`, sem `brake` em `VehiclePhysicsSummary` v1) ([PHYSICS_PLAN](../PHYSICS_PLAN.md#fase-4b--integração-na-direção-stepdrive)) |

As faixas provisórias vêm dos [repositórios externos](referencias-fisica-externas.md#5-faixas-para-conferir-os-nossos-números) e entram como `design-range`, nunca como `dossie`. As lacunas 1–10 vêm do levantamento original; a 11 foi achada em 12/12/2026 ao conferir o vão de arco no código e a 12 em 13/12/2026 ao calibrar o `stepDrive` (Fase 4b).

---

## 7. O que isto significa para o plano

1. **Dá para começar já** por suspensão e direção (dados ✅ e contas 🔢 conferidas), e por distribuição de peso por layout (✅).
2. **Massa, potência e aderência entram como padrões ⚠️ derivados da receita** — não como "fato" — até a lacuna correspondente fechar.
3. A física de jogo continua **arcade, pura e determinística** (decisão em [ADR-21](../decisoes/adr-21-fisica-por-carro.md), caminho A confirmado pelo mantenedor em 12/12/2026): os números por carro substituem as constantes globais, sem biblioteca de física.
4. A regra do dossiê vale: **colisor e roda saem dos mesmos números que geram a malha**, nunca da medição da malha.

---

## Superfícies da pista — pesquisa 13/12/2026

Atrito pneu×superfície e resistência ao rolamento por material, pesquisados em profundidade (subagente de pesquisa, 13/12/2026) para as zonas da pista. Valores para pneu de rua; `μdesl` é o coeficiente com a roda travada/patinando. Só as quatro primeiras linhas foram implementadas (como fatores sobre o pneu `street`, `SURFACES` em `src/model/play/track.ts`); molhado, terra e areia ficam registrados para quando houver clima/superfície nova — sem fonte primária aberta, o valor é `design-range`.

| Superfície | μ pico | μ deslizante | Crr | Procedência | Fonte |
|---|---:|---:|---:|---|---|
| Asfalto seco | 0,90 | 0,75 | 0,0085 | pico/Crr `dossie` | Han et al. 2022; Reg. UE 2020/740 |
| Asfalto molhado | 0,60 | 0,50 | 0,011 | pico `dossie` (Chalmers MMF062 Tab. 1.3) | Noon 1994 via Cenek et al.; NCHRP W108 |
| Concreto/zebra pintada seco | 0,85 | 0,70 | 0,011 | `design-range` | Nassiri et al. 2018 (BPN em campo 84–88 seco) |
| Grama seca (escape aparada) | 0,45 | 0,38 | 0,050 | deslizante `dossie` | Cenek et al., azevém curto, carro instrumentado |
| Grama molhada | 0,30 | 0,24 | 0,080 | deslizante `dossie` | Cenek et al. |
| Cascalho rolado (compactado) | 0,60 | 0,55 | 0,020 | `design-range` | Wong 1993 via HPWizard; Engineering ToolBox |
| Cascalho solto (brita de escape) | 0,45 | 0,35 | 0,060 | `design-range` | Noon 1994 via Cenek et al.; Engineering ToolBox |
| Terra batida/argila seca | 0,68 | 0,62 | 0,050 | `design-range` | Wong 1993 via HPWizard |
| Terra/argila molhada | 0,45 | 0,35 | 0,100 | `design-range` | NASA TN D-6813 (queda lateral qualitativa) |
| Areia solta | 0,45 | 0,35 | 0,250 | μ sem fonte · Crr `dossie` | Chalmers MMF062 Fig. 2-12 |

Fatores implementados (razões sobre o pneu `street`, μ 0,90/Crr 0,0085): asfalto `1 / 1`; zebra `0,95 / 1,2` (μ 0,855, Crr 0,010); cascalho solto `0,50 / 7` (μ 0,45, Crr 0,060); grama `0,42 / 6` (μ 0,38, Crr 0,051). Armadilhas registradas pela pesquisa: (1) trenó de arrasto superestima o atrito de grama (`0,68–0,80`) contra o carro real (`0,36–0,38`) — vale só o ensaio com carro; (2) o μ de brita cai de `0,60` (rolada) para `0,35–0,45` (solta) porque os grãos rolam sob o pneu; (3) em grama, o Crr alto (afundamento) freia o carro mais que o μ baixo — os dois termos são independentes no modelo.

---

## Fontes

Fontes primárias usadas na recalibração da Fase 4a (todas consultadas/acessadas em **13/12/2026**; os valores marcados `dossie` apontam para elas):

1. **Heydinger, G. J., Bixel, R. A., Garrott, W. R., Pyne, M., Howe, J. G., Guenther, D. A.** — *Measured Vehicle Inertial Parameters — NHTSA's Data Through November 1998*, SAE Technical Paper 1999-01-1336 (versão pública NHTSA), 1999. URL: https://static.nhtsa.gov/nhtsa/downloads/NRD/Research/pre-2026/sae1999-01-1336.pdf · Acesso: 13/12/2026. *(Bandas p10–p90 de altura do CG com motorista; medianas de `Iz/(m·a·b)`.)*
2. **Han, S., et al.** — Artigo revisado por pares sobre atrito pneu–asfalto seco (`[0,80; 0,92]`), *Actuators* 11(2):59, 2022. URL: https://mdpi.com/2076-0825/11/2/59 · Acesso: 13/12/2026. *(μ `street` = 0,90.)*
3. **Pacejka, H. B.** — *Tyre and Vehicle Dynamics*, Elsevier/Butterworth-Heinemann, 2006 (trecho via índice ScienceDirect, DOI `10.1016/B978-075066918-4/50001-0`). URL: https://doi.org/10.1016/b978-075066918-4/50001-0 · Acesso: 13/12/2026. *(μ `slick` = 1,50, borda inferior de 1,5–2,0.)*
4. **União Europeia** — *Regulamento (UE) 2020/740 do Parlamento Europeu e do Conselho (rotulagem de pneus, Anexo I, classes C1)*, 2020 (espelho UNEP). URL: https://leap.unep.org/sites/default/files/legislation/files/act-directive-2020-740-eng-2021-10-28.pdf · Acesso: 13/12/2026. *(Crr `street` = 0,0085 dentro das classes A–D `0,0065–0,0105`.)*
5. **National Academies / Transportation Research Board (TRB)** — *Tires and Passenger Vehicle Fuel Economy* (Special Report 286), 2006 (trecho via índice de busca). URL: https://nap.nationalacademies.org/read/11620/chapter/8 · Acesso: 13/12/2026. *(Conferência Crr de pneus de reposição `0,007–0,014`, média ~0,01.)*
6. **Volkswagen do Brasil** — *Ficha Técnica — T-Cross 200 TSI automático* (presskit VW). URL: https://vw-digital-cdn-br.itd.vw.com.br/assets/newsroom-cdn-br-ps/Ficha%20T%C3%A9cnica%20-%20200%20TSI%20autom%C3%A1tico.pdf · Acesso: 13/12/2026. *(Massa em ordem de marcha 1.252 kg — piso SUV 1.200 kg; motor `standard` 94 kW / 200 N·m.)*
7. **Hyundai Motor Central & South America** — *Ficha Técnica — Novo HB20 26/27 (Kappa 1.0 12V Flex MT e 1.0 Turbo GDI AT)*, 2026. URL: https://hyundai-csa-news.com/wp-content/uploads/2026/03/202602-Ficha-Tecnica-Novo-HB20-26-27.pdf · Acesso: 13/12/2026. *(Motor `economy` 58,8 kW / 100,0 N·m; marchas `short` totais 19,79 / 3,92; marchas `long` totais 14,89 / 2,62.)*
8. **Volkswagen do Brasil** — *Ficha Técnica — Golf GTI* (presskit VW). URL: https://vw-digital-cdn-br.itd.vw.com.br/assets/newsroom-cdn-br-ps/Ficha%20T%C3%A9cnica%20Golf%20GTI.pdf · Acesso: 13/12/2026. *(Motor `performance` 169 kW / 350 N·m.)*
9. **Nissan Motor Co., Ltd.** — *Nissan Heritage Collection: Skyline GT-R V·spec II (BNR34)*, 2000. URL: https://www.nissan-global.com/EN/HERITAGE/280_skyline_gt-r_v-spec_ii.html · Acesso: 13/12/2026. *(Motor `performance` RB26DETT 206 kW / 392 N·m; massa 1.560 kg.)*
10. **Ford Motor Company** — *2026 Mustang GT Fastback (5.0L V8)*, 2026. URL: https://www.ford.com/cars/mustang/models/gt-fastback/ · Acesso: 13/12/2026. *(Motor `high-performance` 480 hp = 357,9 kW / 415 lb·ft = 562,7 N·m.)*
11. **BYD Brasil** — *Ficha Técnica — BYD Dolphin Plus (V2)*, 2026. URL: https://www.byd.com/material/__CN/byd-site/br/fichas-tecnicas-2026/update-13-07-2026/07-13-2026---ficha-txiunica/BYD_DolphinPlus_V2.pdf · Acesso: 13/12/2026. *(Motor elétrico `standard` 150,0 kW / 310 N·m.)*
12. **Nissan North America** — *2026 Nissan LEAF Specs & Trims*, 2026. URL: https://www.nissanusa.com/vehicles/electric-cars/leaf/specs-trims.html · Acesso: 13/12/2026. *(Conferência elétrico `standard` 159,6 kW / 353,9 N·m.)*
13. **Mazda North American Operations** — *2020 MX-5 Miata Features & Specifications*, 2020. URL: https://www.mazdausa.com/siteassets/pdf/owners-optimized/2020/mx-5-miata/2020-mx-5-miata-features-specs.pdf · Acesso: 13/12/2026. *(Marchas `medium` totais 14,58 / 2,87.)*
14. **Toyota Motor Europe (UK)** — *Hilux Technical Specifications (1GD-FTV 2.8 diesel)*, 2022. URL: https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/220419M-Hilux-Tech-Spec.pdf · Acesso: 13/12/2026. *(Conferência classe `work` 150 kW / 500 N·m — fora da banda ±15 %, mantém `design-range`.)*
15. **Elsholz, M. / DrivAerNet++ (CFD/TUM) e IATS 2013 (2D CFD)** — citados no [dossiê de pesquisa, Apêndice D](dossie-pesquisa.md#apêndice-d--fase-4-aero-estimador-de-cd-validação-e-física-2026-12-04). Acesso: 13/12/2026. *(Bases fastback 0,236, notchback 0,234, estateback 0,280, assoalho +0,032, curva do difusor e Hilux VIII 0,394 do estimador de Cd v1.)*
16. **Jacobson, B., et al.** — *Vehicle Dynamics Compendium for course MMF062*, Chalmers University of Technology, 2016. URL: https://publications.lib.chalmers.se/records/fulltext/244369/244369.pdf · Acesso: 13/12/2026. *(Faixa de projeto clássica de viés de freio dianteiro `60..70 %` em carros de passeio sem ABS, sustentando o centro `0,65` de `DEFAULT_BRAKE_FRONT_BIAS_RATIO`.)*
17. **Gerdes, J. C. / Stanford CDR** — *The Tire Model* (notas de curso com coeficientes completos de Bakker–Nyborg–Pacejka) e **van der Steen, R.** — *Tyre/road friction modeling* (tese TU/e, 2010, DOI `10.6100/IR692262`). URLs: http://www-cdr.stanford.edu/dynamic/bywire/tires.pdf e https://pure.tue.nl/ws/files/2976207/692262.pdf · Acesso: 13/12/2026. *(Ângulo de deriva de pico lateral `9,0–10,8°` sob carga típica de passeio, divergindo do valor legado `~18°` citado no texto de Wong contra a própria Fig. 1.23.)*
18. **União Europeia — EPREL** — *Regulamento (UE) 2020/740*, registros C1 #2812137 (`Hoosier TrackAttack PRO`) e #2452606 (`Toyo Proxes R888R`). URL: https://eprel.ec.europa.eu/fiches/tyres/Fiche_2812137_EN.pdf · Acesso: 13/12/2026. *(Corroboração regulatória classe D `0,0091–0,0105` para pneus semi-slick; `tire.ts` manteve `0,0090` `design-range`.)*
19. **Sharma, A., et al.** — *IOP Conf. Ser.: Mater. Sci. Eng.* 810 012056 (2020, citando Gillespie 1992) `[P]`, **Lyman, S.** — *Suspension 101* `[S]` (reproduzindo tabela de carros de produção atribuída a Milliken SAE 2002) e **Dixon, J. C.** — *The Shock Absorber Handbook* 2ª ed. e *Suspension Geometry and Computation* (consultados via espelho não oficial em `wanderlodgegurus.com`). URL: https://iopscience.iop.org/article/10.1088/1757-899X/810/1/012056/pdf · Acesso: 13/12/2026. *(Frequências naturais típicas de passeio 1,0–1,5 Hz, dianteiras medidas 1,12–1,33 Hz, ζ em passeio ~0,25–0,4; mantém `SUSPENSION_DESIGN_RANGES` como `design-range` na Fase 5.)*
