# Referências de física avaliadas (7 repositórios externos)

Estado: **pesquisa concluída, nada portado** · 12/12/2026 · Serve a: [plano de física](../PHYSICS_PLAN.md) · [dossiê](fisica-veicular.md) · [ADR-21](../decisoes/adr-21-fisica-por-carro.md) (provisória; caminho A confirmado pelo mantenedor em 12/12/2026).

## Resposta curta

- **Nenhum dos 7 vira dependência.** Nenhum é biblioteca TypeScript pronta, determinística e sem DOM. O mantenedor escolheu o caminho A do ADR-21 em 12/12/2026 (física arcade derivada, sem biblioteca; o caminho B só volta com ADR novo).
- **Quase nada é copiável como está.** As linguagens são outras (C++ da Unreal, C++/Eigen, KingCobra, Python), ou o código depende de Three.js e de estado global.
- **O valor está em três coisas:** fórmulas pequenas para reescrever em TS, faixas de números para conferir os nossos, e métodos de teste.
- **Quatro são referência forte:** KinetiForge, Open-Car-Dynamics, FSAE e drive-game. **Três são referência leve:** TarboCharger, car-physics-pacejka e racecar-physics-sim.
- **O drive-game é consumidor, não só referência.** Ele já carrega o GLB do VehicleCraft e espera de nós massa, CG, inércia e motor por carro. A Fase 5 (exportar `extras`) tem cliente real.
- **Nenhum repositório cita fonte para os seus números.** As faixas abaixo servem para conferir ordem de grandeza (`design-range`), nunca como dado medido.

## Como foi feito

1. Clone raso de cada repositório, **só leitura**: nada foi executado nem instalado.
2. Um agente de análise por repositório, com leitura de arquivo e linha.
3. Um verificador adversarial por repositório, que tentou refutar cada afirmação. As correções dele já estão aplicadas aqui.
4. Commits lidos: FSAE `ad3709e`. Os outros foram lidos no `HEAD` padrão de 12/12/2026.

As linhas citadas (`arquivo:linha`) valem para esses commits. Se o repositório mudar, confira antes de usar.

---

## 1. Visão geral

