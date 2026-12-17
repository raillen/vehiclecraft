# Decisões arquiteturais

[Docs](../README.md) · [Fundação](../vehicles/FOUNDATION.md) · [Roadmap](../../ROADMAP.md)

Registro canônico das decisões difíceis de reverter. O código e as fichas citam a decisão; o ADR guarda o motivo, as alternativas e a condição de revisão. Formato herdado do RetroCraft.

| ADR | Decisão | Status | Revisar quando |
| --- | --- | --- | --- |
| [ADR-01](adr-01-parametros-em-camadas.md) | Parâmetros em 3 camadas por composição de capacidades (base + módulos + família) | aceita | uma família precisar alterar a semântica de uma chave de módulo |
| [ADR-02](adr-02-materiais-cpu.md) | Materiais: algoritmos do GLSL Studies portados para TS na CPU, bake no GLB | aceita | o custo de bake passar de 150 ms por asset ou o estilo exigir efeito dependente de luz/vista |
| [ADR-03](adr-03-eletrico-variante.md) | Elétrico é variante do módulo `powertrain`, não família | aceita | um veículo elétrico exigir anatomia própria que nenhuma família cubra |
| [ADR-04](adr-04-stack-versoes.md) | Stack PropCraft em versões atuais: Three r187, Vite 8, TypeScript 7, Tailwind 4.3 | aceita | build ou testes quebrarem em atualização menor, ou adoção de WebGPU |
| [ADR-05](adr-05-coordenadas-pivos.md) | Coordenadas glTF (+Y cima, +Z frente), pivô no chão, pivôs nomeados na origem do nó | aceita | um consumidor exigir hierarquia aninhada (ex.: eixo de esterço real com caster) |
| [ADR-06](adr-06-taxonomia-prioridades.md) | Taxonomia `categoria.família`, P0–P3 por reuso, complexidade e valor | provisória | o mantenedor reordenar prioridades ou uma família P2 bloquear outra |
| [ADR-07](adr-07-miniaturas-cards.md) | Cards de parte com miniatura offscreen + cache por hash; ícone SVG de reserva | aceita | a geração de miniaturas passar de 2 s por troca de parâmetro |
| [ADR-08](adr-08-carroceria-loft.md) | Carroceria por loft de estações; caixa de roda pela borda inferior da seção; vidro sem booleana | provisória (parcialmente substituída por ADR-11; complementada por ADR-12) | recortes não convexos ou superfícies de classe A |
| [ADR-09](adr-09-animacao-pivos-luzes.md) | Animação por pivôs aninhados, canais de luz (escala do emissor) e pose de sessão fora da receita | aceita | animar material ou juntas não lineares |
| [ADR-10](adr-10-aleatoriedade-coerente.md) | Sorteio coerente: ordem de chaves, faixas e pesos condicionados por carroceria e época | aceita | família que não caiba em "carroceria + época" |
| [ADR-11](adr-11-estilos-portas-paineis.md) | 5 carrocerias, 2–5 portas, painéis recortados do loft, interior visível | aceita | portas de correr ou recortes não convexos nas janelas fixas |
| [ADR-12](adr-12-encaixe-acessorios.md) | Encaixe de acessórios: recorte em prisma, sonda de superfície e detector | aceita | recorte não convexo ou custo acima do orçamento de LOD |
| [ADR-13](adr-13-perfil-lateral.md) | Perfil lateral do teto por pontos de controle (ápice, queda traseira, filetes C¹) | aceita | blueprint medido por carroceria ou para-brisa curvo |
| [ADR-14](adr-14-deformacoes-carroceria.md) | Deformações da carroceria no estilo DrivAerNet (para-lama, colunas, difusor, rampa, tampa, para-choque) | aceita | deformação que não caiba numa função de seção |
| [ADR-16](adr-16-convencao-pbr.md) | Convenção PBR: metal binário por pixel, pintura em camadas (base + verniz), piso de luminância de metal e mapa assado como verdade | aceita | metal real mais escuro que o ferro, subsuperfície/transmissão ou extensão glTF de pintura com flocos |
| [ADR-17](adr-17-movimento-raiz.md) | Reprodução de clipes com loop, movimento do veículo inteiro (`drive`) e câmera que acompanha | provisória | trajetória não circular, movimento fora do chão ou combinação de clipes |
| [ADR-18](adr-18-modo-dirigir.md) | Modo Dirigir: circuito traçado do desenho, física arcade pura, lombadas e câmera de perseguição com mola | provisória; estendida pelo [ADR-21](adr-21-fisica-por-carro.md); pista substituída pelo [ADR-26](adr-26-ruas-abertas-bh.md) e depois pelo [ADR-27](adr-27-circuito-pirulito.md) | várias pistas, adversários, desempenho por carro, toque/gamepad |
| [ADR-19](adr-19-retrovisores-macanetas.md) | Retrovisores e maçanetas no estilo DrivAerNet (grupos C e F): pose da cabeça e da maçaneta sobre a pele real | aceita | maçaneta embutida ou retrovisor por câmera |
| [ADR-20](adr-20-silhuetas-classicas.md) | Silhuetas clássicas: arco do teto, fastback, anos 60, frente abaulada e para-lamas separados com estribo | provisória | topologia de van/furgão ou arco por carroceria |
| [ADR-21](adr-21-fisica-por-carro.md) | Física por carro: peso, suspensão, tração e motor derivados da receita (arcade, sem biblioteca) | aceita | o jogo pedir simulação fiel, colisão com massa, ou lacunas de dados sem fonte |
| [ADR-22](adr-22-som-do-motor.md) | Som do motor por carro: síntese procedural em TS portada do engine-sim (MIT), sem WASM nem amostras | aceita | o timbre não agradar ao mantenedor, o custo do núcleo estourar o orçamento, ou o motor 3D exigir acústica acoplada à geometria |
| [ADR-23](adr-23-motor-termodinamico.md) | Núcleo termodinâmico 0-D do motor (ciclo por cilindro) alimentando som, partida/backfire/espacialização e o dyno opcional | aceita | a termodinâmica disputar o giro com a condução, ou o motor 3D exigir a geometria interna real |
| [ADR-24](adr-24-freia-e-vira.md) | Frear e virar no Dirigir: o contraesterço automático só segura quem gira demais, o ESC freando redistribui o freio e o ABS traseiro solta mais | provisória | gamepad/gatilho analógico, modo drift ou assistências configuráveis |
| [ADR-25](adr-25-dirigir-micro-jogo.md) | Dirigir como micro jogo em tela cheia: HUD de corrida sem volta nem placar, pausa e saída por comando (`drive.pause`, `drive.exit`) e telemetria das assistências | provisória | cronômetro de volta, gamepad ou toque, ou voltar ao estúdio sem passar pelo menu |
| [ADR-26](adr-26-ruas-abertas-bh.md) | Dirigir nas ruas abertas do centro de BH: meio-fio, canteiros, prédios e relevo do BHMap (PBH), superfície por união e prédios como paredes | provisória; pista substituída pelo ADR-27 (a cidade fica como caminho de volta) | área acima de ~1 km, degrau da calçada na física, faixas e semáforos, ou licença do BHMap diferente de CC-BY |
| [ADR-27](adr-27-circuito-pirulito.md) | Dirigir no Circuito do Pirulito: volta fechada de ~896 m em volta da Praça Sete, com a descida da Av. Afonso Pena ao hairpin sudeste e a subida de volta no relevo BHMap, voltas cronometradas no HUD | provisória | aprovação em GPU real (remove a cidade adormecida), hairpin travando carros pesados, ou setores/pit lane |
| [ADR-28](adr-28-drift-tracao.md) | Drift segurado depois do freio de mão: só a traseira perde o teto do TCS (a tração decide quanto o acelerador alimenta a deriva), o ESC vira guarda de guinada e o contraesterço abre para 25°–40° | provisória | gamepad/gatilho analógico, modo drift ligável ou assistências configuráveis |
| [ADR-29](adr-29-suspensao-visivel.md) | Suspensão visível no Dirigir: a carroceria rola e arfa como mola amortecida na frequência e no ζ do carro, limitada pelo curso visível, e as rodas ficam no chão | provisória | geometria de suspensão na malha, barra estabilizadora como parâmetro, anti-dive/anti-squat ou carroceria devolvendo carga à física |
| [ADR-30](adr-30-modos-de-direcao.md) | Dois estilos de direção no Dirigir, escolhidos na pausa: Arcade (o drift é um estado do jogo, com entrada, ângulo segurado e saída) e Sim-cade (o drift do ADR-28, pelos pneus) | provisória | gamepad com gatilho analógico, terceiro estilo ou a melhoria do Sim-cade |
| [ADR-31](adr-31-massa-girante.md) | Massa girante de Gillespie (`1 + 0,04 + 0,0025·relação²`) dividindo só a força do motor antes do limite de tração; o drift segurado não paga o fator | provisória | inércia por roda, tempo de troca de marcha ou embreagem com estado |
| [ADR-32](adr-32-som-de-pneus-e-freios.md) | Som de pneus e freios: vozes procedurais por velocidade/escorregamento/freio/superfície, sem amostras | aceita | o timbre não agradar ao mantenedor, ou a telemetria ganhar áudio por roda |
| [ADR-33](adr-33-stack-rust-gpui.md) | Stack Rust para o game: simulação determinística própria, wgpu, GPUI+gpui-kit (fallbacks OpenGL/WebGL), Lightyear e Steam atrás de trait; kit em `rust-game-kit/` + skill `rust-game-development` | substituída pelo ADR-34 | — (histórico) |
| [ADR-34](adr-34-stack-cpp-filament.md) | Stack C++ para o game e o futuro gerador: simulação determinística própria em 120 Hz, Filament+gltfio, SDL3, RmlUi sobre Filament, rede e Steam atrás de fronteiras; kit em `cpp-game-kit/` + skill `cpp-game-development` | provisória | spike OpenGL em janela inviável, alvo web/Emscripten não vingar para o HUD, ou gatilho de performance mudar a conta nativo×web |
| [ADR-35](adr-35-geometria-solida-manifold.md) | Geometria sólida no TS: Manifold 4.0.0 (WASM) para motor, parte de baixo e interior, inicializado nas bordas (`loadSolidKernel`/`requireSolidKernel`, emenda 1: grade em colmeia, v23); suavização do próprio Manifold (Catmull-Clark próprio só se precisar de quads); meshoptimizer só no export; gerador C++ do ADR-34 adiado | aceita | hash do spike divergir em outra plataforma ou versão, o peso do WASM pesar no estúdio, ou o game precisar gerar veículos no processo |
| [ADR-36](adr-36-fisica-do-jogo-em-cpp.md) | Física do jogo em C++: o núcleo do game é a fonte da verdade (Dirigir do TS congelado nos ADR-21–31), paridade dourada removida, arcade sobre o modelo dinâmico com assistências; referências de sensação só como comportamento, nunca código GPL | provisória | o Dirigir do estúdio voltar a ser alvo ativo, ou a sensação exigir modelo que o núcleo C++ não comporte |

## Quando criar um ADR

Crie um arquivo novo, em vez de reescrever um existente, quando a mudança:

- substitui uma decisão vigente ou altera contrato consumido por outra camada;
- remove de propósito uma abordagem, com o motivo que impede recriá-la;
- troca stack, formato de exportação ou representação de parâmetros;
- só pode ser validada por experimento (registre hipótese, métrica e critério).

## Regras

1. Status: `provisória`, `aceita`, `substituída por ADR-NN`, `rejeitada`. `aceita` exige evidência executada (teste, build ou captura) citada no próprio ADR.
2. ADR substituído não é apagado: recebe o status e o link do substituto.
3. Número e arquivo são imutáveis depois de publicados.
