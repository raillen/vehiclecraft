# ADR-03 — Elétrico é variante de trem de força, não família

- **Status:** aceita (evidência: preset `car.eletrico-urbano`; `tests/car.test.ts` verifica escapamento ausente e tomada de recarga ocupada)
- **Revisar se:** um veículo elétrico exigir anatomia que nenhuma família existente cubra.

## Contexto

O catálogo pede "elétrico". Um hatch elétrico e um hatch a combustão têm a mesma anatomia (carroceria, rodas, vidros, luzes). O que muda é visível em poucos pontos: escapamento, tomada de recarga, necessidade de grade aberta.

## Alternativas

- **Família `ground.electric-car`**: duplicaria toda a camada do carro, e o mesmo problema reapareceria em moto, ônibus, barco e avião elétricos.
- **Parâmetro da família (`car.isElectric`)**: cada família reimplementaria a mesma regra.
- **Variante do módulo `powertrain`** (escolhida): uma chave `powertrain.type = combustion | hybrid | electric` em um módulo compartilhado.

## Decisão

`powertrain` é módulo de capacidade. Ele oferece `describePowertrainFeatures()` (`hasExhaust`, `hasChargePort`, `needsCoolingIntake`) e constrói ponteiras e tampa de recarga nos sockets que a família oferece. A família só lê o descritor para dicas semânticas (ex.: `CAR_ELECTRIC_OPEN_GRILLE`, severidade `info`) e nunca força a escolha do usuário.

## Consequências

- Ônibus, caminhão, moto, lancha e avião elétricos saem de graça quando compuserem `powertrain`.
- Bateria, motor e radiador não são modelados (sem interior nesta fase).
- "Hovercraft", "retrofuturista" e "elétrico" foram analisados juntos: hovercraft é família (anatomia própria: saia + hélice de empuxo); retrofuturista é **estilo artístico** (como no PropCraft); elétrico é variante de módulo.
