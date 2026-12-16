# Decisões iniciais — o que os "sim" aprovaram

Fonte: a conversa de 15/12/2026 em que o mantenedor respondeu, item por item, à ordem que o agente propôs. As respostas literais estão em [PEDIDOS.md](PEDIDOS.md). A proposta numerada a que elas respondem era esta (texto do agente, resumido sem mudar o sentido):

1. **Integrar o Manifold, com a grade como primeira peça** (fecha o ADR-35). Resposta: "pode integrar já com a grade, as rodas e os para-choques", incluindo o furo de neblina **e** o furo dos escapamentos.
2. **meshoptimizer no export**, para a carroceria atual: cache da GPU, quantização e `EXT_meshopt_compression`, com a evidência de tamanho do GLB. A forma não muda. Resposta: **"Sim."**
3. **Carroceria — tipos de porta e recortes não convexos**, estendendo o `mesh-cut` próprio (não o Manifold). Resposta: "Sim", e planejar também asa de gaivota, deslizante lateral etc.
4. **Interior profundo** com Manifold e suavização para painel, console e forros. Resposta: o pedido do modo "personalização interna" e das variantes de banco, painel e volante, mais a urgência dos retrovisores (4.1).
5. **Pesquisa visual do motor**, depois a ficha, depois o motor e a parte de baixo. A pesquisa cobre:
   - as proporções de cada arranjo;
   - o que fica por cima (coletor, tampa, filtro);
   - a posição dos acessórios;
   - motor transversal × longitudinal, que hoje não existe como parâmetro;
   - a ocupação do cofre;
   - o elétrico, que não tem bloco.

   Resposta: **"Sim, precisamos fazer essa pesquisa mais aprofundada."**

## Consequência para o backlog

O prompt do gauntlet sugeria tratar o item 5 como a pesquisa da Onda 1, caso a conversa não estivesse acessível. **Ela está.** Então:

- o item 2 (meshoptimizer no export) vira uma onda própria;
- o item 5 (pesquisa visual do motor e, depois, motor e parte de baixo) vira outra onda.

A ordem está no [BACKLOG](BACKLOG.md). A Onda 1 continua sendo a pesquisa de customização (item 6), como o prompt define.

## Estado do item 1 na abertura do gauntlet

Feito antes do gauntlet começar (CHANGELOG de 15–16/12/2026), **sem juiz**:
- grade em colmeia (`generatorVersion` 23);
- aros fundidos (`wheel-set` v8, `generatorVersion` 24);
- nichos de neblina e recortes de escape (`carveMesh`, `generatorVersion` 25).

A Onda 0 audita esse estado na linha de base. A Onda 3 (aberturas unificadas) generaliza esse trabalho e o leva à nota 10.
