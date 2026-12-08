# ADR-17 — Reprodução de clipes, movimento do veículo inteiro e câmera que acompanha

- **Status:** provisória (testes em `tests/drive.test.ts` e capturas Chrome + SwiftShader; falta a revisão do mantenedor sobre raio, curva de aceleração e comportamento da câmera)
- **Data:** 05/12/2026
- **Complementa:** [ADR-09](adr-09-animacao-pivos-luzes.md)
- **Revisar se:** uma família precisar de rota diferente da fixa do `drive` (por exemplo, em função de parâmetros do carro), de movimento fora do plano do chão (barco, avião) ou de combinar clipes.

## Contexto

O mantenedor pediu, em sequência no mesmo dia: o carro acelerar até o fundo da cena e voltar (≈ 8 s); inverter o sentido; trajetória circular com a câmera acompanhando; escolher a animação pelo botão da viewport; loop; controle da rotação da câmera; e, por fim, o menu só com as animações prontas, cada uma com loop e play/pause. Cada pedido substituiu o anterior; este ADR registra o estado final. Os clipes do ADR-09 só moviam pivôs e luzes e não eram tocados pelo viewport.

## Decisão

1. **`AnimationTarget` ganha `{ kind: 'root', path: 'translation' | 'yaw' }`**: deslocamento (x, y, z em metros por chave) e rumo (graus em torno de +Y). No GLB são translação e rotação do nó raiz.
2. **Clipe `drive` ("Dar uma volta")**, 16,1 s, uma **manobra**: arranca, **guia para um lado e para o outro**, segue **em frente**, faz um **drift em meia-volta** e retorna para **estacionar na posição e no rumo iniciais**. O planejador puro `planDrive` (`generators/shared/drive-motion.ts`) integra a rota (entre-eixos de referência de 2,65 m, escalada pelo carro) com aceleração e frenagem e grava 30 chaves/s de posição, rumo, derrapagem, esterço e rolagem das rodas dianteiras e traseiras; o clipe converte isso em translação do nó raiz (mantendo o ponto do meio do entre-eixos sobre a rota, pois o rumo gira em torno da origem), rumo, giro de cada roda e esterço. No drift o corpo fica até 38° além do rumo da trajetória, o esterço inverte (contra-esterço) e as traseiras giram mais rápido. O viewport leva o piso e a grade junto, porque a rota passa dos 40 m. Uma primeira versão (um círculo rígido de 8 s) foi substituída a pedido do mantenedor: "não está muito boa, pode estendê-la o quanto for preciso". Mapa da rota: [drive-route.svg](../research/capturas/drive-route.svg).
3. **Raio = 2 entre-eixos** (≈ 5 m num hatch): acompanha `base.scaleMultiplier` e mantém o esterço dentro de ±35°.
4. **Curva** em `src/generators/shared/drive-motion.ts` (`launchCurve`), pura e determinística.
5. **Pose de sessão** ganha `clip` (nome ou `null`), `paused` e `loops` (por animação), por `pose.set`. Fora da receita e do histórico.
6. **O viewport toca qualquer clipe do asset**, em tempo de relógio, sem contar o tempo em pausa. É **cíclico** o clipe que termina onde começou (ou move o veículo). `clipTime` (`model/pose.ts`) decide:
   - sem loop, o cíclico termina sozinho; os demais (abrir portas) **seguram o último quadro**;
   - com loop, o cíclico recomeça; os de abrir **vão e voltam**.
7. **`featured`** marca as animações feitas para assistir: `drive` e `showcase` ("Vitrine: portas e rodas", 3,6 s, 7 voltas de roda para emendar sem salto). A vitrine era um laço da interface e virou clipe, exportado no GLB.
8. **Câmera:** recebe apenas o **deslocamento** do carro a cada quadro, nunca é sobrescrita, então arrastar e dar zoom continuam valendo. `cameraFollowsHeading` (padrão ligado, `session.setViewport`) faz a câmera girar junto, com 0,6 s de atraso para a lateral aparecer; desligado, ela só acompanha. Ao terminar, quem não mexeu na câmera recebe de volta a vista anterior.
9. **Interface:** o botão ▶ da viewport abre "Animações": só os clipes `featured`, cada linha com **loop** e **play/pause**, mais "Câmera gira com o carro" e "Parar e voltar ao início". Elementos (portas, luzes, rodas) continuam na aba "Animação", que também repete a volta e o loop dela.

## Alternativas rejeitadas

- **Pivô falso envolvendo todas as peças:** mudaria a hierarquia do GLB.
- **Animar só no viewport:** o GLB exportado ficaria sem a animação.
- **Câmera posicionada por cima a cada quadro** (primeira versão): impedia o usuário de girar.
- **Ida e volta em linha reta** (primeiras versões) e **círculo rígido de 8 s**: substituídos pelo pedido de uma manobra com zigue-zague, drift e retorno.

## Consequências

- Todo asset com rodas em dois eixos ganha o clipe sem código na família.
- Com `prefers-reduced-motion`, o clipe pula para o último quadro e o loop é ignorado.
- Tocar um clipe parte do carro fechado (a UI zera os pivôs).
- Um clipe por vez.
- Os clipes de elemento continuam no GLB e em `pose.set { clip }`, fora do menu.
- Piso e grade são fixos; o fundo é uniforme, então a sensação de movimento vem da grade.
