# Parte de baixo do carro — aparência e empacotamento

> Parte 2 da pesquisa. Resumo e ordem de entrega estão no [README](README.md).
> Hoje o VehicleCraft só tem o que a carroceria dá: `underbodyRiseAt` e o difusor (ADR-14). **Não existe** nenhuma peça de baixo (subchassi, escapamento, tanque, cárter, cardã, protetor).

## Resposta curta

- Quem decide o que aparece embaixo é a **tração**: FWD, RWD, AWD, motor central/traseiro ou elétrico mudam quase tudo.
- As peças que mais se **veem** de baixo e de lado: linha de escapamento, saídas do escapamento, difusor/protetor plano e, no elétrico, a placa da bateria.
- Há **pouca fonte numérica** para subchassi, barra estabilizadora, cardã, diferencial e cárter. Está marcado "sem fonte" e dado como inferência quando útil.

Legenda: **Estado** (existe / parcial / falta); **Dificuldade** (baixa, média, alta).

---

## 1. Peças visíveis por tipo de tração

Posições por **conhecimento geral** (sem fonte baixada), salvo onde há link.

| Peça | FWD | RWD | AWD | Motor central/traseiro | Elétrico |
| --- | --- | --- | --- | --- | --- |
| Cárter de óleo | Embaixo do motor, na frente, alto | Embaixo do motor, na frente | Idem | Atrás da cabine | Não tem |
| Subchassi dianteiro | Berço sob o motor; liga braços e cremalheira | Berço sob o motor | Idem, com diferencial dianteiro | Berço dianteiro pequeno ou nenhum | Berço com motor/bateria presos |
| Braços de suspensão | Triângulos na frente e eixo de torção ou multilink atrás | Triângulos na frente, multilink ou eixo rígido atrás | Multilink nos dois eixos | Duplo A nos dois eixos | Como o combustão do mesmo porte |
| Barra estabilizadora | Barra em U transversal, na frente (e atrás nos esportivos) | Idem | Idem | Idem | Idem |
| Cardã (eixo de transmissão) | Não tem | Tubo único do câmbio ao diferencial traseiro, no túnel | Tubo até o diferencial traseiro | Curto ou inexistente | Não tem |
| Diferencial | Dentro do transeixo, na frente | Caixa no eixo traseiro | Dois (frente e trás) | No transeixo traseiro | Dentro da unidade elétrica |
| Linha de escapamento | Saída do coletor, catalisador perto do motor, tubo até o fundo | Idem, passa ao lado do túnel | Idem, com desvio do cardã | Curto, sai atrás | Não tem |
| Tanque de combustível | Sob o banco traseiro | Sob o banco traseiro ou sobre o eixo | Idem | Na frente ou nos lados do motor | Não tem |
| Piso com túnel central | Túnel baixo ou ausente | Túnel alto (abriga câmbio e cardã) | Túnel alto | Túnel que esconde o motor | **Piso plano** |
| Protetor plástico (undertray) e difusor plano | Placa sob o motor | Placa sob o motor | Idem | Fundo plano até o difusor traseiro | Placa da bateria é o próprio fundo |
| Bateria de tração | — | — | — | — | Placa plana sob a cabine |

