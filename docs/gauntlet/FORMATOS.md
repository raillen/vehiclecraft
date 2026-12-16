# Formatos (Anexo C do prompt do gauntlet)

## `VEREDITO-k.md`

```markdown
# Veredito — Onda NN, iteração k
Juiz: <modelo/instância> · Data: <AAAA-MM-DD> · Commit avaliado: <hash>

## Portões
| Portão | Resultado | Evidência |

## Notas por critério
| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |

Média ponderada: X · Teto pior critério: Y · Teto defeitos: Z · **Nota final: N,N**

## Defeitos
| ID | Severidade | Local (preset/vista/estilo/LOD/peça) | Descrição | Evidência |

## O que procurei e não encontrei
## Pedidos do mantenedor: atendidos / faltando
## Regressões em relação ao veredito anterior
## Para chegar a 10
## Validações humanas pendentes
```

## Linha do `placar.json`

O arquivo é JSON Lines: um objeto por linha, sem vírgula entre linhas.

```json
{"onda":"02","slug":"retrovisores","iteracao":3,"data":"2026-12-20","juiz":"<modelo>","tipo":"veredito|confirmacao|auditoria","commit":"<hash>","nota":7.4,"criterios":{"1":8,"2":7,"3":8,"4":6,"5":8,"6":7,"7":9,"8":7,"10":8,"11":8,"12":9,"13":9},"defeitos":{"bloqueante":0,"grave":1,"medio":4,"leve":6}}
```

## `ESTADO.md`

```markdown
# Estado do gauntlet
Atualizado: <data> · Modelo: <modelo> · Commit: <hash>

- Onda atual: NN — <slug> · Iteração: k · Estado: em andamento | estacionada
- Última nota: N,N (juiz <x>) · Por critério: …
- Próxima ação concreta: <arquivo / comando / defeito ID>
- Ondas fechadas: … · Estacionadas (motivo e quando voltar): …
- Bloqueios abertos: … (ver BLOQUEIOS.md)
- Verificar o estado: `npm test` (esperado: X testes, Y passam), `npm run build`, `node scripts/gauntlet-capture.mjs --matrix sentinelas`
```
