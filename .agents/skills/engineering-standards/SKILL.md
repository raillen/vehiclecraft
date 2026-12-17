---
name: engineering-standards
description: Padrão de engenharia do usuário, independente de stack — nomes completos sem abreviação, funções de um único propósito, comentários só quando pertinentes, módulos removíveis sem quebrar o resto, programação orientada a dados, pastas simples, validação na borda, determinismo, UI como cliente de comandos, testes e docs no mesmo trabalho. Use ao criar qualquer projeto novo, ao escrever, revisar ou refatorar código em qualquer projeto, e quando o usuário citar "nossos padrões", "diretrizes" ou "AGENTS.md".
---

# Engineering Standards

Regras verificáveis: para cada uma dá para responder "cumpriu ou não" olhando o código.
Instruções locais do projeto (`CLAUDE.md`, `AGENTS.md`, ADRs) têm precedência sobre este padrão; onde forem omissas, valem estas.

## 1. Nomes
- Nunca abreviar variáveis, constantes, funções, métodos, parâmetros, módulos, arquivos ou pastas (`userIdentifier`, não `usrId`).
- Funções com verbo, valores com substantivo, booleanos com `is/has/can`.
- Um conceito, um nome, em todo o projeto.
- Sem números mágicos: valor com significado vira constante nomeada.

## 2. Funções e métodos
- Um único propósito por função; se a descrição precisa de "e", divida.
- Pequenas (cabem na tela), no máximo 3 parâmetros (acima disso, objeto nomeado).
- Preferir puras. Efeitos (I/O, rede, relógio, aleatoriedade) ficam nas bordas e entram por parâmetro.
- Retorno antecipado em vez de `if` aninhado.
- Sem código morto, sem código comentado, sem duplicação.

## 3. Comentários
- Só o porquê (decisão, restrição, armadilha), nunca o quê. Se precisa explicar o quê, renomeie ou divida.
- Documentar contratos públicos de forma curta.
- Atalho consciente: `atalho: <limite>, <quando trocar>`.

## 4. Modularização
- Teste de remoção: apagar uma feature ou módulo não pode quebrar o resto.
- Dependências em uma só direção: features → núcleo; o núcleo não conhece features; feature não importa feature.
- Composição em um único ponto explícito. Sem ciclos, sem estado global oculto.
- Interface pública pequena; o resto fica escondido.

## 5. Orientado a dados
- Preferir tabelas, mapas, catálogos e configuração a cadeias de `if/switch`.
- Novo caso = nova entrada nos dados, sem editar a lógica.
- Dados imutáveis por padrão; esquemas explícitos e validados.

## 6. Pastas
Simples, previsível, uma regra de organização só, no máximo 3–4 níveis. Evitar `utils`/`misc`/`helpers` genéricos. Um arquivo, um assunto. Modelo em `references/project-layout.md`.

## 7. Tipos e fronteiras
- Modo mais estrito da linguagem; sem escape hatches (`any`, cast forçado, supressão de erro de tipo).
- Entrada externa entra como "desconhecida" e é validada na borda.
- Erros explícitos, com mensagem útil; nunca engolir exceção.

## 8. Determinismo
Mesma entrada, mesma saída. Aleatoriedade, relógio e I/O são injetados. Seeds derivadas de forma estável.

## 9. Interface como cliente
Toda ação existe como comando/caso de uso no núcleo; UI, CLI e API só chamam. Cada comando tem teste de sucesso e de erro. Mensagens dizem o que houve, onde e como corrigir.

## 10. Dependências
Nenhuma nova sem justificar custo, licença e alternativa em ADR. Preferir biblioteca padrão e o que já está instalado.

## 11. Testes e verificação
Unitários para regras puras, integração para fronteiras, contrato para interfaces públicas; rápidos e independentes de rede, relógio e ordem. Antes de entregar: testes e build. Nunca declarar pronto sem verificar; registrar comando e resultado; dizer o que não foi verificado.

## 12. Processo e documentação
- Antes de implementar: ler especificação e ADRs. Faltou informação → parar e registrar a lacuna.
- Decisão local e reversível: decidir e registrar. Perguntar antes de trocar a stack, escolher arquitetura que condiciona o resto, ou quando dois requisitos se contradizem.
- Docs no mesmo trabalho: README (mapa e comandos), ROADMAP (estado e aceite), CHANGELOG (histórico), AGENTS (regras), `docs/` (specs e ADRs).

## 13. Agentes
Só para tarefas concretas e delimitadas, com os arquivos mínimos. Agentes do pacote: `standards-scaffolder` (projeto novo), `standards-implementer` (construir), `standards-reviewer` (auditar, só lê).

## Projeto novo
Siga `references/new-project-checklist.md`.

## No VehicleCraft

No VehicleCraft, vale o AGENTS.md do repo e o ADR-34 para o game C++. Nomes completos, módulos removíveis, sem DOM/Three.js no núcleo do gerador.
