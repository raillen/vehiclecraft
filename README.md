# VehicleCraft Studio

Estúdio web para gerar veículos 3D procedurais, modulares, determinísticos e exportáveis. Irmão do [PropCraft](https://github.com/raillen/propcraft) (props), [PolyCraft](https://github.com/raillen/polycraft) (edifícios) e [RetroCraft](https://github.com/raillen/retrocraft) (personagens).

## Estado (v0.2.0)

- **Família implementada:** `ground.car` — hatch, sedã/cupê, perua, SUV e picape, com 2, 3, 4 ou 5 portas; 68 parâmetros, 14 presets, LOD0–2, 3 estilos (PBR realista, Estilizado HQ, Retrô PS1).
- **Animação:** portas, capô, porta-malas/tampa/caçamba, teto solar, esterço, giro das rodas e luzes (baixo, alto, freio, ré, setas, pisca-alerta, neblina) — aba "Animação" e comandos `pose.*`; 14 clipes padrão no GLB.
- **Pintura:** brilhante, metálica, perolizada, acetinada, fosca, cromo e camaleão, mais envelopamentos (faixas, degradê, carbono, camuflado).
- **Módulos compartilhados:** `wheel-set`, `lights`, `glazing`, `powertrain`, `seating`.
- **Exportação:** GLB 2.0 com hierarquia de pivôs, animações, mapas de cor/normal/metalicidade e extensões de clearcoat, iridescência e emissão + receita JSON reimportável.
- **API:** 27 comandos headless; a UI é cliente do registro.
- **Catálogo documentado:** 14 famílias com prioridade P0–P3 ([catálogo](docs/vehicles/README.md)).

Detalhes e pendências: [ROADMAP](ROADMAP.md).

## Comandos

```bash
npm install
npm run dev        # http://127.0.0.1:3010
npm test           # testes headless (node --test via tsx)
npm run typecheck
npm run build      # typecheck + bundle em dist/
npm run preview
npm run deploy     # build + publica dist/ na branch gh-pages (GitHub Pages)
```

Requer Node `^20.19` ou `>=22.12`.

## Uso pela API

No navegador, `window.__VEHICLECRAFT_AGENT__.dispatch('<comando>', input)`. Exemplos:

```js
dispatch('preset.apply', { presetId: 'car.hot-hatch' });
dispatch('part.select', { key: 'wheels.rimStyle', value: 'mesh' });
dispatch('asset.getPivots', { role: 'wheel-steer' });
dispatch('pose.set', { pose: { pivots: { 'door.front.left': 60 }, lights: { 'low-beam': true } } });
dispatch('asset.export', { format: 'glb' });
```

Lista completa com esquemas: `registry.list()`.

## Documentação

- [AGENTS.md](AGENTS.md) — constituição e papéis de subagente.
- [docs/](docs/README.md) — arquitetura, clean code, ADRs, fundação, fichas de módulos e famílias, materiais.
- [ROADMAP.md](ROADMAP.md) · [CHANGELOG.md](CHANGELOG.md) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