| Repositório | Linguagem | Licença | Veredito | Melhor uso | Fases |
|---|---|---|---|---|---|
| [KinetiForge](https://github.com/myoozy/KinetiForge-Vehicle-System) | C++ (Unreal 5.3, cm/kg) | MIT | **referência forte** | fórmulas de câmbio, amortecimento crítico, Ackermann, aderência por carga, baixa velocidade | 1, 2, 3, 4 |
| [Open-Car-Dynamics](https://github.com/TUMFTM/Open-Car-Dynamics) | C++20/Eigen (+ bindings Python) | Apache-2.0 | **referência forte** | estrutura de duplo-trilho, transferência de carga, relaxação de pneu estável | 2, 4 |
| [FSAE Simulator](https://github.com/diegolin156/Open-source-FSAE-Vehicle-Dynamics-Simulator) | JavaScript num único `index.html` (espanhol) | MIT | **referência forte** | transferência de carga, quarto de carro, sensibilidade à carga, slip combinado, limiares didáticos | 1, 2, 3, 4, 5 |
| [drive-game](https://github.com/raillen/drive-game) | JavaScript + Three 0.165 | MIT (código); pistas ODbL; modelos CC | **referência forte + consumidor** | curva de torque, curva de pneu, dados de carros, testes headless, campos que o jogo espera | 0, 3, 4, 5 |
| [TarboCharger](https://github.com/DivyanshuSinha136/TarboCharger) | KingCobra (`.kc`) | MIT | referência leve | autoajuste de embreagem e trocas de marcha, faixas de aceitação | 0, 3, 6 |
| [car-physics-pacejka](https://github.com/svenlr/car-physics-pacejka) | Python/CasADi → C++ | BSD-2-Clause | referência leve | método de similaridade (Pacejka combinado) se um ADR futuro pedir | fora do plano |
| [racecar-physics-sim](https://github.com/gavin-edgley/racecar-physics-sim) | JavaScript + cannon-es | "ISC" só no `package.json`, sem arquivo LICENSE | referência leve | dados do RX-8 e metas do documento de design | 0, 6 |

---

## 2. Licenças: o que cada uso obriga

Regra prática adotada aqui (não é parecer jurídico):

- **Reescrever a partir da fórmula** (ler a ideia, escrever o nosso TS com os nossos nomes e testes) não traz código de terceiros. Mesmo assim, cite o repositório nesta página para rastreabilidade.
- **Traduzir linha a linha** conta como copiar. Isso exige entrada em [THIRD_PARTY_NOTICES](../../THIRD_PARTY_NOTICES.md) **no mesmo commit**, com o texto da licença e o titular.
- **Qualquer dependência nova exige ADR** com custo e licença (AGENTS.md). Nenhuma está proposta.

| Repositório | Titular | Se traduzir código | Nunca copiar |
|---|---|---|---|
| KinetiForge | Zhengyi Miao | aviso MIT | a pasta `Content/` (binários da Unreal sem licença declarada) |
| Open-Car-Dynamics | Simon Sagmeister (2026) | Apache-2.0: manter o aviso, marcar arquivos modificados, cláusula de patente | — |
| FSAE | Diego Lin (2026), arquivo `license` | aviso MIT | o Three.js r128 embutido minificado em `index.html:802-808` (outro titular) |
| drive-game | bwchoi (2026); upstream esc5221 | aviso MIT do upstream (o fork não muda o titular) | pistas (ODbL) e modelos (CC-BY-SA / CC-BY-NC) |
| TarboCharger | Divyanshu Sinha (2026) | aviso MIT | — |
| car-physics-pacejka | Sven Langner (2022) | BSD-2: aviso, condições e isenção também no material distribuído (o bundle JS conta como "forma binária") | — |
| racecar-physics-sim | provável Gavin Edgley (autor do único commit) | ISC com o nome do autor; licença ambígua, **evitar copiar** | — |

---

## 3. Por repositório

### 3.1 KinetiForge (myoozy) — referência forte

**O que é:** plugin de veículo para Unreal 5.3 em C++, com unidades em cm e kg. Os solvers puros ficam em `Source/KinetiForge/Private/`.

**Padrões úteis como ordem de grandeza:**

| Item | Valor |
|---|---|
| Mola | 350 N/cm (35 000 N/m) |
| Amortecimento ζ | compressão 0,4 · retorno 0,6 |
| Curso | 20 cm |
| Motor | 400 N·m · marcha lenta 900 rpm · máximo 6000 rpm · inércia 0,2 kg·m² |
| Atrito do motor | 50 N·m + 0,005·rpm |
| Marchas | 3,636 · 2,386 · 1,869 · 1,472 · 1,137 · 0,842 · final 3,0 · η 0,9 |
| Freio | 2500 N·m por eixo |
| Cd | 0,3 |

**Fórmulas que valem a pena reescrever (Private/):**

| Ideia | Onde | Fase |
|---|---|---|
| Massa suspensa por roda a partir do CG (alavanca) | `VehicleWheelCoordinatorComponent.cpp:292-487` | 1 |
| Amortecimento crítico `c = 2√(k·m)` | `VehicleSuspensionSolver.cpp:2086-2205` | 2 |
| Ackermann por geometria | `VehicleAxleSolver.cpp:80-124` | 2 |
| Gerador de relações de marcha com viés (da 1ª à última) | `VehicleGearboxSolver.cpp:92-141` | 3 |
| Atrito e marcha lenta do motor | `VehicleEngineSolver.cpp:25-202, 301-345` | 3 |
| Trem de força e diferencial | `VehicleTransmissionSolver.cpp:32-104` · `VehicleDifferentialSolver.cpp:6-76` | fora (§5 do plano) |
| Aderência sensível à carga | `VehicleWheelSolver.cpp:731-768` | 4 |
| **Mistura de baixa velocidade do ângulo de deriva** | `VehicleWheelSolver.cpp:627-649` | 4 |
| Câmbio automático | `VehicleDriveAssemblyComponent.cpp:497-657` | 4 |
| Aerodinâmica `½ρv²·A·C` (ρ = 1,225) | `VehicleAeroVolumeComponent.cpp:38-50` · `VehicleAirfoilComponent.cpp:48-88` | 4 |

**O que o verificador acrescentou:**

- O ângulo de deriva não é só `asin(−Vy/|V|)`. Em baixa velocidade ele é misturado com `−deg(Vy)` por um fator que vai de 0 a 1 entre |V|² = 0,01 e 0,1, com limite de ±90°. **Sem isso o carro treme parado.**
- Superfícies combinam atrito por modo (média, produto, mínimo, máximo): `VehicleWheelSolver.cpp:217-234`. Serve para asfalto, terra e grama.
- O slip combinado usa `CombinedSlipBias` 0,5 e interferências longitudinal↔lateral.
- `EngineOffRPM = 0,7 × marcha lenta`; `IdleThrottle` sai do torque pedido.
- O plugin **não deriva CG nem inércia**: recebe da Unreal. Nós teremos de derivar da receita.

**Correções do verificador:**

- As marchas certas são as da tabela acima. A análise inicial errou a 2ª, a 4ª e a 5ª.
- Não é viável copiar código: é C++ preso à Unreal, em cm. Fórmulas pequenas se portam à mão. Suspensão e pneu inteiros ficam só como referência.

### 3.2 Open-Car-Dynamics (TUMFTM) — referência forte

**O que é:** modelo de duplo-trilho de pesquisa (28 estados), com pneu MF 5.2 ou MF simplificado. Tem tração traseira com LSD, direção com atraso de 1ª ordem (PT1) e integrador Dormand-Prince a 0,8 ms. **Não modela motor, câmbio nem freio.**

**Os padrões são de monoposto de corrida**, com parâmetros reais confidenciais (README:254): 800 kg, Iz 1000, entre-eixos 3,2 m, h_cg 0,3 m e c_rr 0,025 (3–5× o de pneu de rua). **Não copie nenhum desses números para presets.**

**Fórmulas úteis:**

| Ideia | Onde | Fase |
|---|---|---|
| MF simples (`D·sin(C·atan(B·x − E·(B·x − atan(B·x))))`) | `lib/ocd_tire_models_cpp/src/mf_simple.cpp:11-34` | fora (Pacejka) |
| Massa suspensa por eixo | `…/vehicle_dynamics_equations_impl.hpp:19-33` | 1 |
| Molas, amortecedores, barra estabilizadora | mesmo arquivo `:291-386` | 2 |
| Transferência de carga | mesmo arquivo `:406-423` | 4 |
| Slip com relaxação; direção PT1 | `single_track` `:127-159` e `:11-25` | 4 |
| LSD por `tanh` | `drivetrain_rwd_lsd_eqns.cpp:13-21` | fora (§5) |
| Aerodinâmica | `default.cpp:25-46` | 4 |
| Fator de atrito `lambda_mue` por roda | interface do duplo-trilho | 4 (superfícies) |

**Armadilhas:**

- **Relaxação de pneu explícita é instável quando dt > 2T.** Com σ de 0,2–0,3 m isso aparece em **alta** velocidade (acima de ~48–72 m/s), não perto de 10 m/s. A forma exata `α += (α_alvo − α)·(1 − exp(−dt/T))` é estável sempre.
- Não suporta ré nem carro parado: κ e α usam `max(3, vx)` e `max(1, vx)` sem `abs`, e o atrito de rolamento é sempre positivo.
- No MF simples estendido, PDY2 é reaproveitado no D longitudinal (provável erro de copiar e colar).
- `DrivetrainModel_RWD_LSD::get_feedback()` tem corpo vazio com retorno não-void.
- **Não compila sozinho:** o submódulo `tam__common` está vazio. O Python é só binding do C++, então **não serve de oráculo offline sem o submódulo**.
- Não há teste de física nem CI; só um smoke test de fábrica (MATLAB) e um teste de bindings.

### 3.3 FSAE Vehicle Dynamics Simulator (diegolin156) — referência forte

**O que é:** simulador didático de carro de Fórmula SAE. É JavaScript (não TypeScript), num único `index.html` de 6669 linhas, em espanhol. O código do autor fica em `3323-6667` e a física em cerca de 1200 linhas (`3325-4550`, `5817-6012`). Um commit (`ad3709e`), sem testes nem CI: o repositório só tem CHANGELOG (só a 0.1.0), CONTRIBUTING, README, `index.html` e licença. Estado global mutável (`S`, `R`, `PISTA`, `CONOS`, `din`). O próprio README admite que os dados de pneu são genéricos.

**Três camadas:** estática/cinemática; volta quase-estática (`simularAuto`, `4090-4216`); transiente (`crearDinamica` `4279-4516`, passo `paso` `4333-4466`) com **Euler semi-implícito** (simplético: atualiza velocidades, depois posições com as velocidades novas) a **0,5 ms**.

**Cinemática da suspensão:** bissecção sobre a restrição de comprimento da barra (`raizCercana` + `biseccion`, tolerância 1e-10, 100 iterações) e interseção reta-reta para os centros. Não é interseção de círculos.

**O passo `paso` (~130 linhas) não se reaproveita como código.** Serve como mapa das camadas, na ordem em que rodam. A única peça isolável é a ideia do diferencial: `Treq = Iw·(Δ + dt·dDifOpen)/(2·dt)`, limitado por pré-carga + rampa.

**Fórmulas úteis:**

| Ideia | Onde | Fase | Esforço |
|---|---|---|---|
| Inércias por heurística: `Iz = 0,95·m·a·b` · `Ix = 0,12·m + m·H²` · `Iy = ms·(0,45·L)²` | `4280-4287` | 1 | pequeno |
| Quarto de carro com pneu em série: `kr = kw·kt/(kw + kt)`, `fn = √(kr/ms)/2π` | `3420-3454` | 2 | pequeno |
| Rigidez de rolagem e barra | `3455`, `4361-4371` | 2 | médio |
| Transferência lateral com divisão por eixo, centro de rolagem e acoplamento | `3456-3468` | 4 | pequeno (reescrever pura) |
| Transferência longitudinal `ΔW = W·ax·h/L` | `3469-3472` | 4 | pequeno |
| Sensibilidade à carga `μ_ef = μ·max(0,5; 1 − s·(Fz/700 − 1))` | `4247-4248` | 4 | pequeno |
| Pneu normalizado com slip combinado `ρ = hypot(κ/κp, tanα/tanαp)` | `4389-4400` | 4 | médio |
| Curva de torque interpolada, marcha ótima, corte e limitador | `3924-3934`, `4126-4137`, `4426-4446` | 3 | médio |
| Elétrico: torque constante, depois potência constante (80 kW/ω) | preset `ev80` | 3 | pequeno |
| Diferencial aberto/travado/LSD por grampo implícito de um passo | `4447-4457` | fora (§5) | médio |
| Fator de cambagem `clamp(1 − 0,015·Δ², 0,85, 1)` | `4096` | 4 | pequeno |
| Diferencial na volta quase-estática: aberto `2·int`, travado `ext + int`, LSD `2·int + 0,6·(ext − int)`; `acelera` faz 3 iterações de ponto fixo com elipse de atrito | `4090-4216` | fora (§5) | só a ideia |
| Inércia do motor refletida (`Ie/2` em cada roda traseira) e freio-motor `frenoMotor = 0,12` | `paso` | 3–4 | pequeno |
| Freio `Tb = frenoMax·W·Rw·brk`, com divisão frente/trás | `paso` | 4 | pequeno |
| Atitude estática de arfagem e rolagem (`paqueteSusp.cabeceo`, `camExt(ay)`) | `4078-4087` | 2 | pequeno |
| Critério de capotamento `SSF = ((tf + tr)/2) / (2·h) ≥ 1,7` | `definirPruebas` | 5 | pequeno |
| Filtros de entrada (`leerControles`) | `5817-5839` | 4 | pequeno |
| Tabela de sensibilidade (`CAMBIOS`/`sensibilidad`) | `4219-4237` | 5 | só a ideia |
| Superfícies: grama quando `\|d\| > 2,45 m`, μ ×0,45 e rolamento ×4; colisão com cones (`entorno`) | `4468-4484` | fora | só a ideia |
| Piloto Stanley que reduz a velocidade-alvo pela temperatura do pneu | `4486-4515` | fora | só a ideia |
| Critérios de aceite didáticos (`definirPruebas`) | `3863-3921` | 5 | médio (só a ideia) |

**Detalhes que valem uma linha cada:**

- **Filtros de entrada, uma receita arcade pronta:** volante a 2,6/s para virar, 4,5/s para voltar ao centro e 5/s para inverter o lado; acelerador +5 / −8 por s; freio +7 / −9 por s; com a assistência ligada, esterço reduzido por `1/(1 + max(0, u − 6)/14)` com a velocidade `u` em m/s. Conferido no clone. Os números são do autor, sem fonte; servem como ponto de partida para a nossa Fase 4.
- **Atitude estática:** é o jeito mais barato de inclinar a malha visual num modelo arcade, sem simular a suspensão: arfagem por `ax` e rolagem por `ay`, de forma quase-estática.
- **SSF (fator de estabilidade estática):** `bitola média / (2·h_cg)`. Se o SSF for menor que o μ lateral do pneu, o corpo rígido capota antes de derrapar. Vira um diagnóstico didático barato na Fase 5.
- **Tabela de sensibilidade:** cada parâmetro tem uma variação, e o programa ordena quanto o tempo de volta muda. É um bom padrão para um painel de ajuste de preset: mostra o que mais pesa.
- **`definirPruebas` são critérios de aceite exibidos na UI, não testes automatizados:** skidpad 1,5 g, frenagem 1,5 g, aceleração 1,2 g, buraco, meio-fio de 25 mm, curso ≥ 25 mm, SSF ≥ 1,7.
- **Trem de força:** embreagem abaixo de 0,55 do limite; limitador `Tcl = −0,05·Tmax`; controle de tração com rampa de −14·dt quando κ > 0,1 e +5·dt fora disso, piso 0,05; heurísticas aerodinâmicas em `aeroDe` (`3942-3958`); constantes `RHO 1,2`, `CRR 0,015`, `FZ0 700`; modelo de temperatura do pneu.
- **As rodas dianteiras não recebem torque de propósito:** o carro é tração traseira. Não é bug.

**Armadilhas:**

- No quarto de carro, **ζ usa `kw` em vez de `kr`** (`fn` usa `kr`). Corrigir ao reescrever.
- O eixo traseiro reaproveita a relação de movimento (MR) do dianteiro; `curva()` tem um padrão global escondido.
- A rigidez de torção `Kc` vem do global `S.torsion`. Ao reescrever, passe como parâmetro explícito. Rigidez de rolagem = `kw·t²/2 + kBarraDeg·180/π`.
- Truques numéricos: `den = max(|vxw|, 2)` distorce o escorregamento em baixa velocidade; κ é limitado a [−1, 3]; o μ ×0,96 com diferencial travado (`bloqueado`, `4103`) multiplica **só a frente**; LSD fixo em 0,6 na volta quase-estática.
- **O amortecimento ×0,98 é aplicado por passo, a 2000 Hz.** Se o passo mudar, reescale: `0,98^(dt/0,0005)`. Copiar o 0,98 para 1/120 s deixa a taxa de decaimento por segundo cerca de 17 vezes menor (2000/120).
- `picoMF` devolve a **posição x do pico**, não o valor do pico.
- A transferência de carga usa o `st.ay` do passo anterior: um passo de atraso, aceitável a 2000 Hz e perceptível a 120 Hz.
- **Euler semi-implícito ainda depende do passo.** Com o batente a 12·kw, ω ≈ 285 rad/s; a 1/120 s, ω·dt ≈ 2,4, acima do limite de 2 do método. Que o modelo de suspensão do FSAE desestabilize no nosso passo é **plausível, não verificado** (nada foi executado).
- O laço interativo (`simularDin`) roda `nPasos = min(400, round(…))` sem acumulador e lê os controles a cada 20 passos: descarta a fração do passo (~1%). O dt variável quebra a reprodutibilidade entre máquinas. A física em si é determinística: `Math.random` só aparece no visual, e o LCG visual usa semente 12345, `×16807 % 2147483647` (`4258-4278`). A linha `6169` reaplica a configuração ao vivo.
- `correrPilotoAsync` (`5975-6012`) é acoplado ao DOM.
- Os limiares didáticos são de **carro de fórmula** (rodagem 2,5–5 Hz). Para carro de rua, reescreva as faixas; não traduza o texto em espanhol.

**Não verificado:** traçado de pista e linha de corrida (`3979-4075`), o otimizador Nesterov, render/UI e `correrPilotoAsync` linha por linha.

**Dados (sem fonte):** padrão FSAE 280 kg, 47% na frente, h_cg 300 mm, L 1550 mm, molas 55/72 N/mm, pneu 150 N/mm. Limiares: MR < 0,4 ruim; centro de rolagem 20–60 mm; ζ 0,3–0,9; rolagem 0,4–1,5 °/g; SSF ≥ 1,7.

**Correção da triagem anterior:** o `praca7-rd.md` do drive-game diz "Fórmulas em TS já". Não: é JavaScript dentro de HTML, com estado global. As fórmulas se portam por reescrita.

### 3.4 drive-game (fork do mantenedor) — referência forte e consumidor

**O que é:** jogo de direção em JS + Three 0.165, com corpo de 6 graus de liberdade, passo de 1/240 s e suspensão por raycast. O README diz que o código é majoritariamente escrito por IA; não há cabeçalhos de licença nos arquivos.

**Modelos (`js/physics.js`):**

| Ideia | Onde |
|---|---|
| Curva de pneu `sin(1,5·atan(1,73·ρ))` | `11-15`, `33-35`, `350-370` |
| Curva de torque com interpolação linear (`engineTorque`) | `18-30`, `195-212`, `233-249` |
| LSD viscoso | `254-278` |
| Transferência de carga emergente | `326-346` |
| TC/ABS/ESP | `403-415`, `436-443` |
| Aerodinâmica | `446-454` |
| Direção dependente da velocidade | `588-596` |
| Acumulador de passo fixo | `main.js:665-694` |

**Dados (`js/cars.js`, sem fonte):**

| Carro | Massa | Inércia [arfagem, guinada, rolagem] kg·m² | h do CG | Tração |
|---|---|---|---|---|
| Elantra N | 1430 kg | 2200 · 2550 · 580 | 0,45 m | dianteira |
| GT3 | 1435 kg | 2300 · 2600 · 620 | 0,40 m | traseira |
| GT3 RS | 1525 kg | 2440 · 2760 · 660 | 0,39 m | traseira |
| Kart (oculto) | 170 kg | 90 · 120 · 45 | 0,24 m | traseira |
| F1 (oculto) | 798 kg | 900 · 1150 · 340 | 0,30 m | traseira |

- Elantra N: molas 68 000 / 48 000 N/m, barras 26 000 / 16 000, μ 0,99 / 1,07, torque máximo 392 N·m de 2800 a 4700 rpm, corte 6900 rpm, marchas 3,62 · 2,19 · 1,52 · 1,13 · 0,89 · 0,72, final 4,20, freio 4800 N·m com 64% na frente, CdA 0,72, ClA 0,28.
- Globais: eficiência 0,90; μ de superfície asfalto 1,22, zebra 1,10, grama 0,55; chuva ×0,72; Crr 0,013; ρ 1,2.
- **O μ efetivo é o produto:** 0,99 × 1,22 ≈ 1,21 no Elantra N. Não compare o 0,99 sozinho com os outros.
- Metas de calibração: Elantra N 0–100 em 5,8 s e 265 km/h; GT3 4,2 s e 318 km/h.
- Kart e F1 estão ocultos. A "mola" do kart representa flexão de eixo e chassi, então as frequências de ~4,9 e 5,5 Hz **não têm sentido físico**.

**Só duas funções são portáveis quase como estão:** `engineTorque` e `tireCurve`. O corpo de integração depende de `THREE.Vector3`, de raycast e de estado global: reescreva a partir do modelo.

**Bugs a não herdar:**

- **Pico de ~20,8 kN ao pousar.** Depois do voo, `prevComp` fica no limite de −0,12. No primeiro contato a taxa de compressão satura em 4 m/s e o amortecedor catapulta o carro. A correção está descrita no `praca7-rd.md` e ainda não está no código.
- ABS com um passo de atraso: `_absActive` é lido antes de ser atribuído (`physics.js:437`).
- Duas alturas de CG: `attachY = +0,21` e `comH = 0,45` (só no spawn, `physics.js:139`) dão um CG real de ~0,37 m.
- A fração de força na tração é constante (0,62 FWD / 0,60 RWD), sem transferência de carga.
- A entrada é amostrada uma vez por quadro, não por passo.
- A rigidez de curva (Cα ≈ 18,5·μ·N por rad) está no limite alto do realista. Para nós, escolha o pico pelo ângulo desejado (5–8°) em vez de copiar 0,14.

**Testes úteis como ideia:** os harnesses trocam a pista por um plano infinito e chamam `Vehicle.step(DT)` direto (`tests/drive_sim_tests.py`, `tire_slip_check.py`, `rollover_check.py`). É o formato certo para os nossos testes headless de 0–100, frenagem, skidpad e capotamento. `tests/human_base.json` é uma volta humana de referência (não está vazio). `tests/cma_opt.mjs` usa `Math.random`, então não serve como teste determinístico.

Ver a seção 7 para o que o drive-game espera do VehicleCraft.

### 3.5 TarboCharger (DivyanshuSinha136) — referência leve

**O que é:** simulador completo em **KingCobra** (`.kc`, ~1,9 mil linhas), uma linguagem de nicho. Qualquer uso é tradução manual. Tem 6 graus de liberdade, Pacejka com relaxação, turbo, câmbio, embreagem, 5 tipos de diferencial, ABS, TC/ESC, 10 superfícies e 5 presets.

**O que se aproveita:**

- **Autoajuste a partir de marcha lenta e corte** (`gearbox.kc:53-85`, `engine.kc:125-157`). É uma receita derivada, que combina com o nosso modelo orientado a dados:
  - embreagem máxima = 1,35 × torque máximo; ponto de contato = 0,95 × marcha lenta; trava = marcha lenta + 0,22 × faixa;
  - subir marcha: acelerador cheio a 0,97 × corte, leve a marcha lenta + 0,38 × faixa;
  - descer marcha: cheio a marcha lenta + 0,50 × faixa, leve a marcha lenta + 0,10 × faixa;
  - histerese de 300 rpm. (A variável `dn_after` em `gearbox.kc:78` é só redundante, não bug.)
- **Faixas de aceitação** (presets e testes): 0–100 km/h em 3,5–8 s; 100–0 em 30–48 m; skidpad 0,8–1,25 g; μ 1,0–1,15; frequência de rodagem 1,35–1,6 Hz; ζ 0,30–0,32; massa de rua 800–1780 kg; h do CG 0,30–0,58 m.
- **Pneu 225/45R17:** r 0,32 m; MF longitudinal 12 / 1,6 / 1,05 / 0,1; lateral 12 / 1,35 / 1,0 / −0,5; sensibilidade à carga 0,12; rolamento 0,012 + 5·10⁻⁶·v².
- **Outros padrões:** mola 32 000 N/m, barra 12 000, CdA 0,68, esterço 33°, Ackermann 0,8, marcha lenta 850, corte 6500, marchas 3,60 · 2,10 · 1,45 · 1,05 · 0,82, final 3,90, η 0,92.
- **Filtro de entrada e acumulador** (`sim.kc`): taxa dos pedais 4–5/s, retorno 3× mais rápido, direção sensível à velocidade, no máximo 8 passos por quadro.
- **Piloto automático em círculo** (`autopilot.kc`): rotina pronta para um teste de skidpad determinístico.

**Armadilhas:** o ESC usa a superfície só da roda 0 e ignora temperatura, desgaste e carga real. O TC usa piso de 5 m/s no slip, contra 1 m/s no pneu, sem explicação. Um teste de pneu é tautológico. As rodas são indexadas 0 = FL, 1 = FR, 2 = RL, 3 = RR, com outra convenção de eixos: monte uma tabela de conversão antes de usar qualquer sinal.

**Determinismo:** `test_determinism` prova repetibilidade local, não entre plataformas (ver armadilha 2 na seção 6).

**Correção da triagem anterior:** o `praca7-rd.md` diz "Candidato nº 1 a porte seletivo p/ TS". Não: é KingCobra, e o modelo é detalhado demais para o caminho arcade. Fica como fonte de faixas e da receita de autoajuste.

### 3.6 car-physics-pacejka (svenlr) — referência leve

**O que é:** carro de controle remoto 1:10 (2 kg, Iz 0,0322849 kg·m²), 9 estados, Euler a 1 ms. O código é gerado com CasADi (LGPL) e um fork do acados. Não tem transferência de carga, suspensão, aerodinâmica, freio nem câmbio. Não tem testes.

**O que se aproveita, só se um ADR futuro trouxer Pacejka (hoje fora do plano):**

- **Pacejka combinado pelo método de similaridade** em ~20 linhas (`car_model.py:151-170`, constantes em `constants.py:38-75`). Simplificação útil: como `C_Fk/C_Fk0 = Fz/Fz0`, em `σx_eq` os fatores de carga se cancelam e sobra `(μx0/μx)·σ`.
- Motor DC simples (`car_model.py:122-123`).
- Conferência de Iz: o valor dado é ~2× o de uma caixa uniforme do mesmo tamanho.

**Correção:** 0,707·D e 0,891·D são assíntotas da curva, não picos; o pico é D. A "instabilidade do Euler" levantada na análise é inferência, não foi verificada.

### 3.7 racecar-physics-sim (gavin-edgley) — referência leve

**O que é:** JS + cannon-es, um commit, sem testes. **O que roda de fato é um pneu linear com ganho 10 000.** O Pacejka e o `WeightTransfer` existem, mas não estão ligados.

**Bugs que o tornam ruim até como referência de comportamento:**

- O arrasto **empurra para a frente**: o resultado de `Vec3.scale` é descartado e sobra uma força de módulo |v| na direção do movimento.
- dt variável; `RacingLine.calculateBrakePoint` usa `corner` indefinido.
- `setDownforceLevel` multiplica o coeficiente de forma cumulativa e `setSuspensionSetup` muta a configuração compartilhada entre RX-8 e F1.
- A telemetria de forças é simulada com `sin(G)`.

**O que se aproveita:**

- Preset RX-8: 1390 kg, entre-eixos 2,70 m, h do CG 0,45 m, molas 27 500 / 20 000 N/m, μ 1,15, marchas 3,815 … 0,832, final 4,444, Cd 0,31, A 2,0 m².
- Metas do documento de design: 0,92 g lateral; 100–0 em 36 m. O teste do próprio documento (1 g → 27% ±1% de transferência) **não passa** com o preset, que dá 30%.
- `WeightTransfer.js:15-100` como roteiro de transferência de carga (reescrever, não copiar) e a inércia de caixa de `PhysicsEngine.js:165-177`.

---

## 4. Mapa por fase do plano

Cada linha diz **o que** levar, **de onde**, e **como** (R = reescrever da fórmula; T = traduzir, exige THIRD_PARTY_NOTICES; I = só ideia ou faixa).

| Fase | Item | Fonte | Como |
|---|---|---|---|
| 0 | Faixa de frequência de rodagem e ζ para resolver o conflito de rigidez do [dossiê §3.5](fisica-veicular.md) | TarboCharger `presets.kc:64-178` | I |
| 0 | Campos que o consumidor espera na interface `VehiclePhysics` | drive-game (seção 7) | I |
| 0 | Decidir se a frequência usa a rigidez da roda (`kw`) ou a de rodagem com o pneu em série (`kr`) | FSAE `3420-3454` | I |
| 1 | Carga estática por eixo pela alavanca do CG (`F_dianteira = m·g·b/L`) | KinetiForge, Open-Car-Dynamics | R |
| 1 | Inércia de guinada: heurística `Iz = 0,95·m·a·b` e conferência `Iz/m ≈ 1,8 m²` (a heurística fica 11–26% abaixo desse alvo nos nossos exemplos: fator de calibração na Fase 4) | FSAE `4280-4287`, drive-game `cars.js` | R |
| 2 | Amortecimento crítico e ζ por fase (compressão/retorno) | KinetiForge `VehicleSuspensionSolver.cpp:2086-2205` | R |
| 2 | Ackermann geométrico e fração parcial (0,6–0,8) | KinetiForge `VehicleAxleSolver.cpp:80-124`, FSAE, TarboCharger | R |
| 2 | Atitude estática da carroceria (arfagem por `ax`, rolagem por `ay`) para inclinar a malha visual sem simular a suspensão (feito no [ADR-29](../decisoes/adr-29-suspensao-visivel.md), 15/12/2026, como mola amortecida em vez de quase-estática) | FSAE `paqueteSusp.cabeceo 4078-4087`, `camExt(ay)` | R |
| 3 | Curva de torque por pontos com interpolação linear | drive-game `physics.js:18-30` | T ou R |
| 3 | Relações de marcha geradas da 1ª à última com viés (em vez de tabela por classe) | KinetiForge `VehicleGearboxSolver.cpp:92-141` | R |
| 3 | Pontos de troca e embreagem derivados de marcha lenta e corte | TarboCharger `gearbox.kc:53-85`, `engine.kc:125-157` | R |
| 3 | Freio-motor: atrito `a + b·rpm` | KinetiForge `VehicleEngineSolver.cpp:25-202` | R |
| 3 | Inércia do motor refletida nas rodas motrizes (`Ie/2` por roda) | FSAE `paso` | R |
| 3 | Elétrico: torque constante, depois potência constante | FSAE `ev80` (confirma o plano) | I |
| 3 | Curva de pneu normalizada `sin(1,5·atan(1,73·ρ))`, com o pico escolhido pelo ângulo (5–8°) | drive-game `physics.js:11-15` | T ou R |
| 4 | Transferência longitudinal e lateral (com divisão por eixo) | FSAE `3456-3472`, racecar `WeightTransfer.js` | R |
| 4 | Sensibilidade do μ à carga | FSAE `4247-4248`, KinetiForge `VehicleWheelSolver.cpp:731-768` | R |
| 4 | Slip combinado normalizado | FSAE `4389-4400` | R |
| 4 | Regime de baixa velocidade (parado sem tremer, ré) | KinetiForge `VehicleWheelSolver.cpp:627-649` | R |
| 4 | Relaxação estável (forma exponencial exata), se houver | Open-Car-Dynamics `single_track :127-159` | R |
| 4 | Acumulador de passo fixo com limite de passos por quadro | drive-game `main.js:665-694`, TarboCharger `sim.kc` | I |
| 4 | Filtros de entrada (taxa do volante, do acelerador e do freio; esterço reduzido com a velocidade) | FSAE `leerControles 5817-5839`, TarboCharger | R |
| 4 | Fator de atrito por superfície (`lambda_mue`, modos de combinação) | Open-Car-Dynamics, KinetiForge `:217-234` | I |
| 5 | Exportar `extras.vehiclecraft.physics` no formato que o drive-game lê | drive-game `praca7-rd.md` | I |
| 5 | Diagnósticos didáticos em pt-BR com faixas de carro de rua (os de lá são critérios de aceite na UI, não testes) | FSAE `definirPruebas 3863-3921` | I |
| 5 | Diagnóstico de capotamento `SSF = bitola média / (2·h_cg)`, comparado ao μ lateral | FSAE `definirPruebas` | R |
| 5 | Painel "o que mais pesa": variar cada parâmetro e ordenar o efeito | FSAE `CAMBIOS`/`sensibilidad 4219-4237` | I |
| 6 | Testes de aceite: 0–100, 100–0, skidpad em círculo | TarboCharger (faixas, `autopilot.kc`), racecar (metas), drive-game (plano infinito) | I |

**Ficam de fora (§5 do plano), com a referência guardada para o ADR futuro:** diferencial (KinetiForge, FSAE, Open-Car-Dynamics), ABS/TC/ESP (KinetiForge, TarboCharger, drive-game), Pacejka (Open-Car-Dynamics `mf_simple.cpp`, car-physics-pacejka), câmbio manual e embreagem (TarboCharger), volta quase-estática como oráculo (FSAE).

---

## 5. Faixas para conferir os nossos números

Todas sem fonte citada no repositório de origem. Use como `design-range` no `provenance` do plano, nunca como `dossie`.

| Grandeza | Faixa | De onde |
|---|---|---|
| Massa de carro de rua | 800–1780 kg | TarboCharger; drive-game 1430; RX-8 1390; spec do drive-game 1326 |
| Altura do CG | 0,30–0,58 m (rua: 0,37–0,45) | TarboCharger; drive-game; RX-8 |
| Frequência de rodagem (rua) | 1,35–1,6 Hz | TarboCharger (FSAE 2,5–5 Hz é de carro de fórmula) |
| ζ | 0,30–0,32 (Tarbo); 0,4 compressão / 0,6 retorno (KinetiForge) | — |
| μ de pico do pneu de rua | 1,0–1,15 | TarboCharger; RX-8 1,15; drive-game ≈1,21 efetivo |
| Crr | 0,012–0,015 | TarboCharger, drive-game, FSAE (0,025 do OCD é de corrida) |
| CdA | 0,62–0,72 m² | RX-8 0,31 × 2,0; TarboCharger 0,68; drive-game 0,72 |
| Eficiência do trem de força | 0,90–0,92 | drive-game, KinetiForge, TarboCharger |
| 1ª marcha · última · final | 3,6–3,8 · 0,72–0,84 · 3,0–4,44 | os quatro presets |
| Esterço máximo · Ackermann | 33–35° · 60–80% | TarboCharger, FSAE, o nosso `MAX_STEER` |
| Repartição de freio na frente | 64–70% | drive-game, FSAE |
| Inércia de guinada / massa | ≈1,8 m² | drive-game (2550/1430; spec 2359/1326) |
| 0–100 · 100–0 · skidpad | 3,5–8 s · 30–48 m · 0,8–1,25 g | TarboCharger; RX-8 36 m e 0,92 g |

**Exemplo de conferência (Iz):** a spec do drive-game dá 2359 kg·m² para 1326 kg, 60% na frente e eixos em z = ±1,315 (L = 2,63 m). Pela heurística do FSAE: a = 0,4·2,63 = 1,052 m, b = 1,578 m, `Iz = 0,95 × 1326 × 1,052 × 1,578 ≈ 2091 kg·m²` (−11%). Para um arcade isso é calibração, não verdade: ±15% está dentro do aceitável.

---

## 6. Armadilhas que valem para a nossa Fase 4

1. **Baixa velocidade e ré.** Todo repositório tem um piso diferente para não dividir por zero: KinetiForge mistura; FSAE usa `max(|vx|, 2)`; TarboCharger `max(|v|, 1)` no pneu e 5 no TC; Open-Car-Dynamics nem suporta ré. Defina o regime de propósito e teste "parado não treme" e "ré funciona".
2. **Determinismo entre motores JS.** `+ − × ÷ √` são exatos pelo IEEE 754; `Math.exp`, `atan` e `sin` não têm precisão garantida entre motores. O teste de determinismo do TarboCharger só prova repetibilidade local. Prefira as operações exatas no passo. Se precisar de transcendentais, aceite "determinístico no mesmo motor" e registre isso, ou use aproximação própria.
3. **Rigidez e passo.** FSAE roda Euler semi-implícito a 0,5 ms; drive-game usa 1/240 s; Open-Car-Dynamics 0,8 ms com Runge-Kutta. Euler semi-implícito só é estável com ω·dt < 2; o batente do FSAE (ω ≈ 285 rad/s) daria ω·dt ≈ 2,4 no nosso 1/120 s. Não integre mola de suspensão rígida no passo de direção. No caminho A, a suspensão é derivada e visual; qualquer relaxação usa a forma exponencial exata.
4. **Estado do amortecedor depois do voo** (pico de 20,8 kN do drive-game). Se um dia a suspensão for dinâmica, zere o estado ao pousar.
5. **Ordem dos sinalizadores** (ABS do drive-game um passo atrasado). Calcule os estados antes de aplicar as forças.
6. **Uma única fonte para o CG** (drive-game tem duas). No nosso plano o CG sai da receita.
7. **Convenção de eixos e sinais.** drive-game: +Z para a frente com rotação π; TarboCharger: outra ordem de rodas e outros eixos. Converta na borda, com tabela, e teste o sinal.
8. **Sinal do arrasto** (racecar acelera em vez de frear). Teste: carro em ponto morto desacelera de forma monotônica.
9. **Presets imutáveis** (racecar contamina presets entre execuções). Os nossos são dados congelados; mantenha.
10. **Erros de transcrição em fórmulas** (PDY2 no OCD; ζ com `kw` no FSAE; MR do eixo dianteiro reaproveitado). Ao portar, rederive pela forma de livro e teste contra uma conta feita à mão.
11. **Testes tautológicos** (TarboCharger). Teste o comportamento medido, por exemplo "o pico de força lateral fica entre 5° e 8°", e não "a força está numa faixa larga".
12. **Constantes aplicadas por passo** (amortecimento ×0,98 do FSAE, a 2000 Hz). Toda constante "por passo" muda de efeito quando o passo muda. Escreva-as por segundo e converta: `k_passo = k_segundo^dt`.

---

## 7. O drive-game como consumidor do VehicleCraft

O `docs/praca7-rd.md` do drive-game já usa o GLB exportado:

- preset `car.compacto-moderno`, LOD1, 147 peças, 17 609 triângulos;
- nós `wheel.front.left.tire/rim/disc/caliper`; materiais `lamp-emitter-low-beam_*` e `lamp-emitter-brake_*`;
- problema conhecido: a pinça gira junto com a roda;
- convenção: +Z para a frente, rotação de π, eixos em z = ±1,315, tração dianteira com 60% do peso na frente;
- arquivo `vehiclecraft-spec.json`, marcado como "estimativa v1": 1326 kg, inércia [2244, 2359, 593].

**Itens que ele cita no nosso roadmap e que não existiam:** "Direção — massa, tração e definições físicas" corresponde ao item **Física por carro (ADR-21)** do [ROADMAP](../../ROADMAP.md). "Referências de física avaliadas" é **esta página**.

**O que ele lê × o que o plano exporta** (resolvido na Fase 0, 12/12/2026; nomes vigentes no [plano §1.2](../PHYSICS_PLAN.md#12-saída-derivada-metadataphysics-campo-opcional-novo); a forma final passa pelo Revisor de contratos):

| drive-game espera | `VehiclePhysics` (plano §1.2) | Estado |
|---|---|---|
| massa | `massKilograms` | resolvido |
| inércia [arfagem, guinada, rolagem] | `inertiaKilogramSquareMeters: { pitch, yaw, roll }` | resolvido; calibração na lacuna 8 |
| altura do CG | `centerOfMass` (componente vertical) | resolvido |
| posição dos eixos | `axle[].axlePositionMeters` | resolvido |
| molas | `axle[].springRateNewtonsPerMeter` (taxa na roda) | resolvido |
| barras estabilizadoras | não há | fora do escopo inicial |
| μ por eixo | `tire.frictionCoefficient` (um só) | um só; por eixo só se o jogo pedir |
| curva de torque (rpm, N·m), marcha lenta, corte | `powertrain.torqueCurve`, `idleRevolutionsPerMinute`, `redlineRevolutionsPerMinute` | resolvido |
| marchas e final | `powertrain.gearRatios`, `powertrain.finalDriveRatio` | resolvido |
| torque de freio e repartição | `brake: { maxTorqueNewtonMeters, frontBiasRatio }` | resolvido |
| CdA (e ClA) | `aero: { dragAreaSquareMeters }` | resolvido; Cl fica fora |
| tração | `powertrain.drivenAxles` | resolvido |
| raio da roda | `tire.radiusMeters` | resolvido |
| convenção de eixos | documentada no plano §1.2 | exportar no `extras` (Fase 5) |

**Correções à triagem do `praca7-rd.md`:**

| Repositório | O praca7 diz | O que achamos |
|---|---|---|
| TarboCharger | "Candidato nº 1 a porte seletivo p/ TS" | KingCobra; referência leve; vale a receita de autoajuste e as faixas |
| Open-Car-Dynamics | Python como oráculo offline | o Python é binding do C++, que não compila sem o submódulo vazio `tam__common`; padrões de corrida |
| FSAE | "Fórmulas em TS já" | JS dentro de HTML, estado global; reescrever |
| car-physics-pacejka | método de similaridade | confirmado; só se Pacejka entrar por ADR |
| KinetiForge | "Conceitual" | referência forte, com fórmulas pequenas portáveis |
| racecar-physics-sim | referência de comportamento | nem isso: o arrasto acelera e o pneu que roda é linear; só dados e metas |

A regra de porte do praca7 (THIRD_PARTY_NOTICES, conciliar MIT, ADR para dependência, manter determinismo) coincide com a deste projeto.

---

## 8. Lacunas que nenhum repositório fecha

Estas continuam abertas no [dossiê §6](fisica-veicular.md):

1. **Números de carro de rua com fonte** (massa, CG, μ, potência, marchas por classe). Nenhum dos 7 cita fonte. Lacunas 1–6 do dossiê seguem abertas.
2. **Dados de powertrain elétrico.** Só o preset `ev80` do FSAE, sem fonte.
3. **Cl de carro de rua.** Fora do escopo.
4. **Determinismo de transcendentais entre motores.** Ninguém trata; é decisão nossa (armadilha 2).
5. **Atrito estático e carro parado.** Os repositórios usam truques; precisamos desenhar.
6. **Calibração da sensação.** Continua dependendo do mantenedor dirigir em GPU real (ADR-18).

## 9. Recomendação

1. **Siga o caminho A do ADR-21, escolhido pelo mantenedor em 12/12/2026 (física arcade derivada, sem biblioteca; o caminho B só volta com ADR novo).** Nenhum repositório oferece biblioteca adotável, e os modelos completos (OCD, TarboCharger, FSAE) exigem passos de 0,5–1 ms que o nosso arcade a 1/120 s não precisa.
2. **Reescreva, não copie.** As peças pequenas e puras (gerador de marchas, alavanca do CG, curva de torque, curva de pneu, autoajuste de trocas, transferência de carga, sensibilidade à carga) cabem em funções de 5–30 linhas com teste. Se alguma for traduzida linha a linha, registre em THIRD_PARTY_NOTICES no mesmo commit.
3. **Leve para a Fase 0:** a decisão `kw` × `kr`, a fração de Ackermann e os campos que o drive-game pede (inércia em 3 eixos, curva de torque, freio, CdA).
4. **Pacejka continua fora** (§5 do plano). Se um ADR o trouxer: MF simples do Open-Car-Dynamics ou o normalizado do FSAE, com o método de similaridade do car-physics-pacejka para o slip combinado.
