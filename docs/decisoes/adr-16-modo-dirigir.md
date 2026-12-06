# ADR-16 — Modo "Dirigir": circuito, física arcade, lombadas e câmera de perseguição

- **Status:** provisória (testes em `tests/play.test.ts` e capturas Chrome + SwiftShader; falta o mantenedor dirigir em GPU real e julgar a sensação)
- **Data:** 05/12/2026
- **Revisar se:** entrarem várias pistas, adversários, carros com desempenho diferente ou controle por toque/gamepad.

## Contexto

O mantenedor pediu um modo "play": dirigir com WASD e setas (S freia), freio de mão em Espaço/Shift, um botão que abre um mapa com o circuito desenhado por ele, barreiras que impedem sair, e depois: pista mais larga, lombadas, materiais do GLSL Studies e câmera como a de jogos de corrida.

## Decisão

1. **Sem biblioteca nova.** Física e câmera são funções puras em `src/model/play/` (estado + entrada + passo → estado), em passos fixos de 1/120 s.
2. **Pista traçada do desenho** (`docs/research/pista/circuito-referencia.png` → `model/play/track.ts`): três polígonos (borda externa, miolo, ilha), a 0,2 m por pixel (pista ≈ 15,6 m, mapa ≈ 168 × 163 m). As paredes **são** as linhas; a segunda rota em volta da ilha vem do próprio desenho.
3. **Colisão:** o carro são três círculos ao longo do eixo, empurrados para fora dos segmentos; toque rasante (< 50°) alinha o carro ao muro para não prendê-lo.
4. **Controles:** W/↑ acelera; S/↓ freia e, parado, **dá ré** (sem ré, uma batida de frente prenderia o carro); A D/← → viram; Espaço/Shift é freio de mão (solta a traseira); Esc sai.
5. **Lombadas** (`TRACK_BUMPS`): perfil cosseno de 3,2 m × 16 cm; a física lê a altura sob os dois eixos (carro sobe e inclina), com gravidade na rampa e um arrasto extra.
6. **Câmera** (`chase-camera.ts`), técnicas usuais de jogos de corrida: mola **criticamente amortecida** no rumo (começa suave, não ultrapassa, igual em qualquer taxa de quadros); inclina-se para a direção do movimento na derrapagem; recua, olha mais à frente e abre o campo de visão (52°→66°) com a velocidade; altura suavizada nas lombadas; olhar livre com o mouse que recentraliza após 1,2 s. `cameraFollowsHeading` desligado fixa o rumo da câmera.
7. **Visual:** primitivas simples com texturas assadas na CPU (ADR-02), portadas do GLSL Studies ([registro](../materials/porting-log.md)): asfalto, grama, concreto das barreiras e pintura das lombadas.
8. **Interface:** botão "Dirigir" no dock; `session.setViewport { playMode }` é o comando. HUD com velocidade, teclas e "Sair".

## Alternativas rejeitadas

- **Motor de física (Rapier, cannon-es):** dependência e peso para um carro num plano.
- **Eixo central + largura para as paredes:** não representaria a bifurcação do desenho.
- **Alargar só o asfalto deformando o desenho:** a escala maior preserva o traçado.
- **Câmera presa ao rumo do carro** (primeira versão): "chicoteava" nas curvas.

## Consequências e limites

- Desempenho (aceleração, freio, aderência) é igual para todos os carros; só o tamanho vem do asset.
- Carros muito escalados colidem como no máximo 5 × 12 m.
- Colisão por círculos: as quinas do carro podem entrar ~13 cm na barreira.
- Texturas levam ~0,2 s para assar ao entrar (38–79 ms cada a 256 px, acima da meta de 10 ms da skill de porte).
- Sem toque/gamepad, som, voltas cronometradas ou animação de suspensão.
- O modo não entra na receita nem no GLB.
