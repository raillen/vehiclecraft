# Formatos (Anexo C do prompt do gauntlet do jogo)

## `VEREDITO-k.md`

Igual ao [formato do estúdio](../FORMATOS.md), com a seção "Desempenho" logo depois de "Portões":

```markdown
# Veredito — Onda JNN, iteração k
Juiz: <modelo/instância> · Data: <AAAA-MM-DD> · Commit avaliado: <hash>

## Portões
| Portão | Resultado | Evidência |

## Desempenho
| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |

## Notas por critério
| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |

Média ponderada: X · Teto pior critério: Y · Teto defeitos: Z · Teto portão: W · **Nota final: N,N**

## Defeitos
| ID | Severidade | Local (carro/estilo/preset/backend/tela/câmera/arquivo:linha) | Descrição | Evidência |

## O que procurei e não encontrei
## Pedidos do mantenedor: atendidos / faltando
## Regressões em relação ao veredito anterior
## Para chegar a 10
## Validações humanas pendentes
```

## Linha do `placar.json`

JSON Lines: um objeto por linha, sem vírgula entre linhas.

```json
{"trilho":"jogo","onda":"J04","slug":"orcamento-carro","iteracao":2,"data":"AAAA-MM-DD","juiz":"<modelo>","tipo":"veredito|confirmacao|auditoria","commit":"<hash>","nota":7.4,"criterios":{"1":7,"2":8,"4":8,"10":9,"11":9,"12":9},"desempenho":{"perfil":"minimo-emulado","p99_ms":15.2,"gpu_ms":6.1,"draws":180,"tris":210000},"defeitos":{"bloqueante":0,"grave":1,"medio":3,"leve":4}}
```

## `RELATORIO-k.md`

1. Base e HEAD.
2. Comandos executados, com a saída real resumida.
3. Defeitos do veredito anterior, cada um como "corrigido (evidência)" ou "não corrigido (motivo)".
4. Tabela de desempenho.
5. Capturas, com caminhos.
6. Números marcados como "medido" ou "hipótese".
7. O que não foi verificado e por quê.
8. Arquivos tocados nesta iteração (lista exata; o orquestrador faz o commit só com eles).

## `ESTADO.md`

```markdown
# Estado do gauntlet do jogo
Atualizado: <data> · Modelo: <modelo> · Commit: <hash>

- Onda atual: JNN — <slug> · Iteração: k · Estado: em andamento | estacionada
- Última nota: N,N (juiz <x>) · Por critério: …
- Próxima ação concreta: <arquivo / comando / defeito ID>
- Ondas fechadas: … · Estacionadas (motivo e quando voltar): …
- Bloqueios abertos: … (ver BLOQUEIOS.md)
- Última tabela de desempenho do perfil mínimo
- Verificar o estado: `bash game/scripts/verify.sh` e `game/build/vehiclecraft-game --benchmark ...`
```
