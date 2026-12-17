# Customização externa em jogos de corrida — catálogo para o gerador

Pesquisa feita em 2026-12-15. Só pesquisa: nenhum código foi alterado. Complementa [catálogo de peças](../catalogo-pecas/README.md) (99 entradas) e o [ROADMAP](../../../ROADMAP.md).
Arquivos desta pasta: este README (resumo, tabelas, ondas, fontes), [retrovisores.md](retrovisores.md) e [editor-vinil.md](editor-vinil.md).

## Resumo

1. Os jogos arcade oferecem sempre as mesmas peças externas: capô, saias, para-choques, aerofólio, rodas, kit largo, escapamento, retrovisor e teto (NFSU2, Carbon, Heat). Forza e GT7 reduzem isso a poucos menus e deixam o resto para o editor de vinil.
2. O VehicleCraft já cobre bem capô (5), saias (4), para-choque (5), aerofólio (6), roda (10 estilos) e escapamento (5 layouts). A maior lacuna visual está nos **retrovisores**: só existem 2 tipos (`classic`, `aero`), ambos presos na porta.
3. Faltam tipos que mudam muito a silhueta e custam pouco: retrovisor de para-lama, tipo bala, tipo fórmula, caminhonete; ponteira (formato); aerofólio pescoço de cisne e rabo de pato curto; capô com coifa/extrator; sobrepara-lama com rebites.
4. Os números úteis achados são de regra de campeonato e de lojas de peças (cordas de asa 250–300 mm, saias a 76 mm do solo, kit largo +40 a +80 mm por lado, vidro de espelho de corrida 110×50 mm). Medidas de espelho OEM por modelo **não foram achadas** — marcado "sem fonte".
5. Editor de vinil: o teto do Forza é 3.000 camadas; Heat 80 decalques por seção; GT7 aceita só SVG ≤ 15 KB. Isso orienta limites e a regra de que PNG/SVG importados precisam de sanitização e rasterização no bake.
6. Ordem proposta: 5 ondas pequenas; a onda 1 (retrovisores novos + ponteiras + 2 aerofólios + capôs) dá mais variedade visual por esforço.

## Como ler

