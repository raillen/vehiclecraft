# Filament 1.82 em hardware fraco (J01 · §2)

Onda J01 · 16/12/2026 · Pesquisador. Headers em `~/.cache/vehiclecraft-cpp/filament-1.82.0/include/` (aqui abreviado `inc/`). Número sem fonte está marcado **hipótese**.

## Resposta curta

- O `FeatureLevel` define limites de recursos, não "qualidade". O nível 1 (ES 3.0) é o padrão; o nível 0 (ES 2.0) **desliga pós-processamento e MSAA** e não serve ao jogo.
- Sombras: o padrão do Filament já é o orçamento do preset baixo: **1 cascata, mapa 1024, PCF**.
- AA: **FXAA** é o padrão e é barato. **MSAA** existe no backend OpenGL desktop até o GL 4.1 (evidência estática no código-fonte); o custo em GPU fraca **não foi medido**.
- Resolução dinâmica só liga onde o tempo de GPU do quadro é medido com precisão. FSR1/SGSR pedem cena bem antialiasada (MSAA ou TAA), não FXAA.
- O material `lit` do jogo gera **18 variantes GLSL por perfil** (12 de vértice + 6 de fragmento), medido. Os carros **não** usam esse material: usam o ubershader do gltfio, cujo custo não foi medido.
- A documentação oficial **não traz custo numérico** para transmissão, IOR e refração; só diz que o clearcoat "efetivamente dobra" o custo especular.

## 1. FeatureLevel 0 a 3

| Nível | Significado (arquivo:linha) | Limite de samplers (vértice / fragmento) |
|---|---|---|
| 0 | ES 2.0 (`inc/backend/DriverEnums.h:156`) | 0 / 0, "do not use" (`DriverEnums.h:136`) |
| 1 | ES 3.0, **padrão** (`DriverEnums.h:157`) | 16 / 16 (`DriverEnums.h:137`) |
| 2 | ES 3.1 + 16 unidades de textura + cubemap arrays (`DriverEnums.h:158`) | 16 / 16 (`DriverEnums.h:138`) |
| 3 | ES 3.1 + 31 unidades de textura + cubemap arrays (`DriverEnums.h:159`) | 31 / 31 (`DriverEnums.h:139`) |

Fonte da tabela de limites: `inc/backend/DriverEnums.h:130-143` (`FEATURE_LEVEL_CAPS`).

O que se sabe do controle em código:

- `Engine::Builder::featureLevel` está em `inc/filament/Engine.h:602-605`.
- `getSupportedFeatureLevel()` e `setActiveFeatureLevel()` estão em `Engine.h:786-823`. Não dá para **baixar** o nível ativo depois de criado. O padrão é 0 quando o contexto não é GLES 3, senão 1 (leitura do comentário do header).
- O material informa o nível exigido em `inc/filament/Material.h:377` (`getFeatureLevel()`). O `lit-textured.mat` do jogo compila no **nível 1** (medido com `matinfo`, ver seção 6).
- O contexto `forceGLES2Context` está em `Engine.h:435`.