Fonte relacionada: [Wikipedia, Powertrain layout](https://en.wikipedia.org/wiki/Powertrain_layout).

---

## 2. Tabela de peças com dimensões

| Peça | Variantes e forma | Dimensões (mm) | Fonte e confiança | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- | --- |
| Escapamento: tubo | Tubo redondo dobrado; seções: coletor, catalisador, tubo central, silencioso central, silencioso traseiro | Original de sedã: diâmetro externo 51–57 (2–2,25 pol); esportivo "cat-back": 63,5–76,2 (2,5–3 pol); Nissan 350Z: catalisador 55 mm, tubo intermediário 65 mm | [Tech9](https://tech9autorepair.com/what-size-exhaust-pipe-do-i-need/), [MaxRacing](https://maxracing.co/rules-of-thumb-pipe-diameter/), [My350Z](https://my350z.com/forum/intake-exhaust/57644-exhaust-pipe-size.html). Medida de tubo é o **diâmetro externo**; fonte é de comércio, aceitável como ordem de grandeza | Todo combustão | falta | média |
| Escapamento: catalisador | Caixa oval/cilíndrica, ~300–450 mm de comprimento | sem fonte | — | Todo combustão moderno | falta | baixa |
| Escapamento: silenciosos | Cilindro ou oval grande; central e traseiro | sem fonte | — | Todo combustão | falta | baixa |
| Saídas do escapamento | Simples, duplas laterais, duplas centrais, quádrupla esportiva, angulada JDM | Diâmetro da ponteira: já em `exhaustTipDiameterMm` no projeto | [powertrain.md](../../vehicles/modules/powertrain.md) | Todo combustão | parcial (saídas existem como tipos; sem linha de tubo ligando) | baixa |
| Tanque de combustível | Plástico soprado (PEAD), formato de sela sobre o eixo traseiro, paredes de 1,5–5 mm | Capacidade média 45–65 L (50–60 L). Sela típica ≈ 900–1000 de largura × 200–250 de altura (inferência minha, **sem fonte**). Tanque retangular de 50 L (peça de reposição): 650 × 400 × 280 | [Wikipedia, Fuel tank](https://en.wikipedia.org/wiki/Fuel_tank), [TEK Tanks](https://www.tek-tanks.com/product/50-litre-fuel-tank-tt-5641-650-x-400-x-280/), [CarFromJapan](https://carfromjapan.com/article/everything-drivers-need-know-fuel-tank-capacity/) | Combustão | falta | média (sólido fechado com cavidade, boa para Manifold) |
| Cárter de óleo | Bandeja funda sob o bloco; no esportivo, cárter seco raso | sem fonte | — | Combustão | falta | baixa |
| Subchassi | Moldura tubular ou estampada com furos para buchas | sem fonte | — | Maioria dos carros modernos | falta | média |
| Barra estabilizadora | Tubo de aço em U, 20–30 mm de diâmetro (inferência minha, **sem fonte**) | sem fonte | — | Todo carro de passeio | falta | baixa (varredura de tubo ao longo de caminho) |
| Cardã | Tubo de 60–90 mm (inferência minha, **sem fonte**) com juntas nas pontas | sem fonte | — | RWD, AWD | falta | baixa |
| Diferencial traseiro | Caixa oval com tampa traseira e tubos de eixo | sem fonte | — | RWD, AWD, eixo rígido | falta | média |
| Protetor/undertray plástico | Placas lisas sob motor e piso | sem fonte | — | Carros modernos, esportivos | parcial (difusor do ADR-14) | baixa |
| Difusor plano | Rampa traseira com aletas | já gerado (`buildDiffuserStrakes`) | repositório | Esportivos | existe | — |
| Bateria de EV | Placa plana larga, fina, sob o piso | Model S ≈ 2740 × 1520 × 100 (aproximado); módulo 688 × 300 × 79; chapa de proteção ≈ 6 mm. Hyundai Ioniq 5: pacote ≈ 130 de altura, piso plano, entre-eixos 3000 | [Green Car Reports](https://www.greencarreports.com/news/1088380_how-tesla-may-beef-up-its-model-s-battery-protection-system), [LinkedIn](https://www.linkedin.com/pulse/tesla-18650-battery-design-analysis-blice-hu), [Driving Electric](https://www.drivingelectric.com/your-questions-answered/41505/leading-the-charge), [Wikipedia Ioniq 5](https://en.wikipedia.org/wiki/Hyundai_Ioniq_5) | EV | falta | baixa (caixa chata) |

### Vão livre do solo (altura livre)

Fontes: [Wikipedia, Ride height](https://en.wikipedia.org/wiki/Ride_height), [GoodCar](https://goodcar.com/blog/ground-clearance), [ScienceABC](https://www.scienceabc.com/eyeopeners/why-do-sports-cars-have-such-low-ground-clearance). Fontes de baixa autoridade; use como faixa.

| Tipo | Vão livre (mm) |
| --- | --- |
| Esportivo | ≈ 135–140 (Ferrari F40: 125) |
| Sedã | ≈ 120–165 |
| SUV compacto | ≈ 160–200 |
| SUV | ≈ 190–225 |
| EV | ≈ 130–160 |

---

## 3. O que se vê de baixo, por tipo de carro (inferência minha)

| Tipo | Elementos principais, de frente para trás |
| --- | --- |
| Hatch FWD | Protetor do motor, subchassi com estabilizadora, escapamento ao lado, tanque sob o banco, eixo de torção atrás |
| Sedã RWD | Cárter, estabilizadora, túnel com cardã, escapamento duplo ao lado do túnel, diferencial atrás |
| Muscle car | Escapamento grosso (2,5–3 pol), diferencial de eixo rígido bem visível, tanque grande |
| Esportivo central | Fundo plano completo, difusor traseiro, escapamento curto saindo atrás |
| Elétrico | Placa lisa da bateria quase cobrindo tudo; só braços e rodas; sem escapamento |
| Monoposto | Fundo plano com túnel Venturi e difusor; suspensão por varetas |

---

## 4. O que isso pede do gerador

### Parâmetros novos (propostos)

| Parâmetro | Valores | Observação |
| --- | --- | --- |
| `underbody.undertray` | `none`, `partial`, `flat-full` | Elétrico força `flat-full` |
| `underbody.exhaustRouting` | `single-side`, `dual-side`, `center`, `dual-center` | Conecta o que `exhaustLayout` já informa a uma linha real |
| `underbody.exhaustPipeDiameterMm` | 51–76 | Com faixa da tabela |
| `underbody.fuelTankStyle` | `saddle`, `rectangular`, `none` | Elétrico = `none` |
| `underbody.rearAxleStyle` | `torsion-beam`, `solid-axle`, `multilink`, `double-wishbone` | Define o que se vê atrás |
| `underbody.showSubframe` | verdadeiro/falso | Só visível em LOD alto e com carro suspenso |

Nenhum deles existe hoje. Cada um precisa de comando no registro com teste de sucesso e erro.

### Partes fechadas que o Manifold facilita (ADR-35)

| Peça | Operação |
| --- | --- |
| Tanque de combustível | Caixa suavizada menos recorte para o eixo (sólido com cavidade ignorada no LOD) |
| Cárter | Caixa com abertura superior removida (subtração) |
| Subchassi | União de tubos e placas com furos para buchas |
| Silenciosos | Cilindros unidos a tubos; saída biselada |
| Protetor plástico | Placa menos recortes para escapamento e braços |
| Caixa da bateria EV | Caixa com tampa e nervuras por união de tiras |

Tubos de escapamento, cardã e estabilizadora são **varreduras de tubo** (sweep) e não precisam de boolean.

### O que o LOD esconde

| LOD | Mostra | Omite |
| --- | --- | --- |
| Alto | Tudo acima | — |
| Médio | Escapamento (tubo + silenciosos), subchassi simples, tanque, protetor plano | Estabilizadora, cardã fino, parafusos |
| Baixo | Só o protetor plano e as saídas do escapamento | Todo o resto |

Quando o carro está no chão e a câmera é padrão, quase nada disso aparece. Valor está nas vistas "inspeção de baixo" e no modo suspenso.

---

## 5. Lacunas desta parte

| Lacuna | Como tratar |
| --- | --- |
| Dimensões de subchassi, estabilizadora, cardã, diferencial, cárter, protetor | **sem fonte**; usar a faixa de inferência da tabela e registrar |
| Tamanho do catalisador e dos silenciosos | **sem fonte** |
| Fontes de vão livre são comerciais | Tratar como faixa, não como valor de norma |
