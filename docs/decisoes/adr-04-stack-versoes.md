# ADR-04 — Stack do PropCraft em versões estáveis atuais

- **Status:** aceita (evidência: `npm test` 83/83 e `npm run build` em 03/12/2026 com as versões abaixo)
- **Revisar se:** uma atualização menor quebrar build/testes, ou houver proposta de WebGPU/TSL.

## Contexto

O PropCraft usa Vite 6, TypeScript 5.7, Three r170, Tailwind 4.0, tsx e `node --test`, sem framework de UI, ícones lucide. O mantenedor pediu as versões estáveis mais recentes, fixadas, sem trocar a stack.

## Decisão — versões fixadas (`npm view <pacote> version` em 03/12/2026)

| Pacote | PropCraft | VehicleCraft | Licença |
| --- | --- | --- | --- |
| three / @types/three | ^0.170.0 | 0.187.0 | MIT |
| vite | ^6.2.0 | 8.4.1 | MIT |
| typescript | ^5.7.3 | 7.0.2 | Apache-2.0 |
| tailwindcss / @tailwindcss/vite | ^4.0.14 | 4.3.5 | MIT |
| tsx | ^4.19.2 | 4.23.15 | MIT |
| lucide | ^0.469.0 | 1.87.0 | ISC |
| @types/node | ^22.10.2 | 26.6.11 | MIT |

Nenhuma dependência nova além das do PropCraft. O PNG é gerado por encoder próprio (~90 linhas) em vez de uma biblioteca.

## Quebras relevantes verificadas

**Three.js r171–r187** ([Migration Guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide)):

- r175: `Controls.connect()` exige elemento DOM (usamos `new OrbitControls(camera, canvas)`, que conecta).
- r176: `ColorManagement.fromWorkingColorSpace/toWorkingColorSpace` renomeados (não usados).
- r181: iluminação indireta de `MeshStandard/PhysicalMaterial` mudou; materiais rugosos ficam mais claros.
- r182: `PCFSoftShadowMap` obsoleto (não usamos sombras).
- r183: `RoomEnvironment` mudou de posição; o PMREM gerado fica diferente do PropCraft.
- r187: PMREM baseado em cube render target; `CubeUVReflectionMapping` removido.

**Vite 7 → 8** ([guia](https://vite.dev/guide/migration)): Rolldown e Oxc substituem Rollup e esbuild; `build.rollupOptions` vira `build.rolldownOptions`; alvo padrão sobe para Chrome 111 / Firefox 114 / Safari 16.4; minificação CSS por Lightning CSS. Node exigido: `^20.19 || >=22.12` (campo `engines`).

**TypeScript 7** (compilador nativo): a `tsconfig` do PropCraft funcionou sem mudanças, exceto que import de CSS por efeito colateral agora exige declaração (`src/vite-env.d.ts` com `vite/client`).

## Consequências

- Bundle: ~713 kB (187 kB gzip), quase todo Three.js; aviso de chunk > 500 kB aceito até haver medição que justifique code-splitting.
- WebGPU/TSL **não** é adotado: WebGLRenderer cobre o estúdio, e ADR-02 já tira texturas da GPU.
- `npm install` avisa que o `postinstall` do esbuild (dependência do tsx) não foi aprovado pela política de scripts; tsx funciona assim mesmo.