Efeitos do nível 0, pelo próprio header: o pós-processamento fica desligado (`View.h:345-347`, texto de `setSampleCount`: "post-processing is disabled at FL0") e o MSAA é ignorado (`View.h:456-458`, texto de `setMultiSampleAntiAliasingOptions`: "MSAA is a post-processing effect, and post-processing is disabled at FL0"). Linhas conferidas por `grep`/`sed` nos headers da 1.82.0. O release notes lista suporte "limitado" a ES 2.0/nível 0 nas versões 1.36.0 e 1.44–1.49 (<https://github.com/google/filament/blob/main/RELEASE_NOTES.md>).

**Conclusão (derivada):** para emular o perfil mínimo com OpenGL 4.1 core, o nível útil é o **1**. O nível 0 não representa a GPU alvo: GTX 660/750 Ti/HD 7850 suportam ES 3.x. Emular o nível 0 apenas apagaria recursos que o perfil mínimo tem de fato.

## 2. Sombras

### 2.1 Chaves de liga/desliga

| Chave | Arquivo:linha | Padrão |
|---|---|---|
| `View::setShadowingEnabled` | `inc/filament/View.h:301` | o jogo liga (`render-engine.cpp:247-248`) |
| `View::setShadowType` | `View.h:675`; enum em `inc/filament/Options.h:750` | PCF; também VSM, DPCF (obsoleto), PCSS, PCFd |
| `RenderableManager::Builder::castShadows` | `inc/filament/RenderableManager.h:412` | falso |
| `…::receiveShadows` | `RenderableManager.h:417` | verdadeiro |
| `View::setTighterShadowCasterCullingEnabled` | `View.h:323` | — |
| `…::screenSpaceContactShadows` (por renderable) | `RenderableManager.h:424` | — |

### 2.2 `LightManager::ShadowOptions` (`inc/filament/LightManager.h:238-425`)

| Campo | Padrão | Linha | O que faz / custo |
|---|---|---|---|
| `mapSize` | 1024 | 240 | lado do mapa de sombra. Memória = lado² × bytes por texel (formato **hipótese**; ver `hardware-2014.md` §1: 4/16/64 MB para 1024/2048/4096 a 4 bytes) |
| `shadowCascades` | 1 | 251 | 1 a 4. Cada cascata é uma passada adicional de sombra (**hipótese**: uma por cascata) |
| `cascadeSplitPositions` | {0,125; 0,25; 0,5} | 276 | frações do alcance por cascata |
| `constantBias` | 0,001 | 282 | evita acne |
| `normalBias` | 1,0 | 288 | idem |
| `shadowFar` | 0 | 296 | limita o alcance; menor = menos casters |
| `shadowNearHint` / `shadowFarHint` | 1 m / 100 m | 304 / 311 | dica para ajustar o frustum da sombra |
| `stable` | falso | 322 | estabiliza contra tremor ao mover a câmera; ver `lispsm` |
| `lispsm` | verdadeiro | 338 | projeção que melhora a resolução perto da câmera |
| `polygonOffsetConstant` / `Slope` | 0,5 / 2,0 | 346 / 355 | combate auto-sombra |
| `screenSpaceContactShadows` | falso | 363 | passo extra em espaço de tela |
| `stepCount` | 8 | 372 | passos do contact shadow |
| `maxShadowDistance` | 0,3 | 382 | alcance do contact shadow |
| `vsm.elvsm` | falso | 400 | o header diz que ligar o ELVSM "para um único mapa de sombra" **dobra a memória de todos os mapas de sombra** ("doubles the memory usage of all shadow maps", `LightManager.h:394`; doc em `:392-398`). Não é só o mapa em que se liga |
| `shadowBulbRadius` | — | 418 | só PCSS |

O jogo hoje (`game/source/render/src/render-engine.cpp:274-279`) tem **uma luz SUN** com `castShadows(true)` e **nenhum** `ShadowOptions`. Portanto usa os padrões: 1 cascata, 1024, PCF.

### 2.3 VSM × PCF

- PCF é o padrão (`Options.h:750` e seguintes). VSM exige mais memória (com `elvsm`, o dobro **da memória de todos os mapas de sombra**: `LightManager.h:394`, doc em `:392-398`, campo em `:400`). Com VSM, **todo renderable que participa de sombra deve ser receptor e projetor ao mesmo tempo**: o header diz que o VSM "impõe uma restrição" a marcar renderables como **só receptores** (receber sem projetar) e manda marcá-los como os dois (`View.h:667-671`, texto de `setShadowType`). Só quem garante não projetar sombra em si nem em outros, como um plano de chão, pode ficar sem projetar (`RenderableManager.h:406-410`). A frase anterior deste dossiê ("restringe a só receber") dizia o contrário do header e foi corrigida. O release 1.82.0 informa que `variantFilter: [vsm]` mantém os shaders da passada de cor (RELEASE_NOTES).
- PCSS (sombras suaves por distância) aparece em `View.h:711-726` e exige `elvsm`.
- **Custo medido de cada tipo em GPU fraca: não existe fonte.** A J00 mede `gpu_ms` com cada opção (hipótese de trabalho: PCF 1024 é o mais barato).

### 2.4 Custo de uma passada de sombra

Sem fonte numérica. Cálculo aberto (hipótese de modelo):

- Uma passada redesenha todos os casters dentro do frustum da luz. O custo de CPU é o número de draw calls dos casters × custo por draw (ver `tecnicas-orcamento.md` §1).
- O custo de GPU é limitado por vértices e por escrita de profundidade, que no nível 1 é barata (só profundidade).
- Por isso o orçamento controla **quantos casters** entram, não só o tamanho do mapa. Os carros do jogo são 115–156 primitivas por carro (medido, seção 6.2), então uma passada de sombra repete esse número.

## 3. Antialiasing

| Técnica | API (arquivo:linha) | Padrão | Observação |
|---|---|---|---|
| FXAA | `AntiAliasing` enum em `Options.h:729`; `setAntiAliasing` em `View.h:383` (**não** é obsoleto: o `UTILS_DEPRECATED` do header está em `setSampleCount`, `View.h:360`, e em `getSampleCount`, `View.h:370`) | ligado por padrão (`View.h:374`, "Enabled by default") | pós-processo em espaço de tela; ignorado se o pós-processamento estiver desligado |
| MSAA | `MultiSampleAntiAliasingOptions` em `Options.h:539`; `setMultiSampleAntiAliasingOptions` em `View.h:461` | desligado; `sampleCount` = 4; "o número efetivo pode mudar conforme a GPU" | ignorado no nível 0 |
| TAA | `TemporalAntiAliasingOptions` em `Options.h:569`; `setTemporalAntiAliasingOptions` em `View.h:398` | desligado | precisa de vetores de movimento (`setMotionVectorsOptions`); mais custo e fantasmas |

**O que funciona em OpenGL 4.1.** Evidência estática, lida no código do Filament v1.82.0 (arquivos baixados do GitHub; reprodução na seção 7):

- `OpenGLContext.cpp:126-132`: `features.multisample_texture = true` quando GLES nível ≥ 2 (linha 127) ou **GL desktop nível ≥ 1** (linha 131).
- `OpenGLDriver.cpp:1104-1105`: o comentário diz que o GL 4.1 **não** tem `glTexStorage2DMultisample`, e o código usa `glTexImage2DMultisample` no lugar. Ou seja, o backend tem um caminho específico para o GL 4.1.
- `OpenGLDriver.cpp:2020`: `glRenderbufferStorageMultisample`.

**O que não está provado:** o comportamento do MSAA em um driver real de GL 4.1 em GPU fraca (visual e `gpu_ms`). A J00 mede FXAA × MSAA 2× × MSAA 4× no emulador do perfil e compara.

Regra do Filament para escalonamento: "FSR1 e SGSR exigem uma cena bem antialiasada (MSAA ou TAA), sem ruído. Evite FXAA e dithering" (`Options.h:100-101`).

## 4. Resolução dinâmica

- API: `View::setDynamicResolutionOptions` em `View.h:583`; struct em `Options.h:80`.
- Padrões: `enabled = false`, `minScale` 0,5 × 0,5, `maxScale` 1 × 1, `sharpness` 0,9, `homogeneousScaling = false`, qualidade LOW.
- **Limite do header (`Options.h:73-77`):** só funciona onde o tempo de GPU do quadro é medido com precisão; onde isso não vale, só pode ser ligada se `minScale == maxScale`. O tempo de GPU vem de `Renderer::FrameInfo` (`inc/filament/Renderer.h:92`, campo de duração de GPU ≈ linha 100; valores -1 = inválido, -2 = pendente) e `getFrameInfoHistory` (`Renderer.h:124`).
- Controle: `Renderer::FrameRateOptions` (`Renderer.h:155`; `headRoomRatio` 0, `scaleRate` 1/8, histórico de 15 quadros, `interval` 1) e `setFrameRateOptions` (`Renderer.h:220`). O jogo configura `interval = 1` (`render-engine.cpp:237-239`).
- Qualidade do upscale (`Options.h:95-105`): LOW = blit bilinear; MEDIUM = SGSR 1.0; HIGH = FSR1 otimizado para mobile; ULTRA = FSR1. Fica forçada em LOW se a View for translúcida. O comentário antigo de `Options.h:60-70` (1, 4, 9 taps) está **desatualizado** em relação ao da struct.
- Histórico: FSR1 entrou no 1.12.3/1.12.4 (≈ 2 ms em 4K) e o controlador foi reescrito no 1.12.10 (RELEASE_NOTES).
- **Não há medição de que o `FrameInfo` funcione no GL 4.1 da máquina**: a J00 precisa confirmar com `gpu_ms` não negativo.

## 5. Custo dos recursos do material

### 5.1 O que a documentação diz

Fonte: <https://google.github.io/filament/main/materials.html>.

| Recurso | Declaração de custo |
|---|---|
| Clear coat | "efetivamente dobra o custo dos cálculos especulares" |
| Anisotropia | "ligeiramente mais cara" |
| Cloth com `subsurfaceColor` | acrescenta custo |
| `specularAntiAliasing` | "aumenta o custo do material" |
| `specularAmbientOcclusion` | `simple` = barato e aproximado; `bentNormals` = "muito mais preciso, muito mais caro". Padrão: `none` em mobile, `simple` em desktop |
| `multiBounceAmbientOcclusion` | padrão falso em mobile, verdadeiro em desktop |
| Refração e reflexão `screenspace` | reduzem para 8 o número de samplers nos níveis 1/2; materiais `unlit` chegam a 12 (reconferir a tabela 15 antes de citar) |
| `variantFilter` | "filtrar fora uma variante exigida em runtime pode causar travamento" |

**Sem declaração de custo** na documentação lida: transmissão, IOR, refração (fora o limite de samplers), blending transparente, `shadowMultiplier`. O custo desses é **hipótese**: não medido. A J00 mede `gpu_ms` com e sem cada um.

Os `.glb` dos carros declaram `KHR_materials_clearcoat`, `KHR_materials_ior` e `KHR_materials_emissive_strength` (seção 6.2). Clearcoat e IOR são exatamente os recursos de custo incerto.

### 5.2 Variantes de shader

Medição reproduzível (comando na seção 7). Material do jogo `LitTextured` (`game/build/materials/lit-textured.filamat`, compilado por `matc --api all` no CMake, `game/CMakeLists.txt:73-105`):

| Item | Valor medido |
|---|---|
| Versão do formato | 82 |
| Nível de recurso | 1 |
| Modelo | lit, opaco, domínio de vértice "object", `Instanced: false`, `Material Variant Filter: false`, `specular AA` falso, culling traseiro |
| Parâmetros | baseColor, roughness, metallic, textureStrength, sampler `albedoMap` (1 sampler) |
| Shaders GLSL | **18 por perfil** (mobile e desktop): 12 de vértice + 6 de fragmento |
| Variantes de fragmento | `0x00`, `0x08` DEP, `0x18` DEP\|PCK, `0x20` S2D, `0x28` DEP\|MNT, `0x39` SSR |
| Variantes de vértice | `0x00`, `0x01` STE, `0x04` SKN, `0x05` SKN\|STE, `0x08` DEP, `0x09` DEP\|STE, `0x0c` SKN\|DEP, `0x0d` SKN\|DEP\|STE, `0x28` DEP\|MNT, `0x29` DEP\|MNT\|STE, `0x2c` SKN\|DEP\|MNT, `0x2d` SKN\|DEP\|MNT\|STE |
| Vulkan | 18 por perfil |
| Metal | 18 por perfil (36 no arquivo: 18 mobile + 18 desktop, `matinfo` lista #0 a #35 por backend; a versão anterior dizia "36 por perfil", o que contradizia a linha do GLSL) |
| Tamanho dos blocos | GLSL 53 719 B; Metal 50 248 B; WGSL 25 755 B; arquivo `.filamat` 617 279 B |

Os rótulos (DEP, PCK, S2D, MNT, SSR, SKN, STE) são os de `matinfo`; este documento **não interpreta** o significado além do texto da ferramenta.

Ordem de grandeza anterior: a discussão #5410 do Filament (abr/2022) dizia 48 variantes usadas de 80 reservadas em 128 para um material `lit`. A medição acima, no 1.82, mostra 18 por perfil; a diferença vem de o 1.82 ter filtros de variante e do material do jogo ser opaco (**explicação = hipótese**). Vale a medição.

Notas de release que reduzem o custo: shaders GL/Metal 65 % menores (1.32.4); shaders Vulkan ≈ 15 % menores (1.82.0); filtro `directionalLighting` ignorado e `dynamicLighting` removido (1.79.0); filtro `motionVectors` (1.80.0).

Para os **carros**, o caminho é outro: `game/source/render/src/car-model.cpp:61` cria `gltfio::createUbershaderProvider`. Pelo comentário do header (`inc/gltfio/MaterialProvider.h:153-158`), o ubershader usa "um pequeno número de materiais pré-compilados com shaders de fragmento complexos", sem trabalho em runtime; já o provedor JIT gera materiais em runtime e "produz shaders enxutos" (exige filamat; criação em `MaterialProvider.h:239` e `:250`). **O custo por pixel do ubershader em GPU fraca não foi medido** (lacuna; J00 mede `gpu_ms` carro com ubershader × material próprio).

## 6. Instanciação e fusão de draws (recursos do Filament)

| Recurso | Fonte |
|---|---|
| `RenderableManager::Builder::instances(size_t)` — 1 a 32 767; o material precisa do parâmetro `instanced` | `inc/filament/RenderableManager.h:627` |
| `instances(size_t, InstanceBuffer*)` — máximo = `getMaxAutomaticInstances` (64 na maioria das plataformas) | `RenderableManager.h:653`, `Engine.h:839` |
| Instanciação automática | `Engine::setAutomaticInstancingEnabled` em `Engine.h:949`; release 1.25.1 |
| `RenderPrimitives` idênticas são fundidas no backend | RELEASE_NOTES 1.23.2 |
| `getInstanceIndex()` exige o parâmetro `instanced` | RELEASE_NOTES 1.24.0 |
| Instâncias básicas | RELEASE_NOTES 1.20.1 |

Recursos de pós-processamento disponíveis (para a seção "sensação de ponta", em `referencias-visuais.md`): `setColorGrading` (`View.h:485`), `setBloomOptions` (`View.h:512`; struct `Options.h:142`), `setAmbientOcclusionOptions` (`View.h:498`; struct `Options.h:440`), `setScreenSpaceReflectionsOptions` (`View.h:412`; struct `Options.h:684`), `setFogOptions` (`View.h:526`), `setVignetteOptions` (`View.h:554`), `setRenderQuality` (`View.h:605`; `hdrColorBuffer` padrão HIGH = RGBA16F, LOW/MEDIUM = R11G11B10F, `Options.h:420-433`).

## 7. Medições do projeto

### 7.1 Ativos dos carros (medido)

`game/assets/generated/*.glb`, lidos por um script de Python (`python3 -I`, só leitura do bloco JSON do GLB; contagem de meshes, primitivas, índices de acessores e cabeçalho PNG das imagens). **O script não está no repositório**; o procedimento é: ler o bloco JSON do GLB, somar `accessors[indices].count / 3` por primitiva e ler largura e altura no IHDR de cada PNG.

| GLB | Tamanho | Meshes = primitivas | Triângulos | Materiais | Imagens |
|---|---|---|---|---|---|
| `car.opala.glb` | 4 954 720 B | 115 | 50 474 | 53 | 126 (45 em 256², 69 em 128², 12 em 4×4) |
| `car.popular-classico.glb` | 4 909 048 B | 119 | 47 487 | 53 | 126 (mesmas dimensões) |
| `car.evo-sedan.glb` | 5 779 424 B | 156 | 64 199 | 59 | 133 (48 em 256², 63 em 128², 22 em 4×4) |

- Cada mesh tem 1 primitiva: **115 a 156 draw calls por carro por passada** (cor e sombra).
- Memória de textura por carro: ≈ 15,6–15,9 MB em RGBA8 sem mips e ≈ 20,8–21,3 MB com mips (aritmética derivada).
- A receita é LOD 0, `generatorId ground.car`, `generatorVersion 25`, estilo `realistic-pbr`. Não há nós de LOD no GLB; o jogo carrega só o LOD 0.

### 7.2 Quadro completo do jogo

**Não medido.** Não existe `--benchmark` até a J00. Os números acima são de ativos, não de quadro (pista e cenário ficam de fora).

### 7.3 Reproduzir

```text
# variantes do material do jogo (matinfo roda; o matc do cache exige glibc 2.43 e não roda neste host)
~/.cache/vehiclecraft-cpp/filament-1.82.0/bin/matinfo game/build/materials/lit-textured.filamat

# código do backend GL do Filament 1.82.0
curl -sSLO https://raw.githubusercontent.com/google/filament/v1.82.0/filament/backend/src/opengl/OpenGLContext.cpp
curl -sSLO https://raw.githubusercontent.com/google/filament/v1.82.0/filament/backend/src/opengl/OpenGLDriver.cpp
grep -n "multisample_texture\|glTexImage2DMultisample\|glRenderbufferStorageMultisample" OpenGLContext.cpp OpenGLDriver.cpp
```

## 8. Recomendações oficiais encontradas para baixo custo

| Recomendação | Fonte |
|---|---|
| Menos nós separados, menos draw calls; fundir geometria estática antes de exportar | guia de performance do SceneView para Filament (<https://github.com/sceneview/sceneview/blob/main/docs/docs/performance.md>; terceiro, não oficial) |
| Padrões de AO em mobile mais baratos (`none`/`simple`) | documentação de materiais (seção 5.1) |
| `variantFilter` para tirar variantes que não serão usadas | documentação de materiais; aviso de travamento se o filtro estiver errado |
| Resolução dinâmica + FSR1/SGSR | `Options.h:80-103`, RELEASE_NOTES 1.12.3/1.12.4 |
| Instanciação automática | RELEASE_NOTES 1.25.1 |
| `--optimize-size` e `--platform` do `matc` | enquadrados como tamanho do pacote, não como custo de execução |

Não foi encontrado um guia oficial de "configuração de orçamento" para desktop fraco. As diretrizes acima são das notas de release, da documentação de materiais e dos headers.

## 9. Lacunas

| Lacuna | Quem fecha |
|---|---|
| Custo de transmissão, IOR, refração, `bentNormals` | J00 (`gpu_ms` com/sem) |
| Custo e número de variantes do ubershader do gltfio | J00 e J06 |
| MSAA em GL 4.1 real | J00 |
| `FrameInfo` válido no GL 4.1 | J00 |
| Custo por cascata e por tamanho do mapa | J00 (`passes_sombra`, `buffers_mb`, `gpu_ms`) |
| Suporte do gltfio a `EXT_mesh_gpu_instancing` e `KHR_materials_*`: só `KHR_texture_basisu` aparece em `TextureProvider.h:178`; o resto não é afirmável pelos headers | J04/J06 |