- **Estado**: existe (parâmetro atual) / parcial / falta. Verificado nos arquivos `src/model/families/ground/car/schema.ts`, `src/model/modules/{wheel-set,powertrain,lights,glazing}.ts` e `src/generators/ground/car/details/`.
- **Dificuldade**: baixa (reaproveita sweep/prisma existente), média (geometria nova mas simples), alta (afeta casco, colisão ou várias famílias).
- **Fonte**: [S#] aponta para a lista no fim. "inferência" = dedução minha; "sem fonte" = não achei.
- Nomes de peças comerciais não são usados; só vocabulário genérico.

## 1. Jogos: o que cada um oferece (só vocabulário)

| Jogo | Peças externas citadas | Fonte |
| --- | --- | --- |
| NFS Underground 2 | fibra de carbono, ponteiras, para-choques F/T, faróis, capôs, rodas, coifa de teto, espelhos, saias, aerofólios, lanternas, kit largo; neon, vinis em 4 camadas (fonte fraca) | [S1] [S2] |
| NFS Carbon (Autosculpt) | rodas, para-choque F/T, saia, aerofólio, coifa de teto, "chop top" (muscle), capôs, ponteiras; kits prontos de aftermarket; fibra de carbono em aerofólio, capô e coifa | [S3] |
| NFS Heat | para-choques, canards F/T, difusor, escape, para-lamas F/T, grade, capô, teto, saia, splitter, aerofólio, tampa do porta-malas, rodas, retrovisor; até 80 decalques por seção | [S4] |
| Forza Horizon 5 | "Aero e visual": para-choque dianteiro, asa traseira, para-choque traseiro, saias, capô; kit largo é "conversão" separada (100+ carros); para-choque/asa nível 3 liberam ajuste de downforce | [S5] |
| Gran Turismo 7 | kit largo (troca os para-lamas), asas, spoiler removível, front air dam/splitter, saias, difusor, ponteiras visíveis, pino de capô, gancho de reboque, grade; rodas com diâmetro/largura/offset ajustáveis | [S6] |
| Midnight Club LA | capôs, faróis, para-choques, aerofólios, saias, "blowers", escapes laterais, lanternas, neon, tint, capota; rodas com tamanho, perfil do pneu, largura, altura; marcações do pneu (letras, listras) | [S7] |
| Tokyo Xtreme Racer | asas, splitters, capôs, para-choques, rodas, escapes (2023); TXR3: slots de para-choque, capô, grade, espelho, sobrepara-lama, saia, spoiler | [S8] |
| The Crew Motorfest | rodas licenciadas com tamanho/material; ajuste de stance (cambagem e encaixe) | [S7] |
| Juiced | sem fonte (a busca não trouxe nada) | — |

## 2. Capô

| Variante | Forma (o que muda na geometria) | Parâmetros e faixa | Onde aparece | Estado no VehicleCraft | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Original | painel liso | — | todos | existe (`car.hoodStyle=stock`) | baixa |
| Abaulado (power bulge) | centro elevado para folga do motor | altura 10–60 mm, largura 25–60% do capô (inferência de faixa) | muscle, NFS | existe (`power-dome`) | baixa |
| Coifa dupla / central | abertura voltada para a frente captando ar | altura 30–90 mm (inferência), largura, nº de bocas 1–2 | NFSU2, Carbon, muscle | parcial (`twin-scoop`; falta 1 coifa central) | média |
| Coifa de cowl (cowl induction / shaker) | abertura virada para o para-brisa; shaker atravessa o capô | altura 40–100 mm (inferência) | muscle clássico | falta | média |
| Extrator de calor / venezianas | fendas inclinadas que deixam sair ar quente | nº de fendas 3–9, comprimento (inferência) | tuner, rally | parcial (`vented-tuner`) | baixa |
| Fibra de carbono | mesma forma, material trançado | acabamento | NFS Carbon, Heat, TXR | existe (`carbon-tuner`) | baixa |
| Pinos de capô (hood pins) | 2–4 pinos com presilha, prendem o capô | quantidade 2–4, cor | corrida, GT7 | falta | baixa |
| Duto NACA | rebaixo com entrada de ar rasa | profundidade 10–25 mm (inferência) | clássicos esportivos | falta | média |

Combinações sem sentido: coifa de cowl em carro com motor traseiro ou central; extrator em capô de EV sem radiador frontal (inferência); abaulado alto em carro com capô muito baixo.
Fontes: [S9] (tipos), [S6] (pino de capô), [S3].

## 3. Saias laterais

| Variante | Forma | Parâmetros e faixa | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Lâmina esportiva | placa fina rente à soleira | queda abaixo da soleira 20–80 mm | todos | existe (`sport-blade`) | baixa |
| Ventilada | lâmina com saída de ar ao final | idem + nº de aberturas | NFS | existe (`tuner-vented`) | baixa |
| Aero larga | lâmina larga com lábio | projeção lateral até 76 mm (limite SCCA: 3″ fora) | time attack | existe (`wide-aero`) | baixa |
| Lábio sob a soleira | extensão fina inferior | altura 10–40 mm (inferência) | tuner, GT7 | falta | baixa |
| Estribo (running board) | degrau lateral entre eixos | largura 100–160 mm (inferência) | picapes, clássicos | falta (ANALISE §3.3) | média |
| Saída lateral de escape | saia com recorte onde sai a ponteira | posição, diâmetro | MCLA ("side exhausts") | falta | média |

Folga ao solo: regra SCCA exige 3″ (76 mm) [S10]; usar como mínimo de validação. Combinação sem sentido: saia mais baixa que o ângulo de rampa (`car.rampAngleDegrees`) permitir.

## 4. Para-choques

### 4.1 Dianteiro

| Variante | Forma | Parâmetros e faixa | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Lábio (lip) | extensão fina sob o para-choque | projeção 0–76 mm (SCCA/GTA enthusiast: 3″) | todos | parcial (`tuner-splitter` inclui chin) | baixa |
| Splitter | prancha plana saliente | largura = carro; projeção 50–125 mm; altura 80 mm no CFD de referência | time attack | parcial (`tuner-splitter`) | média |
| Canards | pequenas aletas laterais | até 4, projeção até 127 mm (regra GTA) | NFS, time attack | parcial (só dentro de `tuner-splitter`) | baixa |
| Entrada de ar | boca inferior com grade | largura, altura | todos | existe (fascia/grade) | — |
| Furos de neblina | alojamento nos cantos | bool | NFS | existe (`lights.fogLamps`) | — |
| Batentes (overriders) | barras verticais cromadas | quantidade 0–2 | clássicos | falta (ANALISE §3.3) | baixa |
| Faróis auxiliares | 2–4 faróis redondos no para-choque | quantidade, posição | rally | falta | baixa |
| Gancho de reboque | argola visível | cor, lado | GT7, rally | falta | baixa |

### 4.2 Traseiro e escapamento

| Variante | Forma | Parâmetros e faixa | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Difusor | rampa inferior com aletas | ângulo (existe); projeção até 152 mm após o para-choque (SCCA); aletas externas até 40 mm do solo (um relato de túnel de vento) | time attack | existe (`car.diffuserAngleDegrees`, aletas em `buildDiffuserStrakes`) | média |
| Ponteira única | 1 saída | diâmetro 35–120 mm (existe) | todos | existe (`single`, `powertrain.exhaustTipDiameterMm`) | — |
| Dupla | 2 saídas, 1 por lado | idem | todos | existe (`dual-side`) | — |
| Dupla central | 2 saídas juntas no centro | espaçamento | esportivos | existe (`center-twin`) | — |
| Quádrupla | 4 saídas (2+2) | 4″ é o mais comum em quad | muscle, euro | existe (`quad-sport`) | — |
| Angulada JDM | saída em 45° | ângulo | JDM | existe (`jdm-angled`) | — |
| Formato da ponta | redonda, oval, retangular, corte diagonal 15–30° ("slash"), acabamento queimado (azulado) | forma, corte, acabamento | tuner | falta (só diâmetro) | baixa |
| Saída lateral | escape sob a porta | lado, diâmetro | MCLA, rally | falta | média |

Fontes: [S10] [S11] [S12].

## 5. Aerofólios

| Variante | Forma | Parâmetros e faixa | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Lábio de teto/porta-malas | aba pequena | altura 10–40 mm (inferência) | todos | existe (`roof-lip`) | baixa |
| Rabo de pato (ducktail) | borda levantada da tampa | altura 20–60 mm (inferência), sem fonte numérica | clássicos esportivos | existe (`ducktail`) | baixa |
| Asa GT 2 pedestais | asa de 1 elemento sobre 2 apoios | corda 250–300 mm; envergadura 1400–2000 mm; ângulo 0–15° | NFS, GT7, Forza | existe (`wing`, `gt-wing`) | média |
| Pescoço de cisne (swan-neck) | asa fixada por cima; apoios curvos | altura do apoio 225–275 mm (catálogo de asa central); corda 254–300 mm; ângulo 0–15° | time attack, GT3 | falta | média |
| Multi-elemento | asa + flap | flap de 4″ (≈ 102 mm) no APR GT-1000 ou +120 mm no kit MPP.R; ângulo do flap 10–52° | time attack | falta | média |
| Rabo de baleia (whale tail) | rabo largo e alto integrado | altura 60–120 mm (inferência) | clássicos 70–80 | falta | média |
| Asa de drift | muito alta, asa grande com chapas | altura 250–400 mm (inferência) | drift, TXR | falta | baixa (reuso de `wing`) |
| Asa formula | asa com chapas laterais grandes | já presente | NFS, Forza | existe (`formula-wing`) | — |
| Chapas laterais | endplates | altura 239 mm × largura 434 mm no exemplo APR GT-1000 (dupla) | corrida | falta como parâmetro | baixa |

O Forza liga downforce a nível da peça [S5]; no VehicleCraft é só visual (inferência: não ligar à física sem ADR). Combinações sem sentido: asa alta em carro com teto baixo que bloqueia visão traseira; envergadura maior que a largura do porta-malas sem chapas; asa em picape não mostrada hoje (a regra já existe).
Fontes: [S13] [S14] [S10].

## 6. Rodas e pneus

### 6.1 Rodas

| Variante | Forma | Parâmetros | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| 5 raios, raios duplos, 8 raios, multirraios, colmeia, turbofan, aço, calota, raios de arame | — | `wheels.rimStyle` + `spokeCount` 6–12 | todos | existe | — |
| Lábio profundo (deep dish) | lábio largo, centro recuado | `wheels.rimDepth`; profundidade de face = rimDepth × 48 mm | NFS, Juiced | existe (`deep-dish`) | — |
| 6, 7 raios, Y, estrela | raios largos de n pontas | nº de raios | clássicos, JDM | falta (só 5 e 8 fixos) | baixa |
| Monobloco × duas/três peças | monobloco liso × aro com rebites/parafusos visíveis no lábio | nº de parafusos 6–24 (inferência) | NFS, MCLA, TXR | falta | baixa |
| Concavidade | face côncava ou plana | níveis plano/côncavo/muito côncavo; depende da largura e do offset (exemplo: 18″ plana em 8–8,5J, côncava em 9–9,5J, muito côncava em 10–11J) | todos | parcial (`rimDepth`) | baixa |
| Largura do aro | barril largo | 6–12 J, 12J+ em kit largo | tuner | falta (não há `rimWidth`; largura só pelo pneu) | média |
| Offset | posição do aro | −20…45 mm (existe); kit largo ET0 a −20 | todos | existe (`offsetEtMm`) | — |
| Acabamento | pintada, cromada, usinada | existe | todos | existe | — |

Fórmula de saliência (poke) = largura×25,4/2 − ET [S15]; 18×8 ET45 = 56,6 mm.

### 6.2 Pneus

| Variante | Forma | Parâmetros e faixa | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Rua / semi-slick / todo-terreno / slick | desenho da banda | `wheels.treadPattern` | todos | existe | — |
| Faixa branca | flanco com faixa | existe (`wheels.whitewall` bool); largura da faixa: sem fonte | clássicos | parcial (falta largura) | baixa |
| Letras brancas (RWL) | texto em relevo branco no flanco | cor, escala | muscle clássico | falta | média (textura) |
| Letras e listras da marca | marcações no flanco (MCLA) | letras, listras | MCLA | falta | média |
| Perfil baixo / esticado | pneu mais estreito que o aro; flanco inclinado | regra: largura do pneu em polegadas deve ficar a 1–2″ da largura do aro [S15] | tuner, stance | falta (sem `rimWidth`) | média |
| Perfil alto (off-road) | flanco 70–75% | aspecto 70–75 (existe, 25–100) | rally, 4×4 | existe | — |
| Ombro (shoulder) | raio do ombro | sem fonte | — | falta | baixa |

Fontes: [S15] [S16] [S7].

## 7. Kit largo, para-lamas e extensões

| Variante | Forma | Parâmetros e faixa | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Extensão de arco | alarga a borda do arco | `car.archFlareMeters` −25…+55 mm | todos | existe | — |
| Sobrepara-lama aparafusado (overfender) | peça separada com rebites ou parafusos | 20–50 mm por lado (guia); exemplo +65 F e +85 T (kit de GR86); outro kit +80–100 mm | NFS, Forza, TXR | parcial (`pontoon`) | média |
| Kit largo completo | para-lamas e para-choques novos | 40–80 mm por lado (faixa de um guia); 30–120 mm (outro guia); roda ET0 a −20 | NFSU2, Forza, GT7 | parcial (`wide-aero`, `pontoon`) | alta |
| Diferença F×T | frente e traseira com larguras diferentes | `frontFlareMm`, `rearFlareMm` | kits reais | falta | média |
| Rebites visíveis | cabeças dos rebites | quantidade 8–14 por arco (inferência) | estilo rebite | falta | baixa |
| Para-lama separado (clássico) | volume destacado | — | clássicos | falta (ANALISE §3.3) | alta |

No GT7, estilos de corpo normal e largo não são intercambiáveis [S6] — no VehicleCraft, trocar o kit deve revalidar as rodas (largura e offset). Combinação sem sentido: roda ET alto com kit largo (roda ficaria dentro do arco).
Fontes: [S17] [S6] [S5].

## 8. Retrovisores

Resumo: ver [retrovisores.md](retrovisores.md). Hoje há 2 tipos; propostos 6 novos (para-lama, bala, fórmula, haste fina de corrida, cápsula moderna com pisca, caminhonete) mais estado dobrado.

## 9. Outros itens externos (só registrar)

| Item | Forma e medida achada | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- |
| Rack de teto | barras no teto | NFS, 4×4 | existe (`car.roofRails`) | — |
| Coifa de teto | caixa de ar sobre o teto | NFSU2, Carbon | falta; altura sem fonte | média |
| Antena shark fin | 60–82 mm de altura, ~170 mm de comprimento, 65–95 mm de largura | OEM moderno | falta | baixa |
| Vidros escurecidos (tint) | opacidade | NFSU2, MCLA | existe (`glazing.opacity`, `tintColor`) | — |
| Neon / underglow | luz sob o carro | NFSU2, MCLA | falta | média (emissivo) |
| Gancho de reboque | argola | GT7 | falta | baixa |
| Faixa no para-brisa | adesivo no topo do vidro | NFS | falta (cabe no vinil) | baixa |
| Teto solar | painéis | NFS | existe (`car.sunroof`) | — |
| Barra de luzes | luz no teto/frente | rally | existe (`lights.lightBarFront`) | — |

Fonte: [S18] (shark fin), [S2] (neon, tint).

## 10. Editor de vinil

Ver [editor-vinil.md](editor-vinil.md): como Forza, GT7 e NFS organizam camadas, limites, SVG/PNG e riscos.

## 11. Ordem proposta de implementação (ondas pequenas)

Cada item vira um parâmetro `type: 'part'` (cards com miniatura) ou slider; todo comando entra no registro de `src/agent/commands.ts` com teste de sucesso e de erro; mexeu em geometria = subir `generatorVersion`.

| Onda | Itens | Por que primeiro | Dificuldade |
| --- | --- | --- | --- |
| 1 | Retrovisores novos: `fender`, `bullet`, `racing-stalk`, `truck`; ponteira (`powertrain.exhaustTipShape`: round, oval, rectangular, slash, burnt); aerofólio `swan-neck`, `whale-tail`, `drift-wing`; capô `cowl-induction`, `heat-extractor`, pinos de capô | Poucas peças novas, todas reaproveitam sweep/prisma; mudam a silhueta e resolvem o "brinquedo" dos espelhos | baixa/média |
| 2 | Para-choque: `lip` e `canards` como opção própria; batentes; gancho de reboque; faróis auxiliares; saia `lip` e estribo | Variedade barata, só prismas e cilindros | baixa |
| 3 | Rodas: 6/7 raios, Y, estrela; monobloco × duas peças (parafusos visíveis); `wheels.rimWidthJ`; pneu `rwl`/`stretched` | Roda é o que mais aparece na tela; exige `rimWidth` novo no módulo (bump de versão das famílias consumidoras) | média |
| 4 | Sobrepara-lama aparafusado com rebites; `frontFlareMm`/`rearFlareMm`; revalidação de roda ao trocar kit | Efeito de impacto, mas mexe no casco e na colisão | média/alta |
| 5 | Teto: coifa, shark fin, neon, tint já existente; depois **editor de vinil** (já no ROADMAP) | Vinil é maior; os itens do teto são baratos | média/alta |

Dependências: onda 3 depende de decisão sobre `rimWidth` (contrato do módulo wheel-set); onda 4 depende do orçamento por LOD; onda 5 (vinil) depende do bake de materiais já previsto.

## 12. O que fica de fora ou sem fonte

- Medidas OEM de espelho (largura × altura × profundidade): sem fonte; ver retrovisores.md.
- Largura da faixa branca, altura do capô abaulado, altura de ducktail, coifa de teto: sem fonte (faixas marcadas como inferência).
- Juiced e The Crew 2/Motorfest: sem lista completa de peças.
- FM8 (Forza Motorsport) e Unbound: só limites de vinil por comentários de jogadores.

## Fontes

Oficiais, wikis, lojas de peças e regulamentos. Marquei qualidade quando é fraca.

| Id | URL | Uso |
| --- | --- | --- |
| S1 | https://nfs.fandom.com/wiki/Need_for_Speed:_Underground_2/Body_Shop | categorias do NFSU2 (wiki de fãs) |
| S2 | https://en.m.wikipedia.org/wiki/Need_for_Speed:_Underground_2 e https://gamesavelab.com/need-for-speed-underground-2/ | neon, tint, vinis em 4 camadas (segunda fonte é fraca) |
| S3 | https://needforspeed.neoseeker.com/wiki/Autosculpt e https://guides.gamepressure.com/needforspeedcarbon/guide.asp?ID=2836 | Autosculpt do Carbon |
| S4 | https://needforspeed.miraheze.org/wiki/Visual_customization_(Heat) | peças e 80 decalques por seção do Heat |
| S5 | https://gamerant.com/forza-horizon-5-best-cars-widebody-kits/ e https://www.operationsports.com/how-to-make-cars-insanely-quick-in-forza-horizon-5-explained/ | Forza Horizon 5 (guias de terceiros) |
| S6 | https://gran-turismo.fandom.com/wiki/GT_Auto e https://www.gtplanet.net/forum/threads/gran-turismo-7-tuning-shop-gt-auto.394391/page-3 | GT7 (wiki e fórum) |
| S7 | https://midnightclub.fandom.com/wiki/Body_Shop, https://gamefaqs.gamespot.com/boards/939534-midnight-club-los-angeles/52615043 e https://gamermatters.com/the-crew-motorfest-season-8-now-live-adds-new-playlist-licensed-wheels-stance-customisation-and-more/ | MCLA e Motorfest |
| S8 | https://traxion.gg/tokyo-xtreme-racer-goes-max-power-as-car-customisation-revealed/ e https://gamefaqs.gamespot.com/ps2/919121-tokyo-xtreme-racer-3/faqs/27245 | TXR |
| S9 | https://en.wikipedia.org/wiki/Hood_scoop e https://www.slashgear.com/1833962/cars-hood-scoops-function/ | tipos de capô; guias de venda (Alibaba) são fonte fraca |
| S10 | https://occamsracers.com/2022/06/13/aero-rules-but-omg-the-fecking-rules/ e https://www.lotustalk.com/threads/time-attack-aero-widebody.472474/ | limites de regra (SCCA, GTA) e relato do difusor; fórum = fonte fraca |
| S11 | https://getgridready.com/exhaust-tips-guide/ e https://viztunr.com/blog/exhaust-tips | tipos de ponteira, diâmetros |
| S12 | https://speedysequipment.com/products/speedy-slash-stainless-4-dual-exhaust-tip | ponteira de saída lateral 45° |
| S13 | https://shop.aprperformance.com/products/universal-fitment-gt-250-71-swan-neck-wing-w-pedestals (e GT-1000 em https://rhdperformance.co.uk/apr-gt-1000-swan-neck-71-wing-universal-14002-p.asp) | asa pescoço de cisne |
| S14 | https://voltexracing.com/gt-wings/ e https://www.mulsannescorner.com/rearwingLMPCFD2009.html | dimensões de asas e LMP |
| S15 | https://www.thewheelcalculator.com/fitment-guide, https://aiwheeltech.com/guides/concave-alloy-wheels/ e https://en.wikipedia.org/wiki/Wheel_sizing | offset, concavidade, pneu esticado |
| S16 | https://en.wikipedia.org/wiki/Whitewall_tire e https://cokertire.com/tires/p205-70r14-bf-goodrich-t-a-rwl.html | faixa e letras brancas |
| S17 | https://www.modmonster.com/blog/widebody-fender-flares-overfender-guide e https://viztunr.com/blog/wide-body-kit | larguras de kit (lojas/guias; sem folha técnica) |
| S18 | https://www.caraudiosecurity.com/products/dab-fm-and-am-vehicle-roof-mount-shark-fin-aerial-antenna e https://forum.ih8mud.com/threads/new-arb-base-rack-roof-rack.1219025/page-6 | shark fin e rack |

Fontes de retrovisores e vinil estão nos respectivos arquivos.
