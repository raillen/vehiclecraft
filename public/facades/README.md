# Fachadas (texturas albedo geradas por IA)

- **Data:** 2026-12-14
- **Ferramenta:** Google Flow (https://flow.google.com), modelo Nano Banana 3, conta do mantenedor (wasdstudiobr), 16:9, 2K "tamanho original".
- **Uso:** texturas albedo geradas por IA, apenas para protótipo. Ainda **não** integradas ao jogo.
- **Formato:** o Flow entrega JPEG 2720×1530; os arquivos aqui foram convertidos para PNG sem outra edição.
- **Seleção:** o Flow gerou 2 candidatas por prompt; foi mantida a que melhor atendeu ao prompt (elevação frontal, sem pessoas/carros/texto).
- **Referências:** nenhuma imagem de referência foi enviada ao Flow. As quatro gerações são **só texto** (sem referência).

## Texto de restrição comum (anexado ao final de todos os prompts)

> straight-on orthographic front elevation facade texture filling the whole frame edge to edge, flat overcast diffuse light, no cast shadows, no perspective distortion, photorealistic building facade albedo texture, ground floor at bottom edge and roof cornice at top edge, seamless horizontal tiling at left and right edges, absolutely no people, no cars, no text, no signage, no logos, no watermark

## Arquivos e prompts

| Arquivo | Prompt (estilo + texto de restrição comum) | Referência |
| --- | --- | --- |
| `facade-modernist-slab.png` | 1960s Brazilian modernist residential slab building, pilotis ground floor with recessed entrance, ribbon windows on each floor, concrete brise-soleil panels, weathered off-white concrete, downtown Belo Horizonte | sem referência (só texto) |
| `facade-balcony-apartment.png` | older mid-rise apartment building, small protruding balconies with simple railings, pastel beige plaster facade, ground floor with closed grey metal shutters and a small entrance door, downtown Belo Horizonte | sem referência (só texto) |
| `facade-commercial-tower.png` | downtown commercial office building, dark glass storefronts covering the whole ground floor, regular grid of office windows above in grey aluminium frames, stone cladding ground floor, Belo Horizonte | sem referência (só texto) |
| `facade-historic-landmark.png` | historic eclectic landmark facade from early 1900s, ornate stone carvings, arched windows with decorative frames, classical cornice at the top, weathered cream stone, Praça Sete Belo Horizonte | sem referência (só texto) |

## Limitações conhecidas

- O "seamless horizontal tiling" pedido no prompt **não é garantido** pelo modelo; as bordas esquerda/direita podem não casar e talvez precisem de ajuste antes de repetir a textura.
- São imagens inteiras de fachada (16:9), não módulos de piso: recorte/fatie conforme o kit de prédios.
- Podem conter pequenos detalhes inventados (vegetação no térreo, janelas abertas) por serem geradas por IA, não fotos reais.

## Versão para a web

Os PNG 2720×1530 são a fonte (5–7 MB cada) e não vão para o navegador. O jogo carrega `web/*.jpg` (1536×864, qualidade 85, ≈3,3 MB no total), gerados com Pillow:

```sh
python3 -I scripts/optimize-facades.py public/facades public/facades/web
```

Como o jogo as usa (bandas térreo / andar / cornija, larguras reais): `src/model/play/facade-kits.ts` e ADR-26, item 9.

## Lote 2: prédios comuns e comércio (mesma data, mesma ferramenta e conta)

Mesmo texto de restrição comum acima anexado ao fim de cada prompt. Sem referência (só texto) em todas; 2 candidatas por prompt, mantida a melhor. Mesmo formato (2K 16:9, JPEG convertido para PNG).

| Arquivo | Prompt (estilo) | Referência |
| --- | --- | --- |
| `facade-common-lowrise-residential.png` | common low-rise residential building, three floors, simple painted plaster facade in faded light yellow, plain rectangular windows with metal security grilles, small concrete balconies with clothes-drying rails, rusty roll-up garage door at ground floor, ordinary working-class neighbourhood in Belo Horizonte | sem referência (só texto) |
| `facade-common-midrise-residential.png` | common mid-rise residential apartment block, eight floors, painted concrete facade in dirty off-white with rain streaks, repeated identical windows with aluminium frames, window air-conditioning units, small service balconies, simple concrete parapet at the top, plain ground floor with a metal entrance gate, ordinary neighbourhood in Belo Horizonte | sem referência (só texto) |
| `facade-common-mixed-use.png` | three-storey mixed-use building typical of Brazilian city centres, shop ground floor with a closed metal roll-down shutter and a narrow side door to the apartments, two floors of apartments above with small windows and iron grilles, painted plaster facade in faded blue-grey with peeling paint and stains, simple flat roof parapet, Belo Horizonte | sem referência (só texto) |
| `facade-common-old-townhouse.png` | old two-storey colonial-style townhouse commercial building, narrow tall arched wooden doors and shuttered windows, lime-washed plaster facade in worn ochre with exposed brick patches, simple moulded cornice and ceramic roof edge, small iron balcony on the upper floor, historic old quarter of Belo Horizonte | sem referência (só texto) |
| `facade-shop-bar.png` | small Brazilian corner bar botequim storefront, wide open front with folding metal doors half raised, tiled lower wall in white and green ceramic, plain painted plaster upper wall in cream, two small upper windows with grilles, striped fabric awning without any lettering, Belo Horizonte | sem referência (só texto) |
| `facade-shop-bakery.png` | neighbourhood bakery and cafe storefront, large glass display window with wooden frame, glass door with brass handle, striped canvas awning without any lettering, warm painted plaster wall in terracotta, small flower boxes at the upper windows, one residential floor above, Belo Horizonte | sem referência (só texto) |
| `facade-shop-clothing.png` | street clothing and shoe shop storefront in a downtown commercial building, two large glass display windows with empty mannequin-free displays in dark aluminium frames, central glass entrance door, grey granite plinth, smooth painted concrete upper facade in light grey with a horizontal canopy band, Belo Horizonte | sem referência (só texto) |
| `facade-shop-supermarket.png` | suburban supermarket and convenience store building, single storey with tall flat facade, wide glass automatic entrance doors, continuous glass shopfront with aluminium frames, plain painted wall in white and orange stripes without any lettering, a concrete canopy over the entrance, flat roof parapet, Belo Horizonte | sem referência (só texto) |

Observações do lote 2: algumas imagens mostram um pouco de céu no topo e calçada/rua na base (ex.: supermercado, loja de roupas, botequim); recortar ou usar a remoção de fundo do Flow se for preciso isolar o prédio. Nas lojas não há letreiros, de propósito (o prompt proíbe texto e logos); placas devem ser adicionadas no jogo.
